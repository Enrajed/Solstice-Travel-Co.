# API Documentation (`API_DOCUMENTATION.md`)

Base URL: `/api` (configurable via `API_BASE_URL`).

## Authentication Endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/google/` | Public (`AllowAny`, throttled) | Verify Google `id_token`, create/login user, return `access` JWT + set `HttpOnly` refresh cookie |
| `POST` | `/api/auth/token/refresh/` | Public (`AllowAny`, throttled) | Rotate refresh token (from `HttpOnly` cookie or body) and return new `access` JWT |
| `POST` | `/api/auth/token/verify/` | Public (`AllowAny`, throttled) | Verify an `access` or `refresh` JWT (`{"token": "..."}`) |
| `POST` | `/api/auth/logout/` | Public (`AllowAny`, throttled) | Blacklist refresh token and clear `solstice_refresh_token` cookie |
| `GET` | `/api/auth/me/` | `Bearer <access>` (`IsAuthenticated`) | Return authenticated user profile |

## Health Endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health/` | Public | Application & database status |
| `GET` | `/api/health/database/` | Public | Database connectivity status (`{"status": "ok", "database": "ok"}`) |

## Protected API Usage
Send the access token in the `Authorization` header:
```http
Authorization: Bearer <ACCESS_TOKEN>
```
If a request returns `401 Unauthorized`, the frontend `apiClient.js` automatically calls `POST /api/auth/token/refresh/` with `credentials: "include"` and retries once.
