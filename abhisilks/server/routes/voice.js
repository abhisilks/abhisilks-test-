// server/routes/voice.js
// Voice commands, transcription, and TTS for admin panels.
'use strict';

const router   = require('express').Router();
const path     = require('path');
const { spawn } = require('child_process');
const { authMiddleware, requireOwner, requireParent } = require('../middleware/auth');
const voiceCommandService = require('../services/voiceCommandService');
const logger   = require('../utils/logger');

// ── POST /api/v1/voice/command (owner or parent) ─────────────────────────────
router.post('/command', authMiddleware, async (req, res, next) => {
  try {
    const { adminRole, role } = req.user;
    const userRole = adminRole || role;
    if (!['owner', 'father', 'mother'].includes(userRole)) {
      return res.status(403).json({ message: 'Voice commands for admins only' });
    }

    const { transcript, currentPage, language = 'en' } = req.body;
    if (!transcript) return res.status(400).json({ message: 'transcript required' });

    const result = await voiceCommandService.process(transcript, userRole, currentPage, language);
    res.json(result);
  } catch (err) { next(err); }
});

// ── POST /api/v1/voice/transcribe (whisper fallback) ─────────────────────────
router.post('/transcribe', authMiddleware, async (req, res, next) => {
  try {
    if (!req.files?.audio) return res.status(400).json({ message: 'audio file required' });
    const audioPath = req.files.audio.tempFilePath || req.files.audio.path;

    const scriptPath = path.resolve(__dirname, '../scripts/whisper_transcribe.py');
    const py = spawn('python', [scriptPath, audioPath], { timeout: 30000 });

    let output = '';
    let error  = '';
    py.stdout.on('data', d => { output += d.toString(); });
    py.stderr.on('data', d => { error  += d.toString(); });
    py.on('close', code => {
      if (code !== 0) {
        logger.warn(`[Voice] Whisper error: ${error.slice(0, 200)}`);
        return res.status(500).json({ message: 'Transcription failed' });
      }
      try {
        const result = JSON.parse(output.trim());
        res.json({ transcript: result.text || '', language: result.language || 'en' });
      } catch {
        res.json({ transcript: output.trim(), language: 'en' });
      }
    });
  } catch (err) { next(err); }
});

// ── POST /api/v1/voice/speak (piper TTS fallback) ────────────────────────────
router.post('/speak', authMiddleware, async (req, res, next) => {
  try {
    const { text, language = 'en' } = req.body;
    if (!text) return res.status(400).json({ message: 'text required' });

    const scriptPath = path.resolve(__dirname, '../scripts/piper_tts.py');
    const py = spawn('python', [scriptPath, '--text', text, '--lang', language], { timeout: 15000 });

    let output = '';
    let error  = '';
    py.stdout.on('data', d => { output += d.toString(); });
    py.stderr.on('data', d => { error  += d.toString(); });
    py.on('close', code => {
      if (code !== 0) {
        logger.warn(`[Voice] Piper TTS error: ${error.slice(0, 200)}`);
        return res.status(500).json({ message: 'TTS unavailable' });
      }
      try {
        const result = JSON.parse(output.trim());
        res.json({ audioUrl: result.url || null, base64: result.base64 || null });
      } catch {
        res.json({ audioUrl: null });
      }
    });
  } catch (err) { next(err); }
});

module.exports = router;
