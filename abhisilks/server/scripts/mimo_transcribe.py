#!/usr/bin/env python3
"""
mimo_transcribe.py
AbhiSilks wrapper for MiMo-V2.5-ASR (better than Whisper for Indian languages).
Usage: python mimo_transcribe.py --audio audio.wav --language hi
Output: JSON { text, language, confidence }
"""

import sys
import json
import argparse
import os

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio",    required=True)
    parser.add_argument("--language", default="hi")
    args = parser.parse_args()

    if not os.path.exists(args.audio):
        print(json.dumps({"error": f"Audio not found: {args.audio}"}))
        sys.exit(1)

    model_dir = os.environ.get("MIMO_MODEL_DIR",
        os.path.join(os.path.dirname(__file__), "../../repos/MiMo-V2.5-ASR"))

    try:
        sys.path.insert(0, model_dir)
        import torch
        from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor, pipeline

        model_id = os.environ.get("MIMO_MODEL_ID", "XiaomiMiMo/MiMo-ASR-7B")
        device   = "cuda" if torch.cuda.is_available() else "cpu"
        dtype    = torch.float16 if device == "cuda" else torch.float32

        model = AutoModelForSpeechSeq2Seq.from_pretrained(
            model_id, torch_dtype=dtype, low_cpu_mem_usage=True, use_safetensors=True)
        model.to(device)

        processor = AutoProcessor.from_pretrained(model_id)
        pipe = pipeline(
            "automatic-speech-recognition",
            model=model,
            tokenizer=processor.tokenizer,
            feature_extractor=processor.feature_extractor,
            device=device,
        )

        result = pipe(args.audio, generate_kwargs={"language": args.language})
        text   = result.get("text", "").strip()

        print(json.dumps({
            "text":       text,
            "language":   args.language,
            "confidence": 90 if text else 0,
        }))

    except ImportError:
        # Fallback to whisper if mimo not available
        try:
            import whisper
            model = whisper.load_model("base")
            result = model.transcribe(args.audio, language=args.language)
            print(json.dumps({
                "text":       result.get("text", ""),
                "language":   result.get("language", args.language),
                "confidence": 75,
                "fallback":   "whisper",
            }))
        except Exception as e2:
            print(json.dumps({"error": f"MiMo and Whisper both unavailable: {e2}"}))
            sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": str(e), "text": "", "language": args.language, "confidence": 0}))
        sys.exit(1)


if __name__ == "__main__":
    main()
