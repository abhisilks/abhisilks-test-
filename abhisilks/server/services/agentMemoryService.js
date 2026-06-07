// server/services/agentMemoryService.js
// Customer conversation memory with dual storage:
//   Primary:   MongoDB AgentMemory (always available, Rules M-1/M-3)
//   Secondary: agentmemory MCP server (port 3111) — enriched context, graph search, 53 tools
//
// INTEGRATION PATTERN (confirmed from agentmemory repo reading):
//   agentmemory is an MCP server running at http://localhost:3111
//   REST API: POST /memory/save, POST /memory/search, GET /memory/context/:phone
//   Start: npx @agentmemory/agentmemory  (after cp abhisilks-agentmemory.env ~/.agentmemory/.env)
//
// Rules: M-3 (memory permanent), S-4 (no PII in logs)
const AgentMemory = require('../models/AgentMemory');
const logger = require('../utils/logger');

const CONTEXT_WINDOW    = 20;
const MCP_URL           = process.env.AGENTMEMORY_MCP_URL  || 'http://localhost:3111';
const MCP_SECRET        = process.env.AGENTMEMORY_SECRET   || '';
const MCP_TIMEOUT_MS    = 3000;

// ── MCP health check ──────────────────────────────────────────────────────────
async function isMcpAvailable() {
  try {
    const res = await fetch(`${MCP_URL}/health`, {
      headers: MCP_SECRET ? { 'Authorization': `Bearer ${MCP_SECRET}` } : {},
      signal:  AbortSignal.timeout(MCP_TIMEOUT_MS),
    });
    return res.ok;
  } catch { return false; }
}

function mcpHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (MCP_SECRET) h['Authorization'] = `Bearer ${MCP_SECRET}`;
  return h;
}

// ── Save turn to MongoDB (primary, always) + MCP (secondary, best-effort) ────
async function saveTurn({
  customerId, customerPhone, channel, role,
  message, language = 'en', intent = '', sentiment = '',
  entities = {}, relatedOrderId, relatedProductId, externalMessageId = '',
}) {
  try {
    const entry = await AgentMemory.create({
      customerId, customerPhone, channel, role, message,
      language, intent, sentiment, entities,
      relatedOrderId, relatedProductId, externalMessageId,
    });

    // Async MCP save — non-blocking, best-effort
    saveTurnToMcp(entry).catch(() => {});
    return entry;
  } catch (err) {
    logger.error(`[AgentMemory] saveTurn failed: ${err.message}`);
    throw err;
  }
}

async function saveTurnToMcp(entry) {
  try {
    await fetch(`${MCP_URL}/memory/save`, {
      method:  'POST',
      headers: mcpHeaders(),
      body:    JSON.stringify({
        session_id:  entry.customerPhone || entry.customerId?.toString(),
        role:        entry.role,
        content:     entry.message,
        language:    entry.language,
        intent:      entry.intent,
        sentiment:   entry.sentiment,
        metadata: {
          channel:   entry.channel,
          flagged:   entry.flagged,
          mongoId:   entry._id.toString(),
        },
      }),
      signal: AbortSignal.timeout(MCP_TIMEOUT_MS),
    });
  } catch { /* silent — MCP is optional */ }
}

// ── Load context: MCP smart search first, MongoDB fallback ───────────────────
async function loadContext({ customerId, customerPhone, limit = CONTEXT_WINDOW }) {
  const query = {};
  if (customerId)    query.customerId    = customerId;
  else if (customerPhone) query.customerPhone = customerPhone;
  else return [];

  // Try MCP smart-search for semantically relevant context
  const mcpUp = await isMcpAvailable();
  if (mcpUp && customerPhone) {
    try {
      const res  = await fetch(`${MCP_URL}/memory/context/${encodeURIComponent(customerPhone)}?limit=${limit}`, {
        headers: mcpHeaders(),
        signal:  AbortSignal.timeout(MCP_TIMEOUT_MS),
      });
      if (res.ok) {
        const data = await res.json();
        const turns = data.turns || data.messages || data.context || [];
        if (turns.length > 0) {
          logger.debug(`[AgentMemory] Loaded ${turns.length} turns from MCP`);
          return turns.map(t => ({
            role:     t.role,
            message:  t.content || t.message,
            language: t.language || 'en',
            channel:  t.metadata?.channel || 'whatsapp',
            createdAt: t.timestamp || t.created_at,
          }));
        }
      }
    } catch { /* fall through to MongoDB */ }
  }

  // MongoDB fallback (always available)
  const turns = await AgentMemory.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return turns.reverse();
}

// ── Semantic search via MCP (for knowledge retrieval) ────────────────────────
async function searchMemory({ query, customerPhone, limit = 5 }) {
  const mcpUp = await isMcpAvailable();
  if (!mcpUp) return [];

  try {
    const res = await fetch(`${MCP_URL}/memory/search`, {
      method:  'POST',
      headers: mcpHeaders(),
      body:    JSON.stringify({ query, session_id: customerPhone, limit }),
      signal:  AbortSignal.timeout(MCP_TIMEOUT_MS),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || data.memories || [];
  } catch { return []; }
}

// ── Customer summary ──────────────────────────────────────────────────────────
async function getCustomerSummary({ customerId, customerPhone }) {
  const query = {};
  if (customerId)     query.customerId    = customerId;
  else if (customerPhone) query.customerPhone = customerPhone;

  const [totalTurns, lastTurn, flaggedCount] = await Promise.all([
    AgentMemory.countDocuments(query),
    AgentMemory.findOne(query).sort({ createdAt: -1 }).lean(),
    AgentMemory.countDocuments({ ...query, flagged: true }),
  ]);

  return {
    totalTurns,
    lastContactAt:   lastTurn?.createdAt || null,
    lastChannel:     lastTurn?.channel   || null,
    flaggedCount,
    isKnownCustomer: totalTurns > 0,
  };
}

async function flagTurn({ memoryId, flagReason }) {
  await AgentMemory.findByIdAndUpdate(memoryId, { flagged: true, flagReason });
}

async function markHumanHandled({ customerId, customerPhone }) {
  const query = {};
  if (customerId)     query.customerId    = customerId;
  else if (customerPhone) query.customerPhone = customerPhone;
  await AgentMemory.updateMany({ ...query, humanHandled: false }, { humanHandled: true });
}

module.exports = { saveTurn, loadContext, searchMemory, getCustomerSummary, flagTurn, markHumanHandled, isMcpAvailable };
