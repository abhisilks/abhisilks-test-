#!/usr/bin/env python3
"""
sana_generate.py — Fast image generation via Sana model.

Usage:
  python sana_generate.py --prompt "Indian woman wearing silk saree" --out output.png
  python sana_generate.py --prompt "..." --out output.png [--width 512] [--height 768]

Requires: pip install diffusers transformers torch accelerate
Model: Efficient-Large-Model/Sana_1600M_1024px_diffusers
"""

import argparse
import json
import os
import sys


def generate(prompt: str, out_path: str, width: int = 512, height: int = 768):
    try:
        import torch
        from diffusers import SanaPipeline
    except ImportError:
        print(json.dumps({"error": "diffusers not installed. Run: pip install diffusers torch"}), file=sys.stderr)
        sys.exit(1)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    pipe = SanaPipeline.from_pretrained(
        "Efficient-Large-Model/Sana_1600M_1024px_diffusers",
        torch_dtype=torch.float16 if device == "cuda" else torch.float32,
    ).to(device)

    image = pipe(
        prompt=prompt,
        negative_prompt="ugly, deformed, blurry, low quality",
        width=width,
        height=height,
        num_inference_steps=20,
        guidance_scale=5.0,
    ).images[0]

    image.save(out_path)
    print(json.dumps({"output": out_path, "success": True}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--out",    required=True)
    parser.add_argument("--width",  type=int, default=512)
    parser.add_argument("--height", type=int, default=768)
    args = parser.parse_args()
    generate(args.prompt, args.out, args.width, args.height)
