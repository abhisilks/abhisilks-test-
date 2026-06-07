# AbhiSilks — Deployment Guide

## Prerequisites

Install before starting:

| Tool | Version | Notes |
|---|---|---|
| Node.js | 18+ | `node --version` to check |
| Python | 3.10+ | For SD-Forge, voicebox, ArcReel |
| Docker | Latest | For onyx, n8n |
| Git | Any | To clone repos |
| ollama | Latest | `curl -fsSL https://ollama.com/install.sh \| sh` |
| GitHub CLI | Latest | `gh auth login` |

---

## Environment Setup

Copy `.env.example` to `.env` and fill in values.

### Required immediately (app won't start without these)

```
MONGODB_URI=           # MongoDB Atlas connection string
JWT_SECRET=            # Random 64-char string: openssl rand -hex 32
OWNER_EMAIL=           # Your email (creates owner account)
FATHER_EMAIL=          # Father's email
MOTHER_EMAIL=          # Mother's email
```

### Required for customer agent (WhatsApp)

```
META_VERIFY_TOKEN=     # Any string you choose for webhook verification
META_ACCESS_TOKEN=     # From Meta Business → WhatsApp → API Setup
META_PHONE_NUMBER_ID=  # From Meta WhatsApp API setup
PARENTS_WHATSAPP_PHONE=91XXXXXXXXXX  # Parent's number for order alerts
ADMIN_WHATSAPP_PHONE=91XXXXXXXXXX    # Your number for admin alerts
```

### Required for AI agent (one of these)

```
ANTHROPIC_API_KEY=     # If using Claude API (recommended for production)
OLLAMA_URL=http://localhost:11434  # If using local ollama (default)
AGENT_MODEL=glm4       # Model name for ollama
REASON_MODEL=deepseek-r1:7b
```

### Required for content pipeline (social + video)

```
INSTAGRAM_ACCESS_TOKEN=   # Meta Business → Instagram API
FACEBOOK_PAGE_ACCESS_TOKEN=
YOUTUBE_API_KEY=          # Google Cloud Console → YouTube Data API v3
N8N_URL=http://localhost:5678
N8N_WEBHOOK_URL=          # Your n8n webhook URL
N8N_WEBHOOK_SECRET=       # Random secret for webhook auth
```

### Required for voice calls (OVOS)

```
OVOS_API_URL=http://localhost:8181
OVOS_VOICE_PROFILE=mom   # Voice profile name
VOICEBOX_URL=http://localhost:9001
```

### Required for push notifications (Firebase)

```
FIREBASE_PROJECT_ID=
FIREBASE_PRIVATE_KEY=     # Paste the full JSON key (with newlines)
FIREBASE_CLIENT_EMAIL=
FIREBASE_STORAGE_BUCKET=
```

### Required for content generation (GPU features)

```
SD_FORGE_URL=http://localhost:7860   # Stable Diffusion Forge API
ARCREEL_URL=http://localhost:9002    # ArcReel video agent
DEERFLOW_URL=http://localhost:9003   # DeerFlow research agent
WAN2_MODEL_DIR=/path/to/wan2/models
WHISPER_MODEL=base                   # small/medium/large for better accuracy
YOLO_MODEL_PATH=/path/to/yolov8.pt
VLLM_API_URL=http://localhost:8000
VLLM_MODEL=Qwen/Qwen2.5-7B-Instruct
INFERENCE_MODEL=deepseek-r1:7b
```

### Required for knowledge + automation

```
AGENTMEMORY_URL=http://localhost:3333
AGENTMEMORY_SECRET=       # Random secret
ONYX_URL=http://localhost:3000
ONYX_API_KEY=             # From onyx admin panel
OPENHANDS_URL=http://localhost:3001
OPENHANDS_API_KEY=
AUTOMATON_CONTROL_URL=http://localhost:4000
AUTOMATON_ALERT_SECRET=   # Random secret
```

### Optional integrations

```
REDIS_URL=redis://localhost:6379   # Optional — app works without it (slower)
GITHUB_REPO=owner/repo             # For automaton deploy triggers
GITHUB_TOKEN=                      # GitHub Personal Access Token
APP_VERSION=1.0.0
PLAY_STORE_URL=https://play.google.com/store/apps/details?id=com.abhisilks
```

### Feature flags (all default false — enable as ready)

```
ENABLE_COD=false
ENABLE_LOYALTY=false
ENABLE_REFERRAL=false
ENABLE_RECOMMENDATION=false
ENABLE_FLASH_SALE=false
ENABLE_AR_TRYON=false
ENABLE_VOICE_CALLS=false
ENABLE_AMBASSADOR=false
ENABLE_FINE_TUNE=false
```

---

## Service Startup Order

Start services in this exact order:

**1. MongoDB Atlas** — cloud, no action needed

**2. Redis** (optional, for caching)
```bash
redis-server
```

**3. ollama** (local LLM)
```bash
ollama serve
ollama pull deepseek-r1          # Reasoning model
ollama pull llava                # Vision tasks (image search)
ollama pull glm4                 # Multilingual customer agent
```

**4. agentmemory**
```bash
cd repos/agentmemory
npm install
npm start
# Runs on :3333
```

**5. onyx** (knowledge base)
```bash
cd repos/onyx
docker compose -f docker-compose.abhisilks.yml up -d
# Runs on :3000
```

**6. n8n** (workflow automation)
```bash
cd repos/n8n
docker compose -f docker-compose.abhisilks.yml up -d
# Runs on :5678 — open browser to configure
```

**7. Stable Diffusion Forge** (GPU required)
```bash
cd repos/stable-diffusion-webui
python launch.py --api --port 7860 --nowebui
```

**8. voicebox** (voice cloning)
```bash
cd repos/voicebox
pip install -r requirements.txt
uvicorn main:app --port 9001
```

**9. ArcReel** (video agent)
```bash
cd repos/ArcReel
pip install -r requirements.txt
uvicorn main:app --port 9002
```

**10. AbhiSilks server**
```bash
cd server
node server.js
# Runs on :5000
```

**11. Automaton** (background AI worker)
```bash
cd repos/automaton
npm install
npx tsx src/index.ts
```

---

## One-Time Setup Checklist

Run these once after first deploy:

- [ ] Create admin accounts: `node server/scripts/init-admin-users.js`
- [ ] Initialise father's capital: `POST /api/automaton/wallet/init-father-capital`
- [ ] Import n8n workflows: open n8n UI → Import → `repos/n8n/workflows/`
- [ ] Connect Instagram account in n8n workflow
- [ ] Connect YouTube account in n8n workflow
- [ ] Connect Facebook page in n8n workflow
- [ ] Create Firebase project → download service account JSON → paste into .env
- [ ] Generate ambassador reference image (SD-Forge + IP-Adapter)
- [ ] Install IP-Adapter in SD-Forge (`Extensions → Install from URL`)
- [ ] Record mom's voice (5 min audio → upload to voicebox for cloning)
- [ ] Set `PARENTS_WHATSAPP_PHONE` to father's/mother's number
- [ ] Set webhook URL in Meta Business → WhatsApp → Configuration
- [ ] Test connections: `node server/scripts/test-connections.js`

---

## Testing Each Feature

**Customer WhatsApp agent**
```
1. Send a WhatsApp message to your business number
2. Check server logs — should see [Agent] processing
3. You should receive an AI reply within 5-10 seconds
```

**Owner approval dashboard**
```
1. Log in at /admin as owner
2. Go to Approvals
3. Add a product via API — it appears in pending media
4. Swipe right to approve, left to reject
```

**Escrow + profit split**
```
1. Place a test order (POST /api/orders with test items)
2. Check MongoDB — EscrowTransaction should be created
3. Wait for delivery, then POST /api/orders/:id/status {status: "delivered"}
4. After releaseAt time, escrow cron fires and creates AutomatonAlert
```

**Parent order notification**
```
1. Confirm any order (PUT /api/orders/:id {status: "paid"})
2. Parent's WhatsApp (PARENTS_WHATSAPP_PHONE) receives message within seconds
```

**Voice greeting**
```
1. Open /admin panel
2. Say "Hey Abhi" — VoiceMic activates
3. Panel-aware: admin hears today's order count, owner hears pending approvals
```

---

## Play Store Build

```bash
# From client/
npx cap sync android
npx cap open android
# Then in Android Studio:
# Build → Generate Signed Bundle/APK → Android App Bundle
# Sign with your keystore
# Upload to Play Console → Internal Testing first
```

**Play Store checklist:**
- [ ] App icon (512×512 PNG, no alpha)
- [ ] Feature graphic (1024×500)
- [ ] Screenshots (phone + tablet)
- [ ] Privacy policy URL
- [ ] Content rating questionnaire
- [ ] Target API level 33+

---

## Hardware Requirements

### Minimum — basic operation (customer agent + orders)
Any server with 2 GB RAM. **Oracle Cloud free tier works** (2 AMD vCPUs, 24 GB RAM ARM on free tier).

What runs on Oracle free tier (24/7 free):
- AbhiSilks backend (Node.js)
- Automaton (lightweight polling mode)
- agentmemory
- n8n
- Customer text agent (using Anthropic API key — no GPU needed)

### Required for AI content generation (images + video)
GPU with **8 GB+ VRAM** — RTX 3060 or better.

Alternatively: cloud GPU rental:
- [RunPod](https://runpod.io) — pay per hour, ~$0.20-0.40/hr for RTX 3090
- [Vast.ai](https://vast.ai) — cheaper, less reliable
- [Lambda Labs](https://lambdalabs.com) — reliable, $1-2/hr

What needs GPU:
- Video generation (Wan2.1, LTX-Video in ArcReel)
- Image generation (SD-Forge, Sana — ambassador creation, product mockups)
- NeMo fine-tuning (only quarterly, can rent GPU for a few hours)

### Voice calls
Any CPU server, no GPU needed. OVOS + voicebox run comfortably on 2 GB RAM.

---

## Common Issues

**"Cannot connect to MongoDB"**
→ Check MONGODB_URI in .env. Whitelist your server IP in Atlas → Network Access.

**"ollama model not found"**
→ Run `ollama pull glm4` and `ollama pull deepseek-r1` before starting server.

**"WhatsApp webhook not receiving messages"**
→ Your server must be publicly accessible. Use ngrok for local dev: `ngrok http 5000`
→ Then set Meta webhook URL to `https://your-ngrok.ngrok.io/api/webhook`

**"Firebase push notifications not working"**
→ Check FIREBASE_PRIVATE_KEY — it must include the full `-----BEGIN PRIVATE KEY-----` header.
→ Make sure the Android app has `google-services.json` from the same Firebase project.

**"CORS errors in the browser"**
→ Add your domain to `ALLOWED_ORIGINS` in .env:
  `ALLOWED_ORIGINS=https://abhisilks.com,https://www.abhisilks.com`

**"Razorpay webhook signature invalid"**
→ The webhook route must receive raw body. Verify in server.js:
  `app.use('/api/payments/webhook', express.raw({ type: 'application/json' }))` is before `express.json()`.
→ Check RAZORPAY_WEBHOOK_SECRET matches what you set in Razorpay Dashboard → Webhooks.

**"WhatsApp messages not arriving on webhook"**
→ Verify WEBHOOK_VERIFY_TOKEN (or META_VERIFY_TOKEN) matches exactly what you entered in Meta Developer Console.
→ Make sure your server URL is publicly accessible (not localhost).

**"onyx not responding"**
→ Run: `docker compose -f repos/onyx/docker-compose.abhisilks.yml logs`
→ First startup can take 2–3 minutes while it pulls models.

**"Automaton not sending alerts"**
→ Check AUTOMATON_ALERT_SECRET matches in both server .env and automaton .env.

**"Build fails after git pull"**
```bash
cd client && npm install && npm run build
cd server && npm install
```

---

## Quick Start (5 minutes to first test)

Minimum to get the server running and test the API:

```bash
# 1. Clone and enter server
cd abhisilks/server
npm install

# 2. Create .env
cp .env.example .env   # or create .env manually

# 3. Fill in minimum required vars
#    MONGODB_URI=mongodb+srv://...
#    JWT_SECRET=<run: openssl rand -hex 32>

# 4. Check what else is needed
npm run verify-env

# 5. Create indexes + admin accounts (one-time)
npm run setup

# 6. Start the server
node server.js

# 7. Test the health endpoint
curl http://localhost:5000/api/health
# Expected: {"status":"ok","timestamp":"..."}
```

---

## Render Deployment Checklist

Deploy to [Render](https://render.com) (free tier available):

1. Push your code to GitHub
2. In Render dashboard → New Web Service → Connect your repo
3. Set **Root Directory**: `abhisilks/server`
4. Set **Build Command**: `npm install`
5. Set **Start Command**: `node server.js`
6. Add all env vars from `.env.example` in Render → Environment
7. Add `ALLOWED_ORIGINS=https://abhisilks.com,https://yourapp.onrender.com`
8. Set up a Render deploy hook URL → save it as `RENDER_DEPLOY_HOOK` GitHub secret
   (used by `.github/workflows/deploy-render.yml`)
9. First deploy: trigger manually, then it's automatic on every `git push main`
10. Test: `curl https://yourapp.onrender.com/api/health`

**After deploy:**
```bash
# Run one-time setup on the production server via Render Shell
node scripts/init-admin-users.js
node scripts/create-indexes.js
```
