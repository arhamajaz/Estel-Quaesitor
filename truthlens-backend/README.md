# TruthLens Backend (Brain Connector)

Production-ready Node.js + TypeScript backend boilerplate for:

- `POST /api/v1/analyze`
- orchestration with an external Python AI microservice
- external fact-check API integration (Google Fact Check style)
- aggregated trust scoring response

## Run

```bash
npm install
cp .env.example .env
npm run dev
```

## Folder Structure

```text
truthlens-backend/
  src/
    app.ts
    server.ts
    clients/
    config/
    controllers/
    dto/
    errors/
    middleware/
    routes/
    services/
    utils/
```
