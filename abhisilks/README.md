# AbhiSilks — AI-Powered Silk Saree Ecommerce

A fully automated ecommerce system for a family-owned silk saree business.
One owner, two parents who pack orders, 100 AI repos working together.

## Quick Start

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full setup.

**Fastest path (5 min):**
```bash
cd server && npm install
cp .env.example .env   # fill MONGODB_URI + JWT_SECRET
npm run setup          # creates indexes + admin accounts
node server.js
curl http://localhost:5000/api/health
```

## Architecture

| Layer | Technology | Hosting |
|---|---|---|
| Frontend | React + Vite + Capacitor | Vercel / Play Store |
| Backend | Node.js + Express | Render |
| Database | MongoDB | Atlas |
| AI agent | Anthropic Claude / local ollama | API / self-hosted |
| Automation | AbhiSilks Automaton (forked Conway) | same server |
| 100 AI repos | repos/ folder | self-hosted / cloud GPU |

## The Three Panels

| URL | Who | What |
|---|---|---|
| `/` | Customers | Shop, cart, checkout, orders, tracking |
| `/admin` | Father + Mother | Packing list, investment tracker, chatbot |
| `/owner` | Owner only | Full AI command centre (all 10 pages) |

## Key Business Rules

- **Owner 30% profit share** — private, never exposed to parents or API responses
- **All media needs owner approval** before posting to Instagram/YouTube
- **All returns need owner review** — no auto-approval
- **7-day escrow** after delivery before payment release
- **COD locked** until ₹30L total turnover
- **Automaton freezes** if `abhisilks-rules.txt` is missing

## Running Locally

```bash
# One-time setup
cd server && npm run setup

# Start server
node server.js

# Run tests
npm run integration-test

# Check env vars
npm run verify-env
```

## Environment Variables

See `.env.example` for all variables.

```bash
npm run verify-env   # shows what's set / missing
```

## AI Repos (repos/ folder)

Start in this order for full functionality:
1. `agentmemory` — customer conversation memory
2. `onyx` — semantic knowledge base (Docker)
3. `n8n` — workflow automation (Docker)
4. `ollama` — local LLM inference
5. AbhiSilks server — `node server.js`
6. `automaton` — background AI worker

GPU repos (optional, for content generation):
- `stable-diffusion-webui` — product images + ambassador
- `ArcReel` — video generation for Instagram reels
- `voicebox` — mom's voice cloning

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for startup commands.

## CI/CD

- Push to `main` → auto-deploy to Render (server) + Vercel (client)
- PRs run: syntax check + Vite build + owner 30% leak scan
- Weekly: npm audit + secret scan (gitleaks)

## Sessions Completed

8 sessions total. ~90% code complete. Ready to deploy with env vars.
