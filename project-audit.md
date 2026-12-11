# Project Audit

Audit date: 2026-12-10

## Executive summary

The original project was a small Django 6.1.4 server-rendered landing page for Solstice Travel Co. It now uses React 19.3.1 and Vite 8.4.2 for the frontend while keeping Django as the backend, API boundary, and Vercel runtime. The existing design identity was retained, while the frontend was moved into a maintainable React application that supports seed data today and a future backend API.

## Original stack

- Framework: Django 6.1.4.
- Languages: Python, HTML, CSS, and browser JavaScript.
- Runtime metadata: Python 3.13.2 in the existing virtual environment; Python 3.12.7 was available on the host for validation.
- Package manager: pip.
- Dependency manifest before the audit: missing. There was no lockfile.
- Database: SQLite at `myproject/db.sqlite3`; no models or application data were present.
- UI: custom CSS and vanilla JavaScript; Google Fonts were loaded remotely.
- Routing: Django URL routing with only `/home/` before the audit.
- Authentication: Django authentication middleware was installed, but no application authentication flow existed.
- API integration: none before the audit.
- Deployment configuration: none before the audit.

The existing virtual environment was not portable: its launcher referenced `C:\Users\rajbe\AppData\Local\Programs\Python\Python313\python.exe`, which was inaccessible in this environment. It is ignored by Git and should be recreated per machine.

## Findings

- `DEBUG` was hardcoded to `True`.
- A development secret key was committed in settings.
- `ALLOWED_HOSTS` was empty.
- `STATIC_ROOT` and a dependency manifest were missing.
- `static/images` was empty even though the template referenced local JPG files.
- External image fallbacks hid missing local assets and made the page dependent on third-party image availability.
- Most CSS and JavaScript lived in one large template.
- Only `/home/` rendered the page; `/` and a custom 404 were absent.
- No loading, empty, network error, unauthorized, or session-expiration states existed.
- No environment-based API URL or seed-data switch existed.
- The old `MAILERS` setting is rejected by Django 6.1 when `EMAIL_BACKEND` is configured.
- SQLite is suitable for local development only; Vercel function storage is not a production persistence layer.

## Implemented changes

- Added environment-driven production settings, security headers, allowed hosts, CSRF origins, and static collection.
- Added `requirements.txt` with the detected direct dependency: `Django==6.1.4`.
- Added a root `.gitignore` and `.env.example`.
- Added `/`, `/home/`, health, journeys, and inquiry API routes.
- Added custom 404 and 500 pages.
- Replaced missing raster references with local SVG artwork.
- Extracted styles to `static/css/site.css`.
- Added a Vite React application under `myproject/frontend` with a generated `package-lock.json`.
- Added React components, a React error boundary, and Vite production output under `static/react`.
- Added frontend API and seed services under `frontend/src/api`.
- Added centralized API URL, authentication-header support, timeout handling, JSON/FormData handling, CSRF support, and API error normalization.
- Added seed-mode search, filtering, locally captured demo inquiry behavior, loading state, empty state, network error state, and unauthorized/session-expiration messaging.
- Added responsive navigation, accessible labels, keyboard focus styles, reduced-motion support, and a form with native plus custom validation.
- Added `myproject/vercel.json` to run the React build, collect Django static files, and apply immutable static-asset caching.
- Removed the unused vanilla JavaScript frontend bundle from `static/js`.

## Dependency audit

The installed environment contains Django 6.1.4, asgiref 3.13.0, sqlparse 0.6.1, and tzdata 2026.6. The frontend uses React 19.3.1, React DOM 19.3.1, Vite 8.4.2, and `@vitejs/plugin-react` 6.3.1. `npm install` generated a lockfile and `npm audit --omit=dev` reported zero vulnerabilities.

The original virtual environment could not execute its Python launcher, so its `pip check` could not be run through that launcher. Reusing its site-packages with the available Python 3.12.7 interpreter produced `No broken requirements found`. Recreate a clean environment before local development.

## Vercel assessment

Vercel natively detects Django from `manage.py`, the dependency manifest, and the WSGI/ASGI settings. The Vercel project must use `myproject` as its Root Directory because that directory contains `manage.py`, `requirements.txt`, `package.json`, `vercel.json`, templates, and static files. The React frontend adds a Node/Vite build before Django static collection.

The included Vercel configuration runs `npm run build && python manage.py collectstatic --noinput` and applies long-lived caching to `/static/`. Vercel environment variables must include `DJANGO_SECRET_KEY`; the settings intentionally fail fast if Vercel tries to import the application without it.

## Validation evidence

- Django `check`: passed with no issues.
- `npm run build`: passed with Vite 8.4.2; generated `app.js` and `app.css`.
- `npm audit --omit=dev`: passed with zero vulnerabilities.
- `collectstatic --noinput`: passed; 141 static files were collected after the React bundle was built.
- Route probe with an allowed host: `/`, `/home/`, `/api/health/`, and `/api/journeys/` returned 200; an unknown route returned 404.
- Production-mode custom 404 content: passed.
- Seed-disabled server-rendered page: passed; journey cards are client-loaded and no fake records are rendered into the HTML.
- React bundle integration: passed; Django rendered the React root, generated asset references, and seed configuration.
- Browser automation was not available in the workspace, so real viewport screenshots, browser console inspection, and click-by-click browser testing remain a manual deployment verification step.

## Remaining limitations

- No real backend is connected. `API_BASE_URL` must point to one before production inquiries can be persisted.
- The local Django journeys endpoint intentionally returns an empty backend response; it does not create fake backend records.
- SQLite remains a development database and should not be used for persistent Vercel data.
- The Google Fonts stylesheet is a third-party integration; the system-font fallbacks keep the page usable if it is unavailable.
