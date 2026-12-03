# Elf on the Chat — Build Plan

Goal: ship a festive AI concierge for NERDCONF Merry Shipmas (December 12-19, 2026) that helps attendees find gifts, write cards, track parcels, and share wishlists — all within a $0 hosting budget.

## Product shape

A single-page web app with two main surfaces:

1. **Chat concierge** at `/` — the primary interface. Users ask natural-language questions and receive concise, practical answers.
2. **Shared wishlist** at `/wishlist/:slug` — a read-only page generated from chat output or a small form, shareable by link.

The tone should be warm, specific, and calm. No emojis in the UI. English only for the interface.

## Planned features

### 1. Gift finder with web search

- Accept a person description, interests, budget, and occasion.
- Use the LLM to produce a short list of gift directions.
- Add web search so recommendations can include real products, prices, and links.
- Prefer free search options: provider-native search if available, a free search API tier, or a curated product fallback.
- Return structured suggestions the UI can render as cards.

### 2. Parcel tracking links

- Detect tracking numbers and carrier names in chat.
- Map common carriers to official tracking URLs.
- Show a direct "Track parcel" link instead of asking users to hunt through carrier sites.
- If the carrier is unknown, ask for it or link to a carrier lookup page.

### 3. Card writer

- Collect recipient, relationship, tone, and key details.
- Draft 2-3 short card options.
- Keep messages under ~80 words by default, with an option for longer notes.
- Avoid clichés unless the user asks for them.

### 4. Shared wishlist

- Let users save gift ideas from chat into a named wishlist.
- Generate a shareable `/wishlist/:slug` URL.
- Store wishlists in a lightweight free-tier datastore or encode small lists in the URL for the hackathon MVP.
- Show item name, note, price estimate, and optional link.

### 5. Deployment on free tiers

- **Frontend:** Vercel Hobby static hosting.
- **Backend:** Hugging Face Space or Render free web service running FastAPI.
- **LLM:** OpenAI-compatible endpoint via `OPENAI_BASE_URL` + `OPENAI_API_KEY`; default OpenAI, fallback Nebius Token Factory.
- Keep all secrets in platform environment variables, never in git.

## Build phases

### Phase 0 — Scaffold (current)

- [x] FastAPI backend with `/health` and `/api/chat`
- [x] OpenAI-compatible client driven by env vars
- [x] Vite + React + TypeScript chat UI
- [x] Wishlist share route shell
- [x] pytest smoke tests with mocked LLM
- [x] README and environment examples

### Phase 1 — Core concierge

- [ ] Improve system prompt for gift/card/tracking intents
- [ ] Add structured response format or tool calls for gift ideas
- [ ] Add basic conversation history handling and length limits
- [ ] Polish empty, loading, and error states

### Phase 2 — Gift finder

- [ ] Add web search tool or provider search
- [ ] Render product suggestions with title, price, and link
- [ ] Add budget and recipient filters
- [ ] Cache repeated searches during a session

### Phase 3 — Parcel tracking

- [x] Carrier detection for USPS, UPS, FedEx, DHL (client-side heuristics in the Pages demo; chat integration pending)
- [x] Tracking URL templates (client-side, in the Pages demo)
- [x] Graceful fallback for unknown carriers (client-side)

### Phase 4 — Card writer

- [ ] Guided card prompts in chat
- [ ] Multiple tone options
- [ ] Copy-to-clipboard output for card text

### Phase 5 — Shared wishlist

- [ ] "Add to wishlist" action in chat responses
- [x] Wishlist persistence (localStorage + URL-encoded share link, no backend)
- [x] Share page polish: copy link, item cards, add/remove items (in the Pages demo)

### Phase 6 — Deployment

- [ ] Deploy backend to Hugging Face Space or Render free tier
- [x] Deploy frontend (GitHub Pages live; Vercel Hobby still possible)
- [ ] Configure `VITE_API_URL` and `CORS_ORIGINS`
- [ ] Add health checks and basic logging

## Technical notes

- Backend stays stateless; conversation history is sent by the frontend.
- LLM calls go through one OpenAI-compatible client so providers can be swapped by env vars.
- Frontend uses React Router for `/` and `/wishlist/:slug`.
- For the hackathon, prefer small, reliable features over broad coverage.

## Open questions

- Which free web search option is available to the team?
- Should wishlists persist server-side or only via shareable URLs?
- Which carriers matter most for the audience?
- Is a HF Space Docker backend or a Render free service easier for the team?
