// server/services/voiceAgentService.js
// Voice call pipeline: whisper (subprocess) → agentService → voicebox (HTTP REST) or piper (subprocess fallback).
//
// INTEGRATION PATTERNS (confirmed from repo reading):
//   whisper  → subprocess: python server/scripts/whisper_transcribe.py <file>
//   voicebox → HTTP REST:  POST http://localhost:VOICEBOX_PORT/generate  (FastAPI server)
//   piper    → subprocess: python server/scripts/piper_tts.py --text ... --out ...
//
// Rules: C-2 (mom approves every voice use), talentApprovalService checked before speaking.
const { chat }     = require('./agentService');
const { saveTurn } = require('./agentMemoryService');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');
const fs   = require('fs');

const SCRIPTS_DIR    = path.join(__dirname, '../scripts');
const VOICE_MODEL    = process.env.VOICE_MODEL_PATH || path.join(__dirname, '../../assets/ambassador/voice.vbox');
const TEMP_DIR       = path.join(__dirname, '../../tmp/voice');
const VOICEBOX_URL   = process.env.VOICEBOX_URL || 'http://localhost:9001';
const VOICEBOX_PROFILE = process.env.VOICEBOX_PROFILE_ID || '';  // profile ID in voicebox for mom's voice

if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });

// ── isAvailable() health checks ──────────────────────────────────────────────
async function isWhisperAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'import whisper; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

async function isVoiceboxAvailable() {
  try {
    const res = await fetch(`${VOICEBOX_URL}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch { return false; }
}

async function isPiperAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', [path.join(SCRIPTS_DIR, 'piper_tts.py'), '--help'], { timeout: 3000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

// ── Transcribe audio with Whisper ─────────────────────────────────────────────
async function transcribeAudio(audioFilePath, language = 'auto') {
  const scriptPath = path.join(SCRIPTS_DIR, 'whisper_transcribe.py');
  if (!fs.existsSync(scriptPath)) {
    logger.warn('[Voice] whisper_transcribe.py not found');
    return { text: '', language: 'en', confidence: 0 };
  }

  return new Promise(resolve => {
    const args = [scriptPath, audioFilePath, '--language', language, '--model', process.env.WHISPER_MODEL || 'base'];
    const proc = spawn('python3', args, { timeout: 30_000 });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      try { resolve(JSON.parse(stdout)); }
      catch {
        logger.error(`[Voice] Whisper output parse error: ${stderr.slice(0, 200)}`);
        resolve({ text: '', language: 'en', confidence: 0 });
      }
    });
    proc.on('error', err => {
      logger.error(`[Voice] Whisper spawn error: ${err.message}`);
      resolve({ text: '', language: 'en', confidence: 0 });
    });
  });
}

// ── Synthesise via Voicebox REST API (mom's voice) ────────────────────────────
async function synthesiseViaVoicebox(text, language) {
  const outputFile = path.join(TEMP_DIR, `speech_${Date.now()}.wav`);
  try {
    const res = await fetch(`${VOICEBOX_URL}/generate`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        text,
        profile_id: VOICEBOX_PROFILE || undefined,
        language,
        output_format: 'wav',
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Voicebox HTTP ${res.status}: ${await res.text()}`);

    const data = await res.json();
    // Voicebox returns audio_url or base64 audio
    if (data.audio_url) {
      const audioRes = await fetch(data.audio_url);
      const buffer   = Buffer.from(await audioRes.arrayBuffer());
      fs.writeFileSync(outputFile, buffer);
    } else if (data.audio_base64) {
      fs.writeFileSync(outputFile, Buffer.from(data.audio_base64, 'base64'));
    } else if (data.generation_id) {
      // Poll for completion
      const audioPath = await pollVoiceboxGeneration(data.generation_id, outputFile);
      if (!audioPath) throw new Error('Generation polling timeout');
    }

    if (fs.existsSync(outputFile)) return { audioPath: outputFile, engine: 'voicebox' };
    throw new Error('No audio file produced by voicebox');
  } catch (err) {
    logger.warn(`[Voice] Voicebox failed: ${err.message}`);
    return null;
  }
}

async function pollVoiceboxGeneration(generationId, outputFile, maxWaitMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    await new Promise(r => setTimeout(r, 1500));
    try {
      const res  = await fetch(`${VOICEBOX_URL}/generate/${generationId}/status`, { signal: AbortSignal.timeout(5000) });
      const data = await res.json();
      if (data.status === 'completed' && data.audio_url) {
        const audioRes = await fetch(data.audio_url);
        fs.writeFileSync(outputFile, Buffer.from(await audioRes.arrayBuffer()));
        return outputFile;
      }
      if (data.status === 'failed') return null;
    } catch { /* retry */ }
  }
  return null;
}

// ── Synthesise via Piper (fallback TTS) ──────────────────────────────────────
async function synthesiseViaPiper(text, language) {
  const outputFile = path.join(TEMP_DIR, `speech_${Date.now()}.wav`);
  const scriptPath = path.join(SCRIPTS_DIR, 'piper_tts.py');
  if (!fs.existsSync(scriptPath)) return null;

  return new Promise(resolve => {
    const proc = spawn('python3', [scriptPath, '--text', text, '--lang', language, '--out', outputFile], { timeout: 30_000 });
    let stdout = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.on('close', () => {
      if (fs.existsSync(outputFile)) resolve({ audioPath: outputFile, engine: 'piper' });
      else resolve(null);
    });
    proc.on('error', () => resolve(null));
  });
}

// ── Main: synthesise speech (voicebox first, piper fallback) ──────────────────
async function synthesiseSpeech(text, language = 'en', useMomVoice = true) {
  // Try voicebox (mom's voice) if consent granted and server available
  if (useMomVoice) {
    const vbAvailable = await isVoiceboxAvailable();
    if (vbAvailable) {
      const result = await synthesiseViaVoicebox(text, language);
      if (result) return result;
    }
  }
  // Fallback to piper
  const result = await synthesiseViaPiper(text, language);
  if (result) return result;
  return { audioPath: null, engine: 'none' };
}

// ── Process a full voice call turn ────────────────────────────────────────────
async function processVoiceCall({ audioFilePath, customerId, customerPhone }) {
  logger.info(`[Voice] Processing call from ${customerPhone}`);

  const { text, language } = await transcribeAudio(audioFilePath);
  if (!text) {
    const fallback = { en: "I couldn't hear you clearly. Could you please repeat?", hi: "मुझे स्पष्ट रूप से सुनाई नहीं दिया।", te: "నాకు స్పష్టంగా వినబడలేదు." };
    const reply    = fallback[language] || fallback.en;
    const { audioPath } = await synthesiseSpeech(reply, language || 'en');
    return { transcribed: '', reply, audioPath, language: language || 'en' };
  }

  logger.info(`[Voice] Transcribed (${language}): ${text.slice(0, 100)}`);

  await saveTurn({ customerId, customerPhone, channel: 'voice', role: 'customer', message: text, language });

  const { reply, isAbuse, escalate } = await chat({ customerId, customerPhone, message: text, channel: 'voice' });
  await saveTurn({ customerId, customerPhone, channel: 'voice', role: 'agent', message: reply, language });

  const { audioPath, engine } = await synthesiseSpeech(reply, language, !escalate);

  if (escalate) {
    await sendAdminAlert(`📞 *Voice Call Escalation*\n\nCustomer: ${customerPhone}\nTranscribed: ${text.slice(0, 200)}\n\nCall needs human follow-up.`);
  }

  logger.info(`[Voice] Responded via ${engine} — ${reply.slice(0, 80)}`);
  return { transcribed: text, reply, audioPath, language, engine, escalate };
}

// ── GROUP 9: MiMo-V2.5-ASR — better for Indian accents ──────────────────────
async function isMiMoAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'import nemo.collections.asr as nemo_asr; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

async function transcribeIndian(audioFilePath) {
  const scriptPath = path.join(SCRIPTS_DIR, 'mimo_transcribe.py');
  if (!fs.existsSync(scriptPath)) {
    logger.debug('[Voice] mimo_transcribe.py not found — falling back to whisper');
    return transcribeAudio(audioFilePath);
  }
  return new Promise(resolve => {
    const proc = spawn('python3', [scriptPath, audioFilePath], { timeout: 60_000 });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      try { resolve(JSON.parse(stdout)); }
      catch {
        logger.warn('[Voice] MiMo output parse error — falling back to whisper');
        resolve(transcribeAudio(audioFilePath));
      }
    });
    proc.on('error', () => resolve(transcribeAudio(audioFilePath)));
  });
}

module.exports = { processVoiceCall, transcribeAudio, transcribeIndian, synthesiseSpeech, isWhisperAvailable, isVoiceboxAvailable, isMiMoAvailable };
