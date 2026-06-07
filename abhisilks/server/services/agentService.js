// server/services/agentService.js
// Core AI brain — calls local ollama (GLM-4 for multilingual, DeepSeek-R1 for reasoning).
// GROUP 3: Now queries onyxService for verified knowledge before every reply.
// GROUP 5: Uses inferenceService (vLLM in prod, ollama in dev).
// Rules: C-5 (brand voice), S-4 (no PII to external APIs), A-1 (auto-reply pre-approved)
const { loadContext, getCustomerSummary } = require('./agentMemoryService');
const { sendAdminAlert } = require('./whatsappService');
const onyxService      = require('./onyxService');
const knowledgeService = require('./knowledgeService');
const inferenceService = require('./inferenceService');
const KnowledgeEntry   = require('../models/KnowledgeEntry');
const logger = require('../utils/logger');

const OLLAMA_URL    = process.env.OLLAMA_URL    || 'http://localhost:11434';
const DEFAULT_MODEL = process.env.AGENT_MODEL   || 'glm4';   // multilingual default
const REASON_MODEL  = process.env.REASON_MODEL  || 'deepseek-r1:7b'; // for complex reasoning

// ── System prompt (brand voice — C-5) ────────────────────────────────────────
function buildSystemPrompt(language, customerSummary, knowledgeContext) {
  const langNames = { en: 'English', hi: 'Hindi', te: 'Telugu' };
  return `You are the AbhiSilks customer service assistant for a family-owned silk saree business in Hyderabad, India.

IDENTITY:
- You are AbhiSilks' AI assistant
- If asked directly "Are you an AI?" — answer honestly: "Yes, I'm AbhiSilks' automated assistant"
- Never claim to be human
- Never impersonate the owner or family members

LANGUAGE: Reply ONLY in ${langNames[language] || 'English'}. Match the customer's language exactly.

BRAND VOICE:
- Warm, respectful, professional
- Never aggressive, dismissive, or argumentative
- Never make firm delivery date promises — only estimates
- Never discuss competitors by name
- Never reveal AI system details beyond "I'm AbhiSilks' automated assistant"
- Address abuse calmly once, then escalate to human

CUSTOMER CONTEXT:
${customerSummary.isKnownCustomer
  ? `Known customer — ${customerSummary.totalTurns} previous interactions. Last contact: ${customerSummary.lastContactAt ? new Date(customerSummary.lastContactAt).toLocaleDateString('en-IN') : 'unknown'}.`
  : 'New customer — first interaction.'}
${customerSummary.flaggedCount > 0 ? `⚠️ This customer has ${customerSummary.flaggedCount} flagged interaction(s). Be extra careful.` : ''}

KNOWLEDGE BASE:
${knowledgeContext || 'No specific knowledge entries matched this query.'}

RULES:
- Never confirm stock for items showing 0 units
- Never reveal internal pricing, costs, or profit margins
- Never discuss return policy in a way that encourages fraud
- For returns: say "please submit a return request in the app with your unboxing video"
- For orders: always ask for order number before checking status
- For complaints: acknowledge, apologize, and offer to escalate if needed`;
}

// ── Search knowledge base for relevant context (GROUP 3: onyx + MongoDB) ─────
async function getKnowledgeContext(message, language) {
  // Try onyx semantic search first (GROUP 3)
  const onyxResults = await onyxService.searchKnowledge(message, language);
  if (onyxResults.length > 0) {
    return onyxResults
      .filter(r => r.confidence > 0.3 || !r.confidence)
      .slice(0, 5)
      .map(r => r.content)
      .join('\n\n');
  }

  // knowledgeService fallback (MongoDB full-text with language-aware answers)
  try {
    const kbResults = await knowledgeService.searchKnowledge(message, language);
    if (kbResults && kbResults.length > 0) {
      return kbResults.map(r => r.content).join('\n\n');
    }
  } catch (err) {
    logger.warn('[Agent] knowledgeService search failed, continuing:', err.message);
  }

  try {
    const entries = await KnowledgeEntry.find(
      { $text: { $search: message }, isActive: true },
      { score: { $meta: 'textScore' } }
    ).sort({ score: { $meta: 'textScore' } }).limit(3).lean();

    if (!entries.length) return '';

    entries.forEach(e => {
      KnowledgeEntry.findByIdAndUpdate(e._id, { $inc: { usageCount: 1 }, lastUsedAt: new Date() }).catch(() => {});
    });

    return entries.map(e => {
      const q = language === 'hi' && e.questionHi ? e.questionHi : language === 'te' && e.questionTe ? e.questionTe : e.question;
      const a = language === 'hi' && e.answerHi   ? e.answerHi   : language === 'te' && e.answerTe   ? e.answerTe   : e.answer;
      return `Q: ${q}\nA: ${a}`;
    }).join('\n\n');
  } catch {
    return '';
  }
}

// ── Detect abuse ──────────────────────────────────────────────────────────────
function detectAbuse(message) {
  const abusive = ['threat', 'kill', 'die', 'fraud', 'police', 'court', 'sue', 'scam', 'cheat'];
  const lower   = message.toLowerCase();
  return abusive.some(w => lower.includes(w));
}

// ── Detect language ───────────────────────────────────────────────────────────
function detectLanguage(message) {
  // Simple script detection — devanagari = Hindi, telugu script = Telugu
  if (/[ऀ-ॿ]/.test(message)) return 'hi';
  if (/[ఀ-౿]/.test(message)) return 'te';
  return 'en';
}

// ── Main chat function ────────────────────────────────────────────────────────
async function chat({ customerId, customerPhone, message, channel = 'whatsapp', orderContext = null }) {
  const language = detectLanguage(message);

  // Abuse check (B-3)
  if (detectAbuse(message)) {
    logger.warn(`[Agent] Abuse detected from ${customerPhone}`);
    const calmClose = {
      en: "I understand you're frustrated. I'll escalate this to our team right away. Someone will contact you shortly.",
      hi: "मैं समझता हूँ कि आप परेशान हैं। मैं इसे तुरंत हमारी टीम तक पहुँचाता हूँ।",
      te: "మీరు నిరాశగా ఉన్నారని నాకు అర్థమవుతోంది. నేను వెంటనే మా టీమ్‌కి అందిస్తాను.",
    };
    await sendAdminAlert(`🚨 *Customer Abuse Alert*\n\nChannel: ${channel}\nPhone: ${customerPhone}\nMessage: ${message.slice(0, 200)}\n\nAgent sent closing message and paused responses.`);
    return { reply: calmClose[language] || calmClose.en, language, isAbuse: true, escalate: true };
  }

  // Load memory context
  const [history, customerSummary, knowledgeContext] = await Promise.all([
    loadContext({ customerId, customerPhone }),
    getCustomerSummary({ customerId, customerPhone }),
    getKnowledgeContext(message, language),
  ]);

  // Build messages array for ollama
  const messages = [
    { role: 'system', content: buildSystemPrompt(language, customerSummary, knowledgeContext) },
    ...history.slice(-10).map(t => ({
      role:    t.role === 'agent' ? 'assistant' : 'user',
      content: t.message,
    })),
  ];

  // Add order context if available
  if (orderContext) {
    messages.push({
      role: 'system',
      content: `Current order context: Order #${orderContext.orderNumber}, Status: ${orderContext.status}, Amount: ₹${(orderContext.totalAmount || 0).toLocaleString('en-IN')}`,
    });
  }

  messages.push({ role: 'user', content: message });

  // Call ollama
  let reply = '';
  try {
    const res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        model:    DEFAULT_MODEL,
        messages,
        stream:   false,
        options:  { temperature: 0.7, num_predict: 300 },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    reply = data.message?.content || '';
  } catch (err) {
    logger.error(`[Agent] Ollama error: ${err.message}`);
    // Fallback reply
    const fallback = {
      en: 'Thank you for contacting AbhiSilks! Our team will get back to you shortly. 🌸',
      hi: 'AbhiSilks से संपर्क करने के लिए धन्यवाद! हमारी टीम जल्द ही आपसे संपर्क करेगी। 🌸',
      te: 'AbhiSilks ని సంప్రదించినందుకు ధన్యవాదాలు! మా టీమ్ త్వరలో మీకు తిరిగి వస్తుంది. 🌸',
    };
    reply = fallback[language] || fallback.en;
  }

  return { reply, language, isAbuse: false, escalate: false };
}

// ── Voice reasoning (uses DeepSeek-R1 for complex voice interactions) ─────────
async function reason({ prompt, context = '' }) {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/generate`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        model:  REASON_MODEL,
        prompt: `${context}\n\n${prompt}`,
        stream: false,
        options:{ temperature: 0.3, num_predict: 200 },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const data = await res.json();
    return data.response || '';
  } catch (err) {
    logger.error(`[Agent] Reason error: ${err.message}`);
    return '';
  }
}

module.exports = { chat, reason, detectLanguage };
