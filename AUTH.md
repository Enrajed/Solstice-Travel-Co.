# Google Authentication Credentials Setup Guide (`AUTH.md`)

This guide walks you through obtaining and configuring all credentials needed to activate **Google Sign-In (Google Identity Services)**, **JWT authentication**, and **MySQL** in Solstice Travel Co.

---

## A. Google Cloud Console Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Sign in with your Google account.
3. Click the project selector at the top and **Create a new project** (or select an existing project).
4. In the left menu, go to **APIs & Services → OAuth consent screen** (Google Auth Platform).
5. Configure the **OAuth consent screen**:
   - Choose **External** user type (unless using Google Workspace internal only).
   - Fill in **App name** (e.g., `Solstice Travel Co.`), **User support email**, and **Developer contact email**.
6. Under **Audience / Test users**, add your Google email addresses if the app is in **Testing** mode.
7. Go to **APIs & Services → Credentials** (or **Clients**).
8. Click **+ Create Credentials → OAuth client ID**.
9. Select **Web application** as the application type.
10. Under **Authorized JavaScript origins**, add your frontend origins:
    - Local Django: `http://localhost:8000`, `http://127.0.0.1:8000`
    - Local Vite (if used): `http://localhost:5173`, `http://127.0.0.1:5173`
    - Production: `https://your-domain.vercel.app`
11. **Authorized redirect URIs:** Not required for the Google Identity Services (`gsi/client` ID token) flow used by this project.
12. Click **Create** and copy your **Client ID**.

Official docs: [Google Identity Services Overview](https://developers.google.com/identity/gsi/web/guides/overview)

---

## B. Credentials Required

| Credential | Purpose | Where to obtain | Required? |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Identifies your app to Google Sign-In | Google Cloud → Credentials → OAuth 2.0 Client ID | **Mandatory** for Google Login |
| `GOOGLE_CLIENT_SECRET` | Server-side OAuth secret (not needed for ID-token flow) | Google Cloud → Credentials → OAuth 2.0 Client ID | Optional |
| `DJANGO_SECRET_KEY` | Signs Django sessions/tokens | Generate a long random string | **Mandatory** in production |
| `DB_NAME` | MySQL database name | Local MySQL or cloud DB provider | **Mandatory** for MySQL |
| `DB_USER` | MySQL username | Local MySQL or cloud DB provider | **Mandatory** for MySQL |
| `DB_PASSWORD` | MySQL password | Local MySQL or cloud DB provider | **Mandatory** for MySQL |
| `DB_HOST` | MySQL hostname (`localhost` or cloud host) | Local MySQL or cloud DB provider | **Mandatory** for MySQL |
| `DB_PORT` | MySQL port (`3306`) | Local MySQL or cloud DB provider | **Mandatory** for MySQL |

---

## C. Google OAuth Configuration

- **Authorized JavaScript origins:** Exact scheme + host + port where the browser loads the Google Sign-In button (no trailing slash).
  - Development: `http://localhost:8000`, `http://127.0.0.1:8000`, `http://localhost:5173`
  - Production: `https://your-domain.com`
- **Authorized redirect URIs:** Only used for server-side authorization-code redirects; this app uses Google Identity Services (`google.accounts.id.initialize`) and sends the verified `id_token` via `POST /api/auth/google/`.
- **Fixing `origin_mismatch`:** Ensure the exact URL in your browser's address bar (`localhost` vs `127.0.0.1`, `http` vs `https`, port `:8000` vs `:5173`) is listed under **Authorized JavaScript origins**.

---

## D. Configure the `.env` File

Place `.env` in the repository root (`piton/.env`). Copy `.env.example` and replace placeholders (do not wrap values in quotes):

```env
DJANGO_SECRET_KEY=replace-with-a-long-random-secret
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1

DB_ENGINE=django.db.backends.mysql
DB_NAME=solstice
DB_USER=solstice
DB_PASSWORD=replace-with-mysql-password
DB_HOST=localhost
DB_PORT=3306

GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com

JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:8000
FRONTEND_URL=http://localhost:8000
```

- `.env` is listed in `.gitignore`—never commit it to GitHub.
- Restart Django (`runserver`) after editing `.env`.

---

## E. Google Login Activation Checklist

- [ ] Google Cloud project created.
- [ ] Google Auth Platform / OAuth consent screen configured.
- [ ] Test users added if app is in Testing mode.
- [ ] Web Application OAuth Client ID generated.
- [ ] Authorized JavaScript origins configured (`http://localhost:8000`, production URL).
- [ ] `GOOGLE_CLIENT_ID` added to `.env`.
- [ ] MySQL credentials configured in `.env`.
- [ ] Django database connectivity verified (`/api/health/database/`).
- [ ] Google Login tested on localhost.
- [ ] Google Login tested on production domain.
- [ ] Application JWT authentication verified (`/api/auth/me/`).

---

## F. Troubleshooting

- **`Error 400: origin_mismatch`:** Add the exact browser origin (e.g. `http://localhost:8000`) to **Authorized JavaScript origins** in Google Cloud Console.
- **`Error 403: access_denied`:** App is in **Testing** mode and your Google account is not listed under **Test users**.
- **`Invalid or expired Google ID token` / `Invalid Google Client ID`:** Ensure `GOOGLE_CLIENT_ID` in `.env` matches the Client ID used by the frontend.
- **`CORS errors`:** Add your frontend origin to `CORS_ALLOWED_ORIGINS` in `.env`.
- **`Django database connection errors`:** Verify MySQL is running and `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` are correct.
- **`401 Unauthorized` on `/api/auth/me/`:** Access token expired or missing; frontend automatically calls `/api/auth/token/refresh/` using the `HttpOnly` refresh cookie.

---

## Credentials I Need to Configure Manually

1. **`GOOGLE_CLIENT_ID`** (Mandatory for Google Login) — Obtain from Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID.
2. **`VITE_GOOGLE_CLIENT_ID`** (Mandatory if running Vite dev server) — Same value as `GOOGLE_CLIENT_ID`.
3. **`DJANGO_SECRET_KEY`** (Mandatory in production) — Generate a long random string.
4. **`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`** (Mandatory for MySQL) — Obtain from your local MySQL server or cloud MySQL provider.
