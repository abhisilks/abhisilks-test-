#!/usr/bin/env python3
"""
ltx_generate.py — Fast video generation via LTX-Video.

Usage:
  python ltx_generate.py --prompt "Saree draping demonstration" --out output.mp4
  python ltx_generate.py --prompt "..." --out output.mp4 [--frames 97] [--fps 24]

Requires: pip install ltx-video diffusers torch
"""

import argparse
import json
import os
import sys


def generate(prompt: str, out_path: str, num_frames: int = 97, fps: int = 24):
    try:
        import torch
        from diffusers import LTXPipeline
    except ImportError:
        print(json.dumps({"error": "LTX-Video not installed. Run: pip install diffusers torch"}), file=sys.stderr)
        sys.exit(1)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    pipe = LTXPipeline.from_pretrained(
        "Lightricks/LTX-Video",
        torch_dtype=torch.bfloat16 if device == "cuda" else torch.float32,
    ).to(device)

    video = pipe(
        prompt=prompt,
        negative_prompt="worst quality, inconsistent motion, blurry",
        num_frames=num_frames,
        guidance_scale=3.0,
    ).frames[0]

    # Export as MP4
    try:
        import imageio
        imageio.mimwrite(out_path, video, fps=fps, quality=8)
    except ImportError:
        print(json.dumps({"error": "imageio not installed. Run: pip install imageio[ffmpeg]"}), file=sys.stderr)
        sys.exit(1)

    print(json.dumps({"output": out_path, "success": True}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--prompt",  required=True)
    parser.add_argument("--out",     required=True)
    parser.add_argument("--frames",  type=int, default=97)
    parser.add_argument("--fps",     type=int, default=24)
    args = parser.parse_args()
    generate(args.prompt, args.out, args.frames, args.fps)
