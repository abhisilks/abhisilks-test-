// server/services/voiceCommandService.js
// Section 13 — Voice command processing. Role-based routing, context-aware.
// Rules: M-1 (all commands logged permanently)
'use strict';

const mongoose    = require('mongoose');
const Order       = require('../models/Order');
const AgentApproval = require('../models/AgentApproval');
const AgentApprovalModel = AgentApproval;
const WalletLedger = require('../models/WalletLedger');
const FatherCapital = require('../models/FatherCapital');
const Product     = require('../models/Product');
const AutomatonAlert = require('../models/AgentApproval'); // reuses AgentApproval as alerts
const inferenceService = require('./inferenceService');
const logger      = require('../utils/logger');

// Lazy VoiceCommand model
let VoiceCommand;
function getVoiceCommandModel() {
  if (!VoiceCommand) {
    const schema = new mongoose.Schema({
      userId: mongoose.Schema.Types.ObjectId,
      role: String,
      transcript: String,
      action: String,
      response: String,
      currentPage: String,
      language: String,
      createdAt: { type: Date, default: Date.now },
    });
    VoiceCommand = mongoose.model('VoiceCommand', schema);
  }
  return VoiceCommand;
}

// ── Intent detection ──────────────────────────────────────────────────────────
async function detectIntent(transcript, role, currentPage) {
  const prompt = `You are an intent classifier for AbhiSilks admin voice commands.
Role: ${role}
Current page: ${currentPage || 'dashboard'}
Transcript: "${transcript}"

Classify into one of these actions (lowercase only):
get_approvals_count, get_wallet_balance, approve_action, reject_action,
get_today_orders, get_low_stock, get_weekly_report, get_fraud_alerts,
get_father_investment, get_automaton_status, freeze_automaton, unfreeze_automaton,
read_alerts, navigate, get_packed_today, mark_order_packed, get_pickup_time,
get_earnings, get_business_stats,
get_team_status, get_ready_to_unlock, unlock_feature, get_feature_progress,
get_team_detail, unknown

For team commands extract params:
- unlock_feature: {"featureName": "<name>"}
- get_feature_progress: {"featureName": "<name>"}
- get_team_detail: {"team": "<team name>"}

Return JSON: {"action": "<action>", "params": {}}`;

  try {
    const result = await inferenceService.generateSimple(prompt, { maxTokens: 128 });
    const match  = result.match(/\{.*\}/s);
    return match ? JSON.parse(match[0]) : { action: 'unknown', params: {} };
  } catch {
    return { action: 'unknown', params: {} };
  }
}

// ── Owner command handlers ────────────────────────────────────────────────────
async function handleOwnerCommand(action, params) {
  switch (action) {
    case 'get_approvals_count': {
      const count = await AgentApproval.countDocuments({ status: 'pending' });
      return { data: { count }, response: `You have ${count} pending approval${count !== 1 ? 's' : ''}.` };
    }
    case 'get_wallet_balance': {
      const latest = await WalletLedger.findOne().sort({ createdAt: -1 }).lean();
      const bal    = latest?.balance ?? 0;
      return { data: { balance: bal }, response: `Wallet balance is ₹${bal.toLocaleString('en-IN')}.` };
    }
    case 'get_today_orders': {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const count = await Order.countDocuments({ createdAt: { $gte: start } });
      return { data: { count }, response: `${count} order${count !== 1 ? 's' : ''} received today.` };
    }
    case 'get_low_stock': {
      const low = await Product.find({ stock: { $lte: 3 }, isAvailable: true })
        .select('title stock').limit(5).lean();
      const names = low.map(p => p.title).join(', ') || 'none';
      return { data: { products: low }, response: `Low stock items: ${names}.` };
    }
    case 'get_fraud_alerts': {
      const Return = require('../models/Return');
      const frauds = await Return.find({ fraudScore: { $gte: 0.7 } })
        .sort({ createdAt: -1 }).limit(3).lean();
      return { data: { count: frauds.length }, response: `${frauds.length} high-risk return${frauds.length !== 1 ? 's' : ''} flagged.` };
    }
    case 'get_father_investment': {
      const capital = await FatherCapital.findOne().sort({ createdAt: -1 }).lean();
      const invested = capital?.totalInvested || 0;
      const returned = capital?.totalReturned || 0;
      return {
        data: { invested, returned },
        response: `Father has invested ₹${invested.toLocaleString('en-IN')} and received back ₹${returned.toLocaleString('en-IN')}.`,
      };
    }
    case 'read_alerts': {
      const alerts = await AgentApproval.find({ status: 'pending' })
        .sort({ createdAt: -1 }).limit(3).lean();
      const texts  = alerts.map(a => a.title).join('. ') || 'No pending alerts.';
      return { data: { alerts }, response: texts };
    }
    case 'freeze_automaton':
      return { action: 'api_call', endpoint: 'POST /api/automaton/freeze', response: 'Freezing the automaton now.' };
    case 'unfreeze_automaton':
      return { action: 'api_call', endpoint: 'POST /api/automaton/unfreeze', response: 'Unfreezing the automaton.' };
    case 'navigate': {
      const navMap = {
        approvals: '/owner/approvals', finance: '/owner/finance',
        security: '/owner/security', system: '/owner/system',
        analytics: '/owner/analytics', creative: '/owner/creative',
        operations: '/owner/operations', brain: '/owner/brain',
      };
      const page = Object.keys(navMap).find(k => params?.destination?.toLowerCase().includes(k));
      const path = page ? navMap[page] : '/owner/dashboard';
      return { action: 'navigate', path, response: `Navigating to ${page || 'dashboard'}.` };
    }
    case 'get_team_status': {
      const featureUnlockService = require('./featureUnlockService');
      const teams = await featureUnlockService.getTeamStatus();
      const activeTeams = teams.filter(t => t.unlocked > 0);
      if (activeTeams.length === 0) {
        return { data: { teams }, response: 'No teams are active yet. Free tier features are ready to unlock.' };
      }
      const parts = activeTeams.map(t => {
        const activeNames = t.features.filter(f => f.isUnlocked).map(f => f.displayName).join(' and ');
        return `${t.name} team: ${activeNames} are running`;
      });
      const lockedTeams = teams.filter(t => t.unlocked === 0);
      const lockedInfo  = lockedTeams.length > 0
        ? ` ${lockedTeams.length} team${lockedTeams.length > 1 ? 's are' : ' is'} locked.`
        : '';
      return {
        data: { teams },
        response: `${activeTeams.length} of ${teams.length} teams are active. ${parts.join('. ')}.${lockedInfo}`,
      };
    }

    case 'get_ready_to_unlock': {
      const featureUnlockService = require('./featureUnlockService');
      const ready = await featureUnlockService.getReadyToUnlock();
      if (ready.length === 0) {
        return { data: { ready }, response: 'No features are ready to unlock yet. Keep growing the business.' };
      }
      const freeSuffix = ready.every(f => f.costType === 'free') ? ' All are free.' : '';
      const names = ready.map(f => f.displayName).join(', ');
      return {
        data: { ready },
        response: `${ready.length} feature${ready.length > 1 ? 's are' : ' is'} ready to unlock. ${names}.${freeSuffix} Say unlock feature name to activate.`,
      };
    }

    case 'unlock_feature': {
      const featureUnlockService = require('./featureUnlockService');
      const name = params?.featureName;
      if (!name) return { response: 'Which feature would you like to unlock? Say unlock followed by the feature name.' };

      // Try fuzzy match on featureName or displayName
      const FeatureUnlock = require('../models/FeatureUnlock');
      const all = await FeatureUnlock.find({ isUnlocked: false }).lean();
      const match = all.find(f =>
        f.featureName.includes(name.toLowerCase().replace(/\s/g, '_')) ||
        f.displayName.toLowerCase().includes(name.toLowerCase())
      );
      if (!match) return { response: `I could not find a feature called ${name}. Ask what features are ready to unlock.` };

      const result = await featureUnlockService.unlockFeature(match.featureName, 'voice_command', 'Unlocked by voice command');
      if (!result.success) {
        return { response: `Cannot unlock ${match.displayName} yet. ${result.error}` };
      }
      return {
        data: { feature: match },
        response: `Unlocked ${match.displayName}. ${match.whyItMatters}`,
      };
    }

    case 'get_feature_progress': {
      const featureUnlockService = require('./featureUnlockService');
      const metricsService = require('./metricsService');
      const name = params?.featureName;
      if (!name) return { response: 'Which feature would you like to check progress for?' };

      const FeatureUnlock = require('../models/FeatureUnlock');
      const feature = await FeatureUnlock.findOne({
        $or: [
          { featureName: name.toLowerCase().replace(/\s/g, '_') },
          { displayName: { $regex: name, $options: 'i' } },
        ],
      }).lean();
      if (!feature) return { response: `Could not find feature ${name}.` };
      if (feature.isUnlocked) return { response: `${feature.displayName} is already active.` };

      const progress = await metricsService.getUnlockProgress();
      const p = progress.find(x => x.featureName === feature.featureName);
      if (!p) return { response: `No progress data for ${feature.displayName}.` };

      const parts = [];
      if (feature.requirements.minCustomers > 0) {
        parts.push(`needs ${feature.requirements.minCustomers} customers. You have ${p.progress.customers.current}. ${Math.max(0, feature.requirements.minCustomers - p.progress.customers.current)} more to go`);
      }
      if (feature.requirements.minRevenue > 0) {
        parts.push(`needs ₹${feature.requirements.minRevenue.toLocaleString('en-IN')} revenue. You have ₹${p.progress.revenue.current.toLocaleString('en-IN')}`);
      }
      return {
        data: { progress: p },
        response: `${feature.displayName}: ${parts.join('. Also ')}. You are ${p.progress.overallPercent}% of the way there.`,
      };
    }

    case 'get_team_detail': {
      const featureUnlockService = require('./featureUnlockService');
      const metricsService = require('./metricsService');
      const teamName = params?.team?.toLowerCase();
      const teams = await featureUnlockService.getTeamStatus();
      const team = teams.find(t => t.name === teamName || t.name.startsWith(teamName || ''));
      if (!team) return { response: `Could not find team ${teamName}. Teams are marketing, customer, operations, intelligence, scale.` };

      const active = team.features.filter(f => f.isUnlocked).map(f => f.displayName);
      const locked = team.features.filter(f => !f.isUnlocked);

      const metrics = await metricsService.getMetrics() || {};
      const closestLocked = locked[0];
      let nextInfo = '';
      if (closestLocked) {
        const r = closestLocked.requirements;
        const missing = [];
        if ((metrics.totalRevenue || 0) < r.minRevenue) missing.push(`₹${(r.minRevenue - (metrics.totalRevenue || 0)).toLocaleString('en-IN')} more revenue`);
        if ((metrics.totalCustomers || 0) < r.minCustomers) missing.push(`${r.minCustomers - (metrics.totalCustomers || 0)} more customers`);
        if (missing.length > 0) nextInfo = ` Next unlock ${closestLocked.displayName} needs: ${missing.join(' and ')}.`;
      }

      const activeStr = active.length > 0 ? `${active.join(' and ')} are running.` : 'No features active yet.';
      return {
        data: { team },
        response: `${team.name} team has ${team.unlocked} of ${team.total} features active. ${activeStr}${nextInfo}`,
      };
    }

    case 'get_business_stats': {
      const metricsService = require('./metricsService');
      const featureUnlockService = require('./featureUnlockService');
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const todayCount = await Order.countDocuments({ createdAt: { $gte: start } });
      const metrics = await metricsService.getMetrics() || {};
      const teams = await featureUnlockService.getTeamStatus();
      const activeFeatures = teams.reduce((sum, t) => sum + t.unlocked, 0);
      const totalFeatures  = teams.reduce((sum, t) => sum + t.total, 0);
      return {
        data: { metrics, todayOrders: todayCount },
        response: `Today: ${todayCount} orders. Total revenue: ₹${(metrics.totalRevenue || 0).toLocaleString('en-IN')}. ${metrics.totalCustomers || 0} customers. ${activeFeatures} of ${totalFeatures} AI features active.`,
      };
    }

    default:
      return { response: 'I did not understand. You can ask about orders, approvals, wallet balance, team status, or what features are ready to unlock.' };
  }
}

// ── Parent command handlers ───────────────────────────────────────────────────
async function handleParentCommand(action, params) {
  switch (action) {
    case 'get_packed_today': {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const orders = await Order.find({ createdAt: { $gte: start }, status: 'processing' })
        .select('orderNumber items').limit(10).lean();
      return { data: { orders }, response: `${orders.length} order${orders.length !== 1 ? 's' : ''} to pack today.` };
    }
    case 'get_earnings': {
      const capital = await FatherCapital.findOne().sort({ createdAt: -1 }).lean();
      const amount  = capital?.thisMonthReturned || 0;
      return { data: { amount }, response: `You earned ₹${amount.toLocaleString('en-IN')} this month.` };
    }
    case 'get_business_stats': {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const count = await Order.countDocuments({ createdAt: { $gte: start } });
      return { data: { todayOrders: count }, response: `Business is going well. ${count} order${count !== 1 ? 's' : ''} today.` };
    }
    default:
      return { response: 'I did not understand. You can ask about orders, packing, or earnings.' };
  }
}

// ── Main entry: process() ────────────────────────────────────────────────────
async function process(transcript, role, currentPage, language = 'en') {
  const { action, params } = await detectIntent(transcript, role, currentPage);

  let result;
  if (role === 'owner') {
    result = await handleOwnerCommand(action, params);
  } else {
    result = await handleParentCommand(action, params);
  }

  const spokenText = result.response;

  // Log permanently (M-1)
  try {
    const Model = getVoiceCommandModel();
    await Model.create({ role, transcript, action, response: spokenText, currentPage, language });
  } catch { /* non-fatal */ }

  logger.info(`[Voice] ${role}: "${transcript}" → ${action}`);
  return { action, response: result.response, spokenText, data: result.data, ...(result.path ? { path: result.path } : {}), ...(result.endpoint ? { endpoint: result.endpoint } : {}) };
}

module.exports = { process };
