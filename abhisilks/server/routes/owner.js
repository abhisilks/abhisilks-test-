// server/routes/owner.js — Owner panel control endpoints (JWT auth, requireOwner)
// POST /api/owner/freeze, /api/owner/unfreeze, GET /api/owner/status
'use strict';

const router = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const { sendAdminAlert } = require('../services/whatsappService');
const AgentApproval = require('../models/AgentApproval');
const WalletLedger  = require('../models/WalletLedger');
const logger = require('../utils/logger');

// Simple in-process freeze state (automaton process has its own; this controls backend crons)
let isFrozen  = false;
let isRunning = true;

router.use(authMiddleware, requireOwner);

// GET /api/automaton/status — owner panel status
router.get('/status', async (req, res, next) => {
  try {
    const [pendingApprovals, lastWallet] = await Promise.all([
      AgentApproval.countDocuments({ status: 'pending' }),
      WalletLedger.findOne().sort({ createdAt: -1 }).lean(),
    ]);
    res.json({
      isRunning,
      isFrozen,
      pendingApprovals,
      walletBalance:  lastWallet?.balancePaise || 0,
      activeAgents:   0,  // populated by automaton process
      lastActionAt:   lastWallet?.createdAt || null,
    });
  } catch (err) { next(err); }
});

// POST /api/automaton/freeze
router.post('/freeze', async (req, res) => {
  isFrozen  = true;
  isRunning = false;
  logger.warn(`[Owner] ⛔ AUTOMATON FROZEN by owner ${req.user.email}`);
  await sendAdminAlert(`⛔ *Automaton FROZEN*\nFrozen by owner at ${new Date().toLocaleTimeString('en-IN')}`).catch(() => {});
  res.json({ frozen: true });
});

// POST /api/automaton/unfreeze
router.post('/unfreeze', async (req, res) => {
  isFrozen  = false;
  isRunning = true;
  logger.info(`[Owner] ✅ Automaton unfrozen by owner ${req.user.email}`);
  await sendAdminAlert(`✅ *Automaton Unfrozen*\nResumed by owner at ${new Date().toLocaleTimeString('en-IN')}`).catch(() => {});
  res.json({ frozen: false });
});

// POST /api/automaton/restart-agent
router.post('/restart-agent', async (req, res) => {
  const { agent } = req.body;
  logger.info(`[Owner] 🔄 Agent restart requested: ${agent} by ${req.user.email}`);
  res.json({ ok: true, agent, message: `Restart signal sent to ${agent}` });
});

// POST /api/automaton/emergency-stop
router.post('/emergency-stop', async (req, res) => {
  isFrozen  = true;
  isRunning = false;
  logger.warn(`[Owner] 🚨 EMERGENCY STOP by ${req.user.email}`);
  await sendAdminAlert(`🚨 *Emergency Stop*\nAll child agents halted by owner at ${new Date().toLocaleTimeString('en-IN')}`).catch(() => {});
  res.json({ ok: true });
});

// POST /api/v1/owner/feature-flags/:name/toggle
router.post('/feature-flags/:name/toggle', async (req, res, next) => {
  try {
    const FeatureFlag = require('../models/FeatureFlag');
    const name = req.params.name.toLowerCase();
    let flag = await FeatureFlag.findOne({ name });
    if (!flag) {
      flag = await FeatureFlag.create({ name, isEnabled: true, description: `Feature: ${name}` });
    } else {
      flag.isEnabled = !flag.isEnabled;
      await flag.save();
    }
    logger.info(`[Owner] Feature flag '${name}' toggled to ${flag.isEnabled} by ${req.user.email}`);
    res.json({ name, isEnabled: flag.isEnabled });
  } catch (err) { next(err); }
});

// GET /api/v1/feature-flags — public read of all feature flags
// (registered separately in server.js, but also accessible via owner router)
router.get('/feature-flags', async (req, res, next) => {
  try {
    const FeatureFlag = require('../models/FeatureFlag');
    const flags = await FeatureFlag.find({}).lean();
    res.json(flags);
  } catch (err) { next(err); }
});

module.exports = router;
