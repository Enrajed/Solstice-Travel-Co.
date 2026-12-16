import json

from django.conf import settings
from django.db import connection
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie

from travel.models import Inquiry


@ensure_csrf_cookie
def home(request):
    return render(
        request,
        "index.html",
        {
            "api_base_url": settings.API_BASE_URL,
            "google_maps_api_key": settings.GOOGLE_MAPS_API_KEY,
            "google_client_id": settings.GOOGLE_CLIENT_ID,
            "enable_seed_data": settings.ENABLE_SEED_DATA,
        },
    )


def health(request):
    try:
        connection.ensure_connection()
        database_status = "ok" if connection.is_usable() else "unavailable"
    except Exception:
        database_status = "unavailable"
    status_code = 200 if database_status == "ok" else 503
    return JsonResponse({"status": "ok" if status_code == 200 else "degraded", "service": "solstice-travel", "database": database_status}, status=status_code)


def journeys_api(request):
    if request.method != "GET":
        return JsonResponse({"error": "Only GET is supported for journeys."}, status=405)
    return JsonResponse({"data": [], "meta": {"source": "backend", "count": 0}})


def inquiries_api(request):
    if request.method != "POST":
        return JsonResponse({"error": "Only POST is supported for inquiries."}, status=405)
    try:
        payload = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"error": "Request body must be valid JSON.", "code": "INVALID_JSON"}, status=400)

    required_fields = ("name", "email", "destination", "message")
    missing_fields = [field for field in required_fields if not str(payload.get(field, "")).strip()]
    if missing_fields:
        return JsonResponse({"error": "Missing required fields.", "fields": missing_fields, "code": "VALIDATION_ERROR"}, status=400)

    inquiry = Inquiry.objects.create(**{field: str(payload[field]).strip() for field in required_fields})
    return JsonResponse(
        {
            "data": {
                "id": inquiry.id,
                "name": inquiry.name,
                "email": inquiry.email,
                "destination": inquiry.destination,
                "message": inquiry.message,
                "createdAt": inquiry.created_at.isoformat(),
            },
            "meta": {"source": "database"},
        },
        status=201,
    )


def not_found(request, exception):
    return render(request, "404.html", status=404)


def server_error(request):
    return render(request, "500.html", status=500)
