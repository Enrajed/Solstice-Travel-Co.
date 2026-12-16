import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import connection, transaction
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenVerifyView

from travel.models import GoogleAccount
from travel.serializers import GoogleAuthSerializer, LogoutSerializer, UserProfileSerializer

logger = logging.getLogger(__name__)
User = get_user_model()

REFRESH_COOKIE_NAME = "solstice_refresh_token"
VALID_GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


def _set_refresh_cookie(response, refresh_token):
    max_age = int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds())
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=str(refresh_token),
        max_age=max_age,
        httponly=True,
        secure=settings.SESSION_COOKIE_SECURE,
        samesite="Lax",
        path="/api/auth/",
    )


def _clear_refresh_cookie(response):
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        path="/api/auth/",
        samesite="Lax",
    )


def _build_unique_username(email):
    base = email.split("@", 1)[0][:120] or "traveller"
    candidate = base
    suffix = 1
    while User.objects.filter(username=candidate).exists():
        candidate = f"{base[:110]}_{suffix}"
        suffix += 1
    return candidate


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {"error": "Google OAuth is not configured on the server.", "code": "GOOGLE_NOT_CONFIGURED"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        serializer = GoogleAuthSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "A valid Google ID token is required.", "code": "VALIDATION_ERROR"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        raw_token = serializer.validated_data["id_token"]
        try:
            payload = google_id_token.verify_oauth2_token(
                raw_token,
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID,
            )
        except ValueError:
            return Response(
                {"error": "Invalid or expired Google ID token.", "code": "INVALID_GOOGLE_TOKEN"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        except Exception:
            logger.exception("Unexpected error verifying Google ID token")
            return Response(
                {"error": "Unable to verify Google credentials.", "code": "GOOGLE_VERIFICATION_FAILED"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        if payload.get("iss") not in VALID_GOOGLE_ISSUERS:
            return Response(
                {"error": "Invalid Google token issuer.", "code": "INVALID_ISSUER"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if payload.get("aud") != settings.GOOGLE_CLIENT_ID:
            return Response(
                {"error": "Google token audience mismatch.", "code": "INVALID_AUDIENCE"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if payload.get("email_verified") is not True:
            return Response(
                {"error": "Google account email must be verified.", "code": "EMAIL_NOT_VERIFIED"},
                status=status.HTTP_403_FORBIDDEN,
            )

        sub = str(payload.get("sub", "")).strip()
        email = str(payload.get("email", "")).strip().lower()
        if not sub or not email:
            return Response(
                {"error": "Google token is missing required identity claims.", "code": "MISSING_CLAIMS"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        full_name = str(payload.get("name", "")).strip()[:255]
        given_name = str(payload.get("given_name", "")).strip()[:150]
        family_name = str(payload.get("family_name", "")).strip()[:150]
        picture_url = str(payload.get("picture", "")).strip()[:500]
        locale = str(payload.get("locale", "")).strip()[:32]

        with transaction.atomic():
            google_account = GoogleAccount.objects.select_related("user").filter(google_sub=sub).first()
            if google_account:
                user = google_account.user
                if not user.is_active:
                    return Response(
                        {"error": "This account is inactive.", "code": "ACCOUNT_INACTIVE"},
                        status=status.HTTP_403_FORBIDDEN,
                    )
                google_account.email = email
                google_account.email_verified = True
                google_account.full_name = full_name
                google_account.given_name = given_name
                google_account.family_name = family_name
                google_account.picture_url = picture_url
                google_account.locale = locale
                google_account.save()
            else:
                existing_user = User.objects.filter(email__iexact=email).first()
                if existing_user:
                    if hasattr(existing_user, "google_account") and existing_user.google_account.google_sub != sub:
                        return Response(
                            {"error": "An account with this email is already linked to another Google ID.", "code": "DUPLICATE_ACCOUNT"},
                            status=status.HTTP_409_CONFLICT,
                        )
                    if not existing_user.is_active:
                        return Response(
                            {"error": "This account is inactive.", "code": "ACCOUNT_INACTIVE"},
                            status=status.HTTP_403_FORBIDDEN,
                        )
                    user = existing_user
                else:
                    user = User.objects.create_user(
                        username=_build_unique_username(email),
                        email=email,
                        first_name=given_name,
                        last_name=family_name,
                    )
                    user.set_unusable_password()
                    user.save(update_fields=["password"])

                GoogleAccount.objects.create(
                    user=user,
                    google_sub=sub,
                    email=email,
                    email_verified=True,
                    full_name=full_name,
                    given_name=given_name,
                    family_name=family_name,
                    picture_url=picture_url,
                    locale=locale,
                )

        refresh = RefreshToken.for_user(user)
        response = Response(
            {
                "access": str(refresh.access_token),
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        _set_refresh_cookie(response, refresh)
        return response


class CookieTokenRefreshView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        raw_refresh = request.data.get("refresh") or request.COOKIES.get(REFRESH_COOKIE_NAME)
        if not raw_refresh:
            return Response(
                {"error": "Refresh token is required.", "code": "MISSING_REFRESH_TOKEN"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = TokenRefreshSerializer(data={"refresh": raw_refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except (InvalidToken, TokenError):
            response = Response(
                {"error": "Invalid or expired refresh token.", "code": "INVALID_REFRESH_TOKEN"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            _clear_refresh_cookie(response)
            return response

        data = serializer.validated_data
        response = Response({"access": data["access"]}, status=status.HTTP_200_OK)
        if "refresh" in data:
            _set_refresh_cookie(response, data["refresh"])
        return response


class LogoutView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        raw_refresh = serializer.validated_data.get("refresh") or request.COOKIES.get(REFRESH_COOKIE_NAME)
        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                token.blacklist()
            except TokenError:
                pass
        response = Response({"detail": "Logged out successfully."}, status=status.HTTP_200_OK)
        _clear_refresh_cookie(response)
        return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"user": UserProfileSerializer(request.user).data}, status=status.HTTP_200_OK)


class ThrottledTokenVerifyView(TokenVerifyView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class DatabaseHealthView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        try:
            connection.ensure_connection()
            ok = connection.is_usable()
        except Exception:
            ok = False
        return Response(
            {"status": "ok" if ok else "degraded", "database": "ok" if ok else "unavailable"},
            status=status.HTTP_200_OK if ok else status.HTTP_503_SERVICE_UNAVAILABLE,
        )
