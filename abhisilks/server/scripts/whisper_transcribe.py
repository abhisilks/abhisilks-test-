#!/usr/bin/env python3
"""
whisper_transcribe.py
AbhiSilks wrapper for OpenAI Whisper transcription.
Usage: python whisper_transcribe.py <audio_file> [--language auto|en|hi|te]
Output: JSON to stdout — { "text": "...", "language": "...", "confidence": 0.0 }
"""

import sys
import json
import argparse
import os

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("audio", help="Path to audio file")
    parser.add_argument("--language", default="auto", help="Language code or 'auto'")
    parser.add_argument("--model", default="base", help="Whisper model size")
    args = parser.parse_args()

    if not os.path.exists(args.audio):
        print(json.dumps({"error": f"File not found: {args.audio}"}))
        sys.exit(1)

    try:
        import whisper
        model = whisper.load_model(args.model)
        options = {}
        if args.language and args.language != "auto":
            options["language"] = args.language

        result = model.transcribe(args.audio, **options)
        output = {
            "text":       result.get("text", "").strip(),
            "language":   result.get("language", "en"),
            "confidence": 0.9,  # Whisper doesn't return a single confidence score
            "segments":   [{"start": s["start"], "end": s["end"], "text": s["text"]} for s in result.get("segments", [])]
        }
        print(json.dumps(output))

    except ImportError:
        print(json.dumps({"error": "whisper package not installed. Run: pip install openai-whisper"}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)

if __name__ == "__main__":
    main()
