from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()


class GoogleAuthSerializer(serializers.Serializer):
    id_token = serializers.CharField(required=True, allow_blank=False, trim_whitespace=True)


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)


class UserProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    given_name = serializers.SerializerMethodField()
    family_name = serializers.SerializerMethodField()
    picture_url = serializers.SerializerMethodField()
    email_verified = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "full_name",
            "given_name",
            "family_name",
            "picture_url",
            "email_verified",
        )
        read_only_fields = fields

    def _google_account(self, obj):
        return getattr(obj, "google_account", None)

    def get_full_name(self, obj):
        account = self._google_account(obj)
        if account and account.full_name:
            return account.full_name
        return f"{obj.first_name} {obj.last_name}".strip() or obj.username

    def get_given_name(self, obj):
        account = self._google_account(obj)
        return (account.given_name if account else "") or obj.first_name

    def get_family_name(self, obj):
        account = self._google_account(obj)
        return (account.family_name if account else "") or obj.last_name

    def get_picture_url(self, obj):
        account = self._google_account(obj)
        return account.picture_url if account else ""

    def get_email_verified(self, obj):
        account = self._google_account(obj)
        return bool(account.email_verified) if account else False
