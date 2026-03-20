# TruthLens Production Deployment Guide

## 1. Provision PostgreSQL
- Option A: use Render managed DB via `render.yaml`.
- Option B: Neon/Supabase and copy the production `DATABASE_URL`.

## 2. Prepare Prisma Migrations
- Run locally from `truthlens-backend`:
```bash
npm ci
npx prisma generate
npx prisma migrate dev --name init_production
```
- Commit `prisma/migrations/*` to git.

## 3. Deploy AI Microservice First
- Service: `truthlens-ai-service`.
- Runtime: Docker (`Dockerfile.ai`).
- The image pre-downloads Hugging Face models at build time via `download_models.py`.
- Health check: `GET /health`.

## 4. Deploy Node Backend
- Service: `truthlens-backend`.
- Build command:
```bash
npm ci && npx prisma generate && npm run build
```
- Pre-deploy migration command:
```bash
npx prisma migrate deploy
```
- Start command:
```bash
npm run start
```
- Set `AI_SERVICE_BASE_URL` to the deployed Python service URL.

## 5. Deploy Frontend (Vercel)
- Set frontend env to point API calls to deployed Node backend URL.
- Set backend `CORS_ALLOWED_ORIGINS` to your exact Vercel domain:
  - `https://your-app.vercel.app`
  - include custom domain if used.

## 6. Environment Variable Checklist

### Node backend (`truthlens-backend`)
- `NODE_ENV=production`
- `PORT` (provided by platform)
- `TRUST_PROXY=true`
- `CORS_ALLOWED_ORIGINS=https://your-app.vercel.app`
- `DATABASE_URL` (Render DB or Neon/Supabase)
- `LOG_LEVEL=info`
- `JWT_SECRET` (32+ random chars)
- `JWT_EXPIRES_IN=7d`
- `BCRYPT_SALT_ROUNDS=12`
- `AI_SERVICE_BASE_URL=https://<ai-service-host>`
- `AI_SERVICE_TIMEOUT_MS=8000`
- `FACT_CHECK_API_BASE_URL=https://factchecktools.googleapis.com/v1alpha1`
- `GOOGLE_API_KEY=<secret>`
- `FACT_CHECK_TIMEOUT_MS=7000`
- `WHOIS_API_URL=https://www.whoisxmlapi.com/whoisserver/WhoisService`
- `WHOIS_API_KEY=<secret>`
- `WHOIS_TIMEOUT_MS=4500`
- `SAFE_BROWSING_API_URL=https://safebrowsing.googleapis.com/v4/threatMatches:find`
- `SAFE_BROWSING_API_KEY=<secret>`
- `SAFE_BROWSING_TIMEOUT_MS=4500`
- `ANALYSIS_CACHE_TTL_HOURS=24`
- `HISTORY_DEFAULT_LIMIT=10`
- `REQUEST_TIMEOUT_MS=10000`
- `MOCK_EXTERNAL_SERVICES=false`

### Python AI (`truthlens-ai-service`)
- `PORT` (provided by platform)
- `CORS_ORIGINS=https://<backend-host>`
- `HF_HOME=/opt/hf-cache`
- `ZERO_SHOT_MODEL_NAME=valhalla/distilbart-mnli-12-1`
- `SENTIMENT_MODEL_NAME=distilbert-base-uncased-finetuned-sst-2-english`
- `MODEL_MAX_TOKENS=512`
- `MAX_CHUNKS=6`
- `XAI_MAX_SENTENCES=24`
- `XAI_MIN_WORDS=6`
- `XAI_TOP_SENTENCES=3`

## 7. Production Validation
- `GET <ai-service>/health` must return `{"status":"ok"}`.
- `GET <backend>/health` must return healthy response.
- Run an authenticated flow:
  - `POST /api/v1/auth/register`
  - `POST /api/v1/analyze`
  - `GET /api/v1/history`
