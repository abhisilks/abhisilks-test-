// server/server.js
'use strict';

// Override DNS to bypass broken local resolver (127.0.0.1 ghost entry on Windows)
require('dns').setServers(['8.8.8.8', '8.8.4.4']);

const dotenv = require('dotenv');
dotenv.config();

// ── Logger must come first (used by config modules) ───────────────────────────
const logger = require('./utils/logger');

// ── Env validation ────────────────────────────────────────────────────────────
const { validateEnv, IS_DEV, EMAIL_CONFIGURED, ALLOWED_ORIGINS } = require('./config/env');
validateEnv();

const express       = require('express');
const http          = require('http');
const path          = require('path');
const cors          = require('cors');
const cookieParser  = require('cookie-parser');
const helmet        = require('helmet');
const morgan        = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
let compression;
try { compression = require('compression'); } catch { compression = null; }
let hpp;
try { hpp = require('hpp'); } catch { hpp = null; }

// ── App & Socket.IO ───────────────────────────────────────────────────────────
const app    = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const { Server }   = require('socket.io');
const CORS_OPTIONS = require('./config/cors');
const io           = new Server(server, { cors: CORS_OPTIONS });

// Initialise socket rooms + broadcast helpers
const { initSocket } = require('./sockets');
initSocket(io);

// ── Database ──────────────────────────────────────────────────────────────────
const connectDB = require('./config/db');
connectDB();

// ── Auto-seed feature unlocks after DB connects ───────────────────────────────
setTimeout(async () => {
  try {
    const FeatureUnlock = require('./models/FeatureUnlock');
    const count = await FeatureUnlock.countDocuments();
    if (count === 0) {
      logger.info('Seeding feature unlocks...');
      await require('./scripts/seed-features')();
      logger.info('Feature unlocks seeded');
    }
    await require('./services/featureUnlockService').checkAutoUnlocks();
  } catch (err) {
    logger.warn('Feature seed error:', err.message);
  }
}, 3000);

// ── Compression ──────────────────────────────────────────────────────────────
if (compression) {
  app.use(compression({
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      return compression.filter(req, res);
    },
    level: 6,
  }));
}

// ── ETag support ──────────────────────────────────────────────────────────────
app.set('etag', 'strong');

// ── Response time logging for slow requests ───────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (duration > 1000) {
      logger.warn(`Slow request: ${req.method} ${req.path} — ${duration}ms`);
    }
  });
  next();
});

// ── Security Middleware ───────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors(CORS_OPTIONS));
app.options('*', cors(CORS_OPTIONS));
app.use(mongoSanitize());
if (hpp) app.use(hpp());

// Additional security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ── Razorpay + Meta webhooks need raw body — BEFORE express.json() ───────────
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
app.use('/api/webhook/whatsapp',  express.raw({ type: 'application/json' }));
app.use('/api/webhook/instagram', express.raw({ type: 'application/json' }));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ── HTTP Request Logging ──────────────────────────────────────────────────────
if (!IS_DEV) {
  app.use(morgan('combined', {
    stream: { write: (msg) => logger.info(msg.trim()) },
  }));
} else {
  app.use(morgan('dev'));
}

// ── Static Uploads ────────────────────────────────────────────────────────────
const {} = require('./middleware/upload');

// ── General Rate Limiter ──────────────────────────────────────────────────────
const { apiLimiter } = require('./middleware/rateLimiter');
app.use('/api', apiLimiter);

// ── Routes — Original ─────────────────────────────────────────────────────────
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/users',      require('./routes/users'));
app.use('/api/products',   require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/orders',     require('./routes/orders'));
app.use('/api/returns',    require('./routes/returns'));
app.use('/api/slides',     require('./routes/slides'));
app.use('/api/terms',      require('./routes/terms'));
app.use('/api/admin',      require('./routes/admin'));

// ── Routes — New ─────────────────────────────────────────────────────────────
app.use('/api/payments',   require('./routes/payments'));
app.use('/api/weavers',    require('./routes/weavers'));
app.use('/api/delivery',   require('./routes/delivery'));
app.use('/api/automation', require('./routes/automation'));

// ── Routes — AI Automation System ────────────────────────────────────────────
app.use('/api/automaton',  require('./routes/automaton'));   // automaton wallet/escrow/cron
app.use('/api/webhook',    require('./routes/webhook'));     // Meta WhatsApp + Instagram
app.use('/api/agent',      require('./routes/agent'));       // customer AI chat + voice
app.use('/api/approvals',  require('./routes/approvals'));   // owner HITL dashboard
app.use('/api/talent',     require('./routes/talent'));      // virtual ambassador
app.use('/api/tryon',      require('./routes/tryon'));       // virtual try-on
app.use('/api/knowledge',  require('./routes/knowledge'));   // knowledge base
app.use('/api/campaigns',  require('./routes/campaigns'));   // media campaign management (GROUP 2)
app.use('/api/family',     require('./routes/family'));      // parent panel + owner finance
app.use('/api/analytics',  require('./routes/analytics'));   // self-hosted analytics (A8)
app.use('/api/errors',     require('./routes/errors'));      // client error reporting (E7)
app.use('/api/app',        require('./routes/app'));         // app version + update check (A7)
app.use('/.well-known',    require('./routes/links'));       // Android App Links (A6)
app.use('/api/notifications', require('./routes/notifications')); // push device tokens (C)
app.use('/api/automaton/status',   require('./routes/owner'));    // owner freeze/unfreeze/status (JWT)
app.use('/api/automaton/freeze',   require('./routes/owner'));
app.use('/api/automaton/unfreeze', require('./routes/owner'));

// ── Routes — v1 aliases + new endpoints ──────────────────────────────────────
app.use('/api/v1/voice',        require('./routes/voice'));      // voice commands + TTS
app.use('/api/v1/webhooks',     require('./routes/webhooks'));   // outbound webhooks
app.use('/api/v1/api-keys',     require('./routes/apikeys'));    // API key management
app.use('/api/v1/apikeys',      require('./routes/apikeys'));    // alias
app.use('/api/v1/campaigns',    require('./routes/campaigns')); // v1 alias
app.use('/api/v1/family',       require('./routes/family'));     // v1 alias
app.use('/api/v1/orders',       require('./routes/orders'));     // v1 alias
app.use('/api/v1/products',     require('./routes/products'));   // v1 alias
app.use('/api/v1/analytics',    require('./routes/analytics')); // v1 alias
app.use('/api/v1/approvals',    require('./routes/approvals')); // v1 alias
app.use('/api/v1/search',       require('./routes/search'));     // smart search + image search
app.use('/api/v1/wishlist',     require('./routes/wishlist'));   // customer wishlist
app.use('/api/v1/addresses',    require('./routes/addresses')); // address book
app.use('/api/v1/finance',      require('./routes/finance'));    // finance CSV export
app.use('/api/v1',              require('./routes/invoices'));   // order invoice download
app.use('/api/v1/owner',        require('./routes/owner'));      // owner feature-flag toggles
app.use('/api/v1/reviews',      require('./routes/reviews'));    // customer product reviews
app.use('/api/v1/otp',          require('./routes/otp'));         // phone OTP verification
app.use('/api/v1/coupons',      require('./routes/coupons'));     // coupon validate/apply/list
app.use('/api/v1/weavers',      require('./routes/weavers'));    // v1 alias

// ── Routes — Session 7 additions ─────────────────────────────────────────────
app.use('/api/v1/audit-log',       require('./routes/auditLog'));      // immutable audit trail
app.use('/api/v1',                 require('./routes/productStats'));   // /products/:id/view-count

// ── Routes — Session 6 additions ─────────────────────────────────────────────
app.use('/api/v1/size-estimator',  require('./routes/sizeEstimator'));  // size estimator
app.use('/api/v1/intelligence',    require('./routes/intelligence'));    // competitor intel
app.use('/api/v1/outfit',          require('./routes/outfit'));          // outfit suggestions (prefix)
app.use('/api/v1',                 require('./routes/outfit'));          // /products/:id/outfit-suggestions
app.use('/api/v1/weaver-stories',  require('./routes/weaverStories'));  // weaver story jobs (prefix)
app.use('/api/v1/weavers',         require('./routes/weaverStories'));  // /weavers/:id/generate-story
app.use('/api/v1/owner-analytics', require('./routes/ownerAnalytics')); // owner dashboard data
app.use('/api/v1/admin',           require('./routes/adminActions'));    // admin panel actions

app.use('/api/v1/feature-flags', async (req, res, next) => {   // public feature flag read
  try {
    const FeatureFlag = require('./models/FeatureFlag');
    const flags = await FeatureFlag.find({}).lean();
    res.json(flags);
  } catch (err) { next(err); }
});

// ── Routes — Business Metrics + Feature Unlocks + Colab ──────────────────────
app.use('/api/v1/metrics',   require('./routes/metrics'));
app.use('/api/v1/features',  require('./routes/featureUnlocks'));
app.use('/api/v1/colab',     require('./routes/colab'));

// ── Health Check ──────────────────────────────────────────────────────────────
app.use('/api/health', require('./routes/health'));

// ── 404 + Global Error Handler ────────────────────────────────────────────────
const { notFound, errorHandler } = require('./middleware/errorHandler');
app.use(notFound);
app.use(errorHandler);

// ── Cron Jobs (GROUP 2 — n8n triggers) ───────────────────────────────────────
function startCronJobs() {
  const n8n = require('./services/n8nService');

  // Every 1 hour — delay monitor
  setInterval(() => {
    n8n.triggerDelayMonitor().catch(err => logger.error(`[Cron] delayMonitor: ${err.message}`));
  }, 60 * 60 * 1000);

  // Every 6 hours — inventory check
  setInterval(() => {
    n8n.triggerInventoryCheck().catch(err => logger.error(`[Cron] inventoryCheck: ${err.message}`));
  }, 6 * 60 * 60 * 1000);

  // Sunday 8:00 AM weekly report (checked every hour)
  setInterval(() => {
    const now = new Date();
    if (now.getDay() === 0 && now.getHours() === 8 && now.getMinutes() < 60) {
      n8n.triggerWeeklyReport().catch(err => logger.error(`[Cron] weeklyReport: ${err.message}`));
    }
  }, 60 * 60 * 1000);

  // Monday 6:00 AM — competitor price intelligence (checked every hour)
  setInterval(() => {
    const now = new Date();
    if (now.getDay() === 1 && now.getHours() === 6 && now.getMinutes() < 60) {
      const priceIntel = require('./services/priceIntelService');
      priceIntel.runWeeklyIntelligence().catch(err => logger.error(`[Cron] priceIntel: ${err.message}`));
    }
  }, 60 * 60 * 1000);

  // GROUP 4: Every 30 min — check for delayed orders needing voice/WhatsApp notification
  setInterval(async () => {
    try {
      const Order = require('./models/Order');
      const { sendDelayNotification } = require('./services/callFallbackService');
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const delayedOrders = await Order.find({
        status:             { $in: ['confirmed', 'processing', 'shipped'] },
        createdAt:          { $lte: oneDayAgo },
        $or: [
          { notes: { $not: /customer_notified/ } },
          { notes: { $exists: false } },
        ],
      }).limit(10).lean();

      for (const order of delayedOrders) {
        await sendDelayNotification(order, order.customerInfo || {}, 1)
          .catch(err => logger.error(`[Cron] Delay notification error: ${err.message}`));
      }
    } catch (err) {
      logger.error(`[Cron] delayedOrderCheck error: ${err.message}`);
    }
  }, 30 * 60 * 1000);

  // Daily: refresh recommendation cache
  setInterval(() => {
    require('./services/recommendationService').refreshAll();
  }, 24 * 60 * 60 * 1000);

  // 1st of every month at midnight — reset monthly business metrics
  setInterval(async () => {
    const now = new Date();
    if (now.getDate() === 1 && now.getHours() === 0 && now.getMinutes() < 60) {
      try {
        await require('./services/metricsService').resetMonthlyStats();
      } catch (err) { logger.error(`[Cron] monthlyMetricsReset error: ${err.message}`); }
    }
  }, 60 * 60 * 1000);

  // Every 3 months on 1st day: alert owner to approve fine-tuning
  setInterval(async () => {
    const now = new Date();
    if (now.getDate() === 1 && (now.getMonth() % 3 === 0) && now.getHours() === 9) {
      try {
        const AgentApproval = require('./models/AgentApproval');
        await AgentApproval.create({
          type: 'custom', status: 'pending',
          title: 'Fine-tuning: Training data ready',
          description: 'Three months of conversation data collected. Approve to start NeMo fine-tuning.',
          payload: { action: 'fine_tune', month: now.toISOString() },
          nextAlertAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
          cancelAt: new Date(Date.now() + 9 * 60 * 60 * 1000),
        });
        logger.info('[Cron] Fine-tune approval alert created');
      } catch (err) { logger.error(`[Cron] fine-tune alert error: ${err.message}`); }
    }
  }, 60 * 60 * 1000);

  // Escrow release — every hour, check for delivered orders past 7-day hold
  setInterval(async () => {
    try {
      const EscrowTransaction = require('./models/EscrowTransaction');
      const ready = await EscrowTransaction.find({
        status:      'pending',
        releaseAt:   { $lte: new Date() },
        deliveredAt: { $exists: true },
      });
      if (ready.length > 0) {
        logger.info(`[Escrow] Processing ${ready.length} release(s)`);
        for (const escrow of ready) {
          await processEscrowRelease(escrow);
        }
      }
    } catch (err) {
      logger.error('[Escrow] Cron error:', err.message);
    }
  }, 60 * 60 * 1000);

  logger.info('⏰ Cron jobs started: delay monitor (1h), inventory check (6h), weekly report (Sun 8AM), delay calls (30m), fine-tune check (quarterly), escrow release (1h)');
}

async function processEscrowRelease(escrow) {
  try {
    const FatherCapital    = require('./models/FatherCapital');
    const WalletLedger     = require('./models/WalletLedger');
    const AutomatonAlert   = require('./models/AutomatonAlert');
    const EscrowTransaction = require('./models/EscrowTransaction');

    const fatherAmount = escrow.fatherInvestmentINR || 0;
    const netProfit    = (escrow.salePriceINR || 0) - fatherAmount;
    const walletShare  = Math.floor(netProfit * 0.70);
    const ownerShare   = Math.floor(netProfit * 0.30);

    // Return father's investment
    if (fatherAmount > 0) {
      const capital = await FatherCapital.findOneAndUpdate(
        {},
        { $inc: { totalReturnedINR: fatherAmount } },
        { new: true, upsert: true }
      );
      if (capital) {
        const remaining = Math.max(0, (capital.totalInvestedINR || 0) - (capital.totalReturnedINR || 0));
        await FatherCapital.findByIdAndUpdate(capital._id, { remainingDebtINR: remaining });

        if (remaining === 0) {
          await AutomatonAlert.create({
            automatonName: 'AbhiSilks Automaton',
            severity:      'normal',
            title:         "Father's investment fully returned ✅",
            message:       "All capital invested by father has been returned. AbhiSilks is now debt-free.",
            channel:       'family',
            meta:          { kind: 'debt_cleared' },
            read:          false,
          });
        }
      }
    }

    // Credit wallet (70% of net profit)
    if (walletShare > 0) {
      await WalletLedger.findOneAndUpdate(
        {},
        {
          $inc:  { balancePaise: walletShare * 100 },
          $push: {
            transactions: {
              type:        'credit',
              amountPaise: walletShare * 100,
              description: `Escrow release: Order #${escrow.orderNumber || escrow.orderId}`,
              createdAt:   new Date(),
            },
          },
        },
        { upsert: true }
      );
    }

    // Alert owner with their 30% only (never expose fatherInvestmentINR)
    await AutomatonAlert.create({
      automatonName: 'AbhiSilks Automaton',
      severity:      'normal',
      title:         'Owner payout ready',
      message:       `Order #${escrow.orderNumber || escrow.orderId} released. Your 30%: ₹${ownerShare}`,
      channel:       'owner',
      meta:          { kind: 'owner_payout', orderId: escrow.orderId, amountINR: ownerShare },
      read:          false,
    });

    // Mark escrow released
    await EscrowTransaction.findByIdAndUpdate(escrow._id, { status: 'released', releasedAt: new Date() });
    logger.info(`[Escrow] Released: ${escrow._id}, owner share: ₹${ownerShare}`);
  } catch (err) {
    logger.error(`[Escrow] processEscrowRelease error for ${escrow._id}:`, err.message);
  }
}

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  logger.info(`\n🚀 AbhiSilks Server running on port ${PORT}`);
  logger.info(`📧 Email: ${EMAIL_CONFIGURED ? '✅ Configured' : '⚠️  Not configured (dev OTP mode)'}`);
  logger.info(`🌍 Environment: ${IS_DEV ? 'development' : 'production'}`);
  logger.info(`🔗 Allowed Origins: ${ALLOWED_ORIGINS.join(', ')}\n`);
  startCronJobs();
  // GROUP 3: Sync policies to onyx on startup (best-effort)
  require('./services/onyxService').syncPolicies()
    .then(ok => ok && logger.info('📚 Onyx policies synced'))
    .catch(() => {});
});

module.exports = app;
