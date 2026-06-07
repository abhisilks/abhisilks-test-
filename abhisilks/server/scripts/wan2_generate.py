#!/usr/bin/env python3
"""
wan2_generate.py
AbhiSilks wrapper for Wan2.1 video generation.
Usage: python wan2_generate.py --prompt "text" --output out.mp4 --duration 5 --size 720x1280
Output: JSON { success, path, duration, file_size }
"""

import sys
import json
import argparse
import os
import subprocess

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--prompt",   required=True)
    parser.add_argument("--output",   required=True)
    parser.add_argument("--duration", type=int, default=5)
    parser.add_argument("--size",     default="720x1280")
    args = parser.parse_args()

    model_dir = os.environ.get("WAN2_MODEL_DIR", os.path.join(os.path.dirname(__file__), "../../repos/Wan2.1"))
    wan_script = os.path.join(model_dir, "generate.py")

    if not os.path.exists(wan_script):
        # Try alternate entry point
        wan_script = os.path.join(model_dir, "wan", "inference.py")

    if not os.path.exists(wan_script):
        print(json.dumps({"success": False, "error": f"Wan2.1 generate script not found at {model_dir}. Clone: git clone repos/Wan2.1"}))
        sys.exit(1)

    width, height = (args.size.split("x") + ["1280"])[:2]

    try:
        result = subprocess.run(
            [sys.executable, wan_script,
             "--prompt", args.prompt,
             "--output", args.output,
             "--num_frames", str(args.duration * 8),
             "--width", width,
             "--height", height],
            capture_output=True, text=True, timeout=600,
            cwd=model_dir,
        )

        if result.returncode != 0:
            print(json.dumps({"success": False, "error": result.stderr[-500:]}))
            sys.exit(1)

        file_size = os.path.getsize(args.output) if os.path.exists(args.output) else 0
        print(json.dumps({
            "success":   True,
            "path":      args.output,
            "duration":  args.duration,
            "file_size": file_size,
        }))

    except subprocess.TimeoutExpired:
        print(json.dumps({"success": False, "error": "Wan2.1 generation timed out (600s)"}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
