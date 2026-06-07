#!/usr/bin/env python3
"""
piper_tts.py
AbhiSilks wrapper for Piper TTS (fallback when voicebox unavailable).
Usage: python piper_tts.py --text "Hello" --lang en --out output.wav
Output: writes WAV file, prints JSON status to stdout.
Requires: pip install piper-tts  OR  piper binary installed
"""

import sys
import json
import argparse
import os
import subprocess
import tempfile

PIPER_MODELS = {
    "en": "en_US-lessac-medium",
    "hi": "hi_IN-hindi-medium",
    "te": "te_IN-sai-medium",
}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--text",  required=True, help="Text to synthesise")
    parser.add_argument("--lang",  default="en",  help="Language code: en|hi|te")
    parser.add_argument("--out",   required=True, help="Output WAV file path")
    parser.add_argument("--model", default="",    help="Override model path")
    args = parser.parse_args()

    model_name = args.model or PIPER_MODELS.get(args.lang, PIPER_MODELS["en"])
    output_dir = os.path.dirname(args.out) or "."
    os.makedirs(output_dir, exist_ok=True)

    try:
        # Try Python piper first
        from piper import PiperVoice
        voice = PiperVoice.load(model_name)
        with open(args.out, "wb") as f:
            voice.synthesize(args.text, f)
        print(json.dumps({"success": True, "engine": "piper-python", "output": args.out}))
        return

    except ImportError:
        pass

    # Fallback: piper binary
    try:
        result = subprocess.run(
            ["piper", "--model", model_name, "--output_file", args.out],
            input=args.text.encode(),
            capture_output=True,
            timeout=30,
        )
        if result.returncode == 0 and os.path.exists(args.out):
            print(json.dumps({"success": True, "engine": "piper-binary", "output": args.out}))
        else:
            print(json.dumps({"success": False, "error": result.stderr.decode()[:200]}))
            sys.exit(1)
    except FileNotFoundError:
        print(json.dumps({"success": False, "error": "Piper not installed. Install: pip install piper-tts"}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)

if __name__ == "__main__":
    main()
