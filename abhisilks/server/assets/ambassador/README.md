# AbhiSilks Ambassador Assets

This folder contains identity files for the virtual ambassador.

---

## 1. Generating the Ambassador Reference Image

The ambassador is a fully AI-generated Indian woman — **not a real person**.
The reference image provides face consistency across all generated content.

### Steps:
1. Start SD-Forge: `python repos/stable-diffusion-webui-forge/webui.py --api --nowebui`
2. Generate 10–20 candidate portraits via the SD-Forge UI:
   - Prompt: `Indian woman, 30s, traditional South Indian features, clean studio background, soft lighting, high resolution face portrait`
   - Negative: `ugly, deformed, blurry, watermark, text`
3. Owner reviews and selects one face as the canonical ambassador
4. Save the chosen image as `reference.png` in this folder
5. Run `POST /api/talent` with `isVisualApproved: true` to activate

### Reference image requirements:
- Clear face, front-facing
- Neutral expression or gentle smile
- No saree or clothing visible (face portrait only)
- Minimum 512×512 pixels

---

## 2. Installing IP-Adapter in SD-Forge

IP-Adapter provides face consistency when generating saree images.

### Installation:
1. Open SD-Forge WebUI → Extensions → Install from URL
2. URL: `https://github.com/Mikubill/sd-webui-controlnet`
3. Download IP-Adapter model:
   - File: `ip-adapter-plus-face_sd15.bin`
   - Place in: `repos/stable-diffusion-webui-forge/models/ip_adapter/`
   - Download from HuggingFace: `h94/IP-Adapter` → `models/ip-adapter-plus-face_sd15.bin`

### Verify installation:
```bash
curl http://localhost:7860/controlnet/model_list
# Should include ip-adapter-plus-face_sd15
```

### Test face consistency:
```bash
python server/scripts/sd_forge_ipadapter.py \
  --reference server/assets/ambassador/reference.png \
  --prompt "Indian woman wearing Kanjivaram silk saree, studio photography" \
  --out /tmp/test_ambassador.png
```

---

## 3. Recording Mom's Voice Samples for Voicebox

Mom's voice is used for ambassador audio (with her explicit consent per C-2 rules).

### Consent requirement:
- Mom must provide written/WhatsApp consent BEFORE recording
- Consent is logged in the Talent document (`voiceConsentGivenAt`, `voiceConsentMethod`)
- Each piece of content using her voice requires fresh approval (C-2)

### Recording instructions:
1. Use a quiet room with no background noise
2. Record 30–60 minutes of natural speech:
   - Read product descriptions aloud
   - Have natural conversations about silk sarees
   - Record in Telugu, Hindi, and English
3. Save recordings as WAV files (16kHz mono preferred)
4. Place in: `server/assets/ambassador/voice_samples/`
5. Run voicebox training: see `repos/voicebox/README.md`
6. Save the trained model as: `server/assets/ambassador/voice.vbox`

### Voice sample format:
- Format: WAV, 16kHz, mono
- Duration per file: 10–30 seconds
- Minimum total: 30 minutes for good quality cloning
- Naming: `sample_001.wav`, `sample_002.wav`, ...

---

## File structure:
```
server/assets/ambassador/
  README.md           ← this file
  reference.png       ← canonical face (generated, not real person)
  voice.vbox          ← trained voice model (after voicebox training)
  voice_samples/      ← raw voice recordings (never commit to git)
```

**IMPORTANT:** Never commit `reference.png`, `voice.vbox`, or `voice_samples/` to git.
Add to `.gitignore` if not already present.
