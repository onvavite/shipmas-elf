# Elf on the Chat

An AI Christmas concierge for the NERDCONF Merry Shipmas hackathon (December 12-19, 2026). The app helps attendees find gifts, write cards, track parcels, and share wishlists through a simple chat interface.

This repository is currently a **scaffold**: it has the frontend shell, backend API skeleton, environment templates, and smoke tests, but not the full product features yet.

## Live demo

Frontend-only demo (no backend deployed yet): **https://onvavite.github.io/shipmas-elf/**

What already works with no backend and no account: parcel tracking (UPS / FedEx / USPS / DHL detection with official carrier links) and the shared wishlist (saved on the device, the list travels inside the shared URL). The chat needs a deployed backend — see "Chat without a paid key" below.

## Concept

Elf on the Chat is a festive, friendly assistant that turns holiday chaos into a short conversation:

- **Gift finder** — describe the person and budget; get thoughtful ideas, with web search planned for live products and links.
- **Parcel tracking** — paste a tracking number or carrier link; get a direct tracking page.
- **Card writer** — draft short, warm Christmas messages for friends, family, coworkers, and hosts.
- **Shared wishlist** — collect gift ideas into a shareable page.

The interface is intentionally calm and clean: deep pine green, warm paper, cranberry accents, and gold details. No emojis in the UI.

## Architecture

```text
frontend/  Vite + React + TypeScript SPA
    |
    |  POST /api/chat  { message, history }
    v
backend/   FastAPI service
    |
    |  OpenAI-compatible chat completions
    v
LLM provider  OPENAI_BASE_URL + OPENAI_API_KEY
              default: OpenAI
              fallback: Nebius Token Factory
```

- **Frontend** serves the chat UI and `/wishlist/:slug` share pages. In development it proxies `/api` and `/health` to `http://localhost:8000`.
- **Backend** exposes `GET /health` and `POST /api/chat`. It builds a concierge system prompt, forwards the conversation to an OpenAI-compatible provider, and returns `{ "reply": "..." }`.
- **LLM client** is configured only through environment variables. No API keys are committed.

## $0-cost stack

| Piece | Planned free tier |
| --- | --- |
| Frontend hosting | Vercel Hobby |
| Backend hosting | Hugging Face Space or Render free web service |
| LLM provider | OpenAI-compatible endpoint configured by env vars; use provider credits/free tiers such as Nebius Token Factory when available |

Hosting can stay at $0. LLM usage depends on the provider account you configure; do not commit keys.

## Repository layout

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app, /health and /api/chat
│   │   ├── llm.py           # OpenAI-compatible client
│   │   └── schemas.py       # request/response models
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_api.py      # pytest smoke tests with mocked LLM
│   ├── .env.example
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/
│   ├── src/
│   │   ├── api.ts           # backend client
│   │   ├── pages/           # chat + wishlist routes
│   │   └── components/      # layout shell
│   ├── .env.example
│   ├── vercel.json          # SPA rewrites for Vercel
│   └── vite.config.ts       # dev proxy to backend
└── docs/
    └── PLAN.md              # build plan for the full product
```

## Setup

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
# edit .env and set OPENAI_API_KEY, optionally OPENAI_BASE_URL / OPENAI_MODEL
uvicorn app.main:app --reload --port 8000
```

Smoke test:

```bash
cd backend
pytest
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
# leave VITE_API_URL empty for local dev, or set it to your deployed backend
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies API calls to `http://localhost:8000`.

Build check:

```bash
cd frontend
npm run build
```

## Environment variables

### Backend (`backend/.env`)

| Variable | Purpose | Default |
| --- | --- | --- |
| `OPENAI_API_KEY` | API key for the OpenAI-compatible provider | required for real chat |
| `OPENAI_BASE_URL` | Provider base URL | `https://api.openai.com/v1` |
| `OPENAI_MODEL` | Chat model name | `gpt-4o-mini` |
| `OPENAI_TIMEOUT_SECONDS` | Request timeout | `30` |
| `CORS_ORIGINS` | Allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |

### Chat without a paid key

The backend is provider-agnostic: point `OPENAI_BASE_URL` / `OPENAI_API_KEY` at any OpenAI-compatible provider. The documented fallback is Nebius Token Factory (see below); no credits have been committed to any provider yet, so chat stays off until a key is configured. The demo's parcel tracker and wishlist need no key at all.

To use the Nebius Token Factory fallback, set:

```bash
OPENAI_BASE_URL=https://api.tokenfactory.nebius.com/v1/
OPENAI_API_KEY=your-nebius-key
OPENAI_MODEL=your-supported-model
```

### Frontend (`frontend/.env`)

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Absolute backend URL for production builds; leave empty in local dev to use the Vite proxy |

## API

### `GET /health`

```json
{ "status": "ok", "service": "elf-on-the-chat" }
```

### `POST /api/chat`

Request:

```json
{
  "message": "Find a gift for Maya who loves hiking and photography.",
  "history": [
    { "role": "user", "content": "I need Secret Santa ideas." },
    { "role": "assistant", "content": "I can help narrow that down." }
  ]
}
```

Response:

```json
{ "reply": "Here are a few gift ideas..." }
```

## Deployment notes

The frontend is deployed to GitHub Pages via `.github/workflows/pages.yml` (build on GitHub runners, SPA fallback via `404.html`). The backend is not deployed yet.

- **Frontend:** build `frontend/` and deploy the `dist/` output to Vercel Hobby. `frontend/vercel.json` already rewrites SPA routes to `index.html`.
- **Backend:** deploy `backend/` as a Dockerized FastAPI app to Hugging Face Spaces, or as a free Render web service. Set the same env vars there.
- **Frontend production:** set `VITE_API_URL` to the deployed backend origin before building, and add that origin to `CORS_ORIGINS` on the backend.

## Verification

```bash
cd backend && pytest
cd ../frontend && npm run build
```
