from django.conf import settings
from django.db import models


class Inquiry(models.Model):
    name = models.CharField(max_length=120)
    email = models.EmailField(max_length=254)
    destination = models.CharField(max_length=120)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} - {self.destination}"


class GoogleAccount(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="google_account",
    )
    google_sub = models.CharField(max_length=255, unique=True, db_index=True)
    email = models.EmailField(max_length=254, db_index=True)
    email_verified = models.BooleanField(default=False)
    full_name = models.CharField(max_length=255, blank=True, default="")
    given_name = models.CharField(max_length=150, blank=True, default="")
    family_name = models.CharField(max_length=150, blank=True, default="")
    picture_url = models.URLField(max_length=500, blank=True, default="")
    locale = models.CharField(max_length=32, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.email} ({self.google_sub})"
