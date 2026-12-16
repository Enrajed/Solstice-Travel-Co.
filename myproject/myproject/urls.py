"""
URL configuration for myproject project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path

from myproject.views import health, home, inquiries_api, journeys_api
from travel.auth_views import (
    CookieTokenRefreshView,
    DatabaseHealthView,
    GoogleAuthView,
    LogoutView,
    MeView,
    ThrottledTokenVerifyView,
)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', home, name='home'),
    path('home/', home, name='home'),
    path('api/health/', health, name='health'),
    path('api/health/database/', DatabaseHealthView.as_view(), name='database-health'),
    path('api/auth/google/', GoogleAuthView.as_view(), name='auth-google'),
    path('api/auth/token/refresh/', CookieTokenRefreshView.as_view(), name='auth-token-refresh'),
    path('api/auth/token/verify/', ThrottledTokenVerifyView.as_view(), name='auth-token-verify'),
    path('api/auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('api/auth/me/', MeView.as_view(), name='auth-me'),
    path('api/journeys/', journeys_api, name='journeys-api'),
    path('api/inquiries/', inquiries_api, name='inquiries-api'),
]

handler404 = "myproject.views.not_found"
handler500 = "myproject.views.server_error"
