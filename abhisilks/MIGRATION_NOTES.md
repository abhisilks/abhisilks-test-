# AbhiSilks Backend Refactor — Migration Notes

## Overview

The monolithic `server.js` (1,013 lines) has been decomposed into a clean,
production-ready architecture. **Zero frontend changes required.**

---

## What Changed

### Architecture: Monolith → Modular

| Before | After |
|--------|-------|
| Single `server.js` with 1,013 lines | 30+ focused modules |
| Routes, logic, models all mixed | Separate layer per concern |
| Inline socket handlers | `sockets/index.js` module |
| No error handling strategy | Global error handler + typed errors |
| `console.log` everywhere | Winston structured logger |

---

## New Directory Layout

```
server/
├── config/
│   ├── db.js            ← MongoDB connection + pool config
│   ├── cors.js          ← CORS options (pattern-matched origins)
│   └── env.js           ← Env validation, IS_DEV flag, ALLOWED_ORIGINS
│
├── controllers/
│   ├── authController.js      ← register/login/google/logout/me
│   ├── userController.js      ← profile + password update
│   ├── productController.js   ← CRUD + search + pagination
│   ├── categoryController.js  ← CRUD
│   ├── orderController.js     ← CRUD + unboxing video upload
│   ├── returnController.js    ← create + admin review
│   ├── slideController.js     ← CRUD + media upload
│   ├── termsController.js     ← get + admin update
│   └── adminController.js     ← stats dashboard
│
├── models/
│   ├── User.js          ← with pre-save bcrypt hash
│   ├── Product.js       ← with text + field indexes
│   ├── Category.js
│   ├── Order.js         ← auto-generated orderNumber
│   ├── Return.js
│   ├── Slide.js
│   └── Terms.js
│
├── routes/
│   ├── auth.js          ← /api/auth/*
│   ├── users.js         ← /api/users/*
│   ├── products.js      ← /api/products/*
│   ├── categories.js    ← /api/categories/*
│   ├── orders.js        ← /api/orders/*
│   ├── returns.js       ← /api/returns/*
│   ├── slides.js        ← /api/slides/*
│   ├── terms.js         ← /api/terms/*
│   └── admin.js         ← /api/admin/*
│
├── middleware/
│   ├── auth.js          ← authMiddleware + adminMiddleware
│   ├── errorHandler.js  ← notFound + global errorHandler
│   ├── rateLimiter.js   ← apiLimiter / authLimiter / uploadLimiter
│   └── upload.js        ← multer configs for all upload types
│
├── services/
│   ├── emailService.js  ← nodemailer OTP with timeout + error codes
│   └── termsService.js  ← getOrCreateTerms + default content
│
├── utils/
│   ├── logger.js        ← Winston (file + console)
│   ├── jwt.js           ← signToken / verifyToken / userPayload / COOKIE_OPTS
│   └── otpStore.js      ← In-memory OTP store with auto-expiry
│
├── sockets/
│   └── index.js         ← initSocket / notifyAdmin / notifyUser / broadcastOrderStatus
│
├── tests/
│   ├── setup.js         ← Jest globals + timeout
│   ├── auth.test.js     ← auth endpoint tests
│   ├── products.test.js ← product endpoint tests
│   └── orders.test.js   ← order endpoint tests
│
├── logs/                ← auto-created; gitignored
├── uploads/             ← unchanged paths (static serving preserved)
│   ├── videos/unboxing/
│   ├── videos/returns/
│   └── slides/
│
├── server.js            ← lean entry point (~80 lines)
├── seed.js              ← updated to use modular models
├── package.json         ← updated deps
├── .env                 ← existing values preserved
└── .env.example         ← safe template to commit
```

---

## API Endpoints — Identical to Before

All URLs, request formats, and response formats are **100% identical**.
No frontend code requires any change.

| Method | Path | Auth |
|--------|------|------|
| POST | /api/auth/register/request-otp | Public |
| POST | /api/auth/register/verify-otp | Public |
| POST | /api/auth/login | Public |
| POST | /api/auth/google | Public |
| POST | /api/auth/logout | Public |
| GET  | /api/auth/me | User |
| POST | /api/auth/accept-terms | User |
| PUT  | /api/users/profile | User |
| PUT  | /api/users/password | User |
| GET  | /api/products | Public |
| GET  | /api/products/:id | Public |
| POST | /api/products | Admin |
| PUT  | /api/products/:id | Admin |
| DELETE | /api/products/:id | Admin |
| GET  | /api/categories | Public |
| POST | /api/categories | Admin |
| PUT  | /api/categories/:id | Admin |
| DELETE | /api/categories/:id | Admin |
| GET  | /api/orders | Admin |
| GET  | /api/orders/my-orders | User |
| GET  | /api/orders/:id | User/Admin |
| POST | /api/orders | User |
| PUT  | /api/orders/:id | Admin |
| DELETE | /api/orders/:id | Admin |
| POST | /api/orders/:id/unboxing-video | User |
| GET  | /api/returns | Admin |
| GET  | /api/returns/my-returns | User |
| POST | /api/returns | User |
| PUT  | /api/returns/:id | Admin |
| GET  | /api/slides | Public |
| GET  | /api/slides/all | Admin |
| POST | /api/slides | Admin |
| PUT  | /api/slides/:id | Admin |
| DELETE | /api/slides/:id | Admin |
| GET  | /api/terms | Public |
| PUT  | /api/terms | Admin |
| GET  | /api/admin/stats | Admin |
| GET  | /api/health | Public |

---

## Deployment Steps

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your real values
```

### 3. Run in Development

```bash
npm run dev
```

### 4. Run Tests

```bash
npm test
```

### 5. Docker (Production)

```bash
# From project root
docker build -t abhisilks-server .
docker run -p 5000:5000 --env-file server/.env abhisilks-server
```

### 6. Vercel / Railway / Render

No changes needed — `server.js` is still the entry point.
Set all environment variables from `.env.example` in your platform's dashboard.

---

## New Environment Variables

Two new **optional** variables (have defaults if not set):

```
RATE_LIMIT_WINDOW_MS=900000   # 15 minutes (default)
RATE_LIMIT_MAX=100            # requests per window (default)
AUTH_RATE_LIMIT_MAX=10        # auth requests per window (default)
```

All existing variables (`MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`,
`EMAIL_USER`, `EMAIL_PASS`, `ALLOWED_ORIGINS`, `PORT`, `NODE_ENV`) are
unchanged.

---

## Security Additions

| Feature | Library | Notes |
|---------|---------|-------|
| Security headers | `helmet` | CORP set to cross-origin for uploads |
| NoSQL injection prevention | `express-mongo-sanitize` | All routes |
| Rate limiting — general | `express-rate-limit` | 100 req / 15 min per IP |
| Rate limiting — auth | `express-rate-limit` | 10 req / 15 min per IP |
| Rate limiting — uploads | `express-rate-limit` | 20 req / 15 min per IP |
| File type validation | `multer fileFilter` | MIME type checked on all uploads |
| Input validation | Manual + Mongoose | Required fields checked in controllers |
| CORS | Pattern-matched | Vercel preview URLs auto-allowed |

---

## Performance Additions

### Database Indexes Added

**User:** `email`, `googleId`, `role`
**Product:** `category`, `isFeatured`, `price`, `rating`, `createdAt`, full-text (`title`, `description`, `category`, `color`)
**Order:** `user`, `status`, `createdAt`, `orderNumber`
**Return:** `user`, `returnStatus`, `createdAt`
**Slide:** `active + order` (compound)
**Category:** `name`, `slug`

### Query Optimizations

- All list queries use `.lean()` (plain JS objects, faster than Mongoose documents)
- `Promise.all()` used for parallel DB queries in admin stats
- Products use cursor-based pagination (`skip` + `limit`)
- MongoDB connection pool size set to 10

---

## Reliability Additions

- **Global error handler** catches all unhandled errors, returns consistent JSON
- **404 handler** for unknown routes
- **Winston logger** writes structured JSON logs to `logs/error.log` and `logs/combined.log`
- **Morgan HTTP logger** logs all requests
- **Environment validation** on startup — server refuses to start if required vars missing
- **Socket.IO** properly namespaced with room-based targeting (admins, per-user)
- **OTP store** auto-purges expired entries every 15 minutes (memory leak prevention)
- **Email service** has 8-second timeout guard — server never hangs on SMTP

---

## Testing

```bash
npm test              # run all tests
npm run test:coverage # run with coverage report
```

Tests cover:
- Health check endpoint
- Auth: missing fields, invalid email, short password, wrong credentials
- Products: list, filter, search, pagination, 404, auth guard
- Orders: auth guards on all protected routes

---

## What Was NOT Changed

- ✅ All frontend files — untouched
- ✅ All API URLs — identical
- ✅ All request/response formats — identical
- ✅ Cookie name (`abhisilks_token`) — identical
- ✅ Upload paths (`/uploads/videos/unboxing/`, `/uploads/slides/`) — identical
- ✅ MongoDB collection names — identical (Mongoose pluralises model names the same way)
- ✅ JWT structure — identical
- ✅ Socket.IO events — identical
- ✅ `.env` variable names — identical
