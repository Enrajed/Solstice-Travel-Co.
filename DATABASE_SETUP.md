# Database Setup (`DATABASE_SETUP.md`)

## MySQL Configuration
Django connects to MySQL using `django.db.backends.mysql` and pure-Python `PyMySQL==1.1.1` (loaded in `myproject/myproject/__init__.py`).

Configure `.env`:
```env
DB_ENGINE=django.db.backends.mysql
DB_NAME=solstice
DB_USER=solstice
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=3306
```
For local fallback without MySQL, set `DB_ENGINE=sqlite`.

## Schema Mapping
- Existing `home` models (`contact`, `address`, `destinations`, `accomodations`, `commuting`, `duration`) and `travel.Inquiry` are preserved intact.
- `travel.GoogleAccount` stores verified Google identity (`google_sub` unique, `email`, `email_verified`, `full_name`, `given_name`, `family_name`, `picture_url`, `locale`) linked `OneToOne` to `AUTH_USER_MODEL`.
- `rest_framework_simplejwt.token_blacklist` tables store rotated/blacklisted refresh tokens.

## Migrations & Verification
```powershell
.\myproject\.venv\Scripts\python.exe myproject\manage.py migrate
```
Verify connectivity at `GET /api/health/database/`.
