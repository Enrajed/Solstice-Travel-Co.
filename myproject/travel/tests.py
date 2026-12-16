from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from travel.models import GoogleAccount

User = get_user_model()

TEST_CLIENT_ID = "test-google-client-id.apps.googleusercontent.com"


def valid_google_payload(**overrides):
    payload = {
        "iss": "https://accounts.google.com",
        "aud": TEST_CLIENT_ID,
        "sub": "google-sub-123456",
        "email": "traveller@example.com",
        "email_verified": True,
        "name": "Aarav Sharma",
        "given_name": "Aarav",
        "family_name": "Sharma",
        "picture": "https://example.com/avatar.jpg",
        "locale": "en",
    }
    payload.update(overrides)
    return payload


@override_settings(GOOGLE_CLIENT_ID=TEST_CLIENT_ID, SECURE_SSL_REDIRECT=False)
class GoogleAuthAndJWTTests(APITestCase):
    @patch("travel.auth_views.google_id_token.verify_oauth2_token")
    def test_valid_google_login_creates_user_and_returns_jwt(self, mock_verify):
        mock_verify.return_value = valid_google_payload()

        response = self.client.post("/api/auth/google/", {"id_token": "valid-token"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertEqual(response.data["user"]["email"], "traveller@example.com")
        self.assertIn("solstice_refresh_token", response.cookies)
        self.assertTrue(response.cookies["solstice_refresh_token"]["httponly"])
        self.assertEqual(GoogleAccount.objects.count(), 1)
        self.assertEqual(User.objects.count(), 1)

    @patch("travel.auth_views.google_id_token.verify_oauth2_token")
    def test_existing_google_account_does_not_duplicate(self, mock_verify):
        mock_verify.return_value = valid_google_payload()
        self.client.post("/api/auth/google/", {"id_token": "t1"}, format="json")
        response = self.client.post("/api/auth/google/", {"id_token": "t2"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(GoogleAccount.objects.count(), 1)
        self.assertEqual(User.objects.count(), 1)

    @patch("travel.auth_views.google_id_token.verify_oauth2_token")
    def test_invalid_or_expired_google_token_rejected(self, mock_verify):
        mock_verify.side_effect = ValueError("Token expired")
        response = self.client.post("/api/auth/google/", {"id_token": "expired"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch("travel.auth_views.google_id_token.verify_oauth2_token")
    def test_wrong_audience_rejected(self, mock_verify):
        mock_verify.return_value = valid_google_payload(aud="wrong-client-id")
        response = self.client.post("/api/auth/google/", {"id_token": "wrong-aud"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch("travel.auth_views.google_id_token.verify_oauth2_token")
    def test_unverified_email_rejected(self, mock_verify):
        mock_verify.return_value = valid_google_payload(email_verified=False)
        response = self.client.post("/api/auth/google/", {"id_token": "unverified"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    @patch("travel.auth_views.google_id_token.verify_oauth2_token")
    def test_duplicate_email_with_different_google_sub_rejected(self, mock_verify):
        user = User.objects.create_user(username="existing", email="traveller@example.com")
        GoogleAccount.objects.create(user=user, google_sub="original-sub", email="traveller@example.com", email_verified=True)

        mock_verify.return_value = valid_google_payload(sub="different-sub")
        response = self.client.post("/api/auth/google/", {"id_token": "conflict"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    def test_me_requires_authentication(self):
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch("travel.auth_views.google_id_token.verify_oauth2_token")
    def test_jwt_lifecycle_me_verify_refresh_and_logout(self, mock_verify):
        mock_verify.return_value = valid_google_payload()
        login_res = self.client.post("/api/auth/google/", {"id_token": "valid"}, format="json")
        access = login_res.data["access"]

        me_res = self.client.get("/api/auth/me/", HTTP_AUTHORIZATION=f"Bearer {access}")
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["user"]["email"], "traveller@example.com")

        verify_res = self.client.post("/api/auth/token/verify/", {"token": access}, format="json")
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)

        refresh_res = self.client.post("/api/auth/token/refresh/", {}, format="json")
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", refresh_res.data)

        logout_res = self.client.post("/api/auth/logout/", {}, format="json")
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        post_logout_refresh = self.client.post("/api/auth/token/refresh/", {}, format="json")
        self.assertEqual(post_logout_refresh.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_health_and_database_health_endpoints(self):
        health_res = self.client.get("/api/health/")
        db_res = self.client.get("/api/health/database/")
        self.assertEqual(health_res.status_code, status.HTTP_200_OK)
        self.assertEqual(db_res.status_code, status.HTTP_200_OK)
        self.assertEqual(db_res.data["database"], "ok")

    def test_google_sub_unique_constraint(self):
        u1 = User.objects.create_user(username="u1", email="u1@example.com")
        u2 = User.objects.create_user(username="u2", email="u2@example.com")
        GoogleAccount.objects.create(user=u1, google_sub="same-sub", email="u1@example.com", email_verified=True)
        with self.assertRaises(IntegrityError):
            GoogleAccount.objects.create(user=u2, google_sub="same-sub", email="u2@example.com", email_verified=True)
