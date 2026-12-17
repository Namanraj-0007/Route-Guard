# Deployment guide

## Backend on Render

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn config.wsgi:application`
- Set `DJANGO_SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and the selected routing provider key (`ORS_API_KEY` or `HERE_API_KEY`).
- Run `python manage.py migrate` as a release step before serving requests.

## Frontend on Vercel

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_BASE_URL` to the deployed backend's `/api` URL. Set `VITE_MAP_STYLE_URL` only when using a different public MapLibre compatible style.

After deployment, verify the health endpoint, location search, route analysis, provider error handling, and browser CORS from the hosted frontend. No hosted deployment is published as part of local verification.
