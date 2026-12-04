# SafeCircle

Anonymous peer-to-peer emotional support platform for adults aged 18+, connecting Talkers with trained, approved volunteer Listeners in private, text-only sessions.

## Tech Stack
- **Frontend:** React 19, Vite 8, TypeScript, Tailwind CSS v4
- **Backend:** Node.js, Express, TypeScript, WebSocket (`ws`), Zod, JWT
- **Data Stores:** MongoDB (Mongoose) + Redis (`ioredis` Pub/Sub), with automatic in-memory fallback when `MONGODB_URI` / `REDIS_URL` are omitted

## Requirements
- Node.js 20+ and npm

## Installation & Environment Setup
```bash
npm install
npm --prefix backend install
cp backend/.env.example backend/.env
```

## Running Locally
Start backend (`http://localhost:4000`, WebSocket `/ws`) and frontend (`http://localhost:3000`, proxying `/api` and `/ws`):
```bash
npm --prefix backend run dev
npm run dev
```

## Testing & Verification
```bash
npm --prefix backend run lint
npm --prefix backend test
npm run lint
npm run build
```

## Project Structure
- `src/` — React + Vite frontend
- `backend/src/` — Layered Express + WebSocket API (`config`, `routes`, `controllers`, `services`, `repositories`, `models`, `middlewares`, `validators`, `integrations`, `utils`, `constants`)
- `backend/tests/` — Vitest + Supertest + WebSocket integration tests
- `docs/` — AI context & architecture docs (`CONTEXT.md`, `API_CONTRACT.md`, `DATABASE.md`, `SECURITY.md`, `DEPLOYMENT.md`, etc.)
