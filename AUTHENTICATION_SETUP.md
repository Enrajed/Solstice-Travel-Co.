# Authentication Setup (`AUTHENTICATION_SETUP.md`)

## Architecture Overview
1. **Frontend (`LoginPage` in `myproject/frontend/src/App.jsx`):** Loads Google Identity Services (`https://accounts.google.com/gsi/client`), renders the official Sign-In button using `GOOGLE_CLIENT_ID`, and sends the Google `id_token` to `POST /api/auth/google/`.
2. **Backend (`GoogleAuthView` in `myproject/travel/auth_views.py`):** Verifies the `id_token` signature, issuer, audience (`GOOGLE_CLIENT_ID`), expiration, and `email_verified` claim using `google-auth`.
3. **User & Account Storage:** Maps the verified Google `sub` to `travel.models.GoogleAccount` (OneToOne with `django.contrib.auth.models.User`).
4. **JWT Issuance:** Issues a Simple JWT `access` token in the JSON response (15 min default) and sets the `refresh` token in an `HttpOnly`, `SameSite=Lax` cookie (`solstice_refresh_token`, 7 days default, rotated & blacklisted on refresh/logout).

See [AUTH.md](AUTH.md) for step-by-step Google Cloud Console instructions.
