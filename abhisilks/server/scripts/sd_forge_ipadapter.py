#!/usr/bin/env python3
"""
sd_forge_ipadapter.py — Face-consistent image generation via SD-Forge + IP-Adapter.

Usage:
  python sd_forge_ipadapter.py \
    --reference ./server/assets/ambassador/reference.png \
    --prompt "Indian woman wearing silk saree" \
    [--pose ./pose.png] \
    --out ./output.png \
    [--sd-url http://localhost:7860]

Requires SD-Forge running with --api flag and IP-Adapter extension installed.
Install IP-Adapter in SD-Forge:
  Extensions → Install from URL → https://github.com/tencent-ailab/IP-Adapter
  Download model: ip-adapter-plus-face_sd15.bin → stable-diffusion-webui-forge/models/ip_adapter/
"""

import argparse
import base64
import json
import os
import sys
import urllib.request
import urllib.error

SD_URL = os.environ.get("SD_FORGE_URL", "http://localhost:7860")
IPADAPTER_MODEL = os.environ.get(
    "SD_FORGE_IPADAPTER_MODEL", "ip-adapter-plus-face_sd15.bin"
)


def load_image_b64(path: str) -> str:
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def post_json(url: str, payload: dict) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=180) as resp:
        return json.loads(resp.read().decode("utf-8"))


def generate(reference_path: str, prompt: str, out_path: str, pose_path: str = None):
    if not os.path.exists(reference_path):
        print(
            json.dumps({"error": f"Reference image not found: {reference_path}"}),
            file=sys.stderr,
        )
        sys.exit(1)

    ref_b64 = load_image_b64(reference_path)

    # Build ControlNet / IP-Adapter unit for face consistency
    alwayson_scripts = {}

    # IP-Adapter unit (face reference)
    ip_adapter_unit = {
        "enabled": True,
        "module": "ip-adapter-auto",
        "model": IPADAPTER_MODEL,
        "weight": 0.7,
        "image": ref_b64,
        "resize_mode": "Crop and Resize",
        "lowvram": False,
        "processor_res": 512,
        "threshold_a": 64,
        "threshold_b": 64,
        "guidance_start": 0.0,
        "guidance_end": 1.0,
        "pixel_perfect": True,
        "control_mode": "Balanced",
    }

    # Optional OpenPose for body pose consistency
    if pose_path and os.path.exists(pose_path):
        pose_b64 = load_image_b64(pose_path)
        pose_unit = {
            "enabled": True,
            "module": "openpose_full",
            "model": "control_v11p_sd15_openpose",
            "weight": 0.6,
            "image": pose_b64,
            "resize_mode": "Crop and Resize",
            "lowvram": False,
            "processor_res": 512,
            "threshold_a": 64,
            "threshold_b": 64,
            "guidance_start": 0.0,
            "guidance_end": 1.0,
            "pixel_perfect": True,
            "control_mode": "Balanced",
        }
        alwayson_scripts["ControlNet"] = {"args": [ip_adapter_unit, pose_unit]}
    else:
        alwayson_scripts["ControlNet"] = {"args": [ip_adapter_unit]}

    payload = {
        "prompt": prompt,
        "negative_prompt": (
            "ugly, deformed, blurry, low quality, bad anatomy, "
            "different face, extra limbs, mutated"
        ),
        "steps": 28,
        "width": 512,
        "height": 768,
        "cfg_scale": 7.0,
        "seed": -1,
        "sampler_name": "DPM++ 2M Karras",
        "alwayson_scripts": alwayson_scripts,
    }

    try:
        result = post_json(f"{SD_URL}/sdapi/v1/txt2img", payload)
    except urllib.error.URLError as e:
        print(json.dumps({"error": f"SD-Forge unreachable: {e}"}), file=sys.stderr)
        sys.exit(1)

    images = result.get("images", [])
    if not images:
        print(json.dumps({"error": "SD-Forge returned no images"}), file=sys.stderr)
        sys.exit(1)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(base64.b64decode(images[0]))

    print(json.dumps({"output": out_path, "success": True}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SD-Forge IP-Adapter face consistency")
    parser.add_argument("--reference", required=True, help="Reference face image path")
    parser.add_argument("--prompt", required=True, help="Generation prompt")
    parser.add_argument("--out", required=True, help="Output image path")
    parser.add_argument("--pose", default=None, help="Optional pose reference image")
    parser.add_argument(
        "--sd-url", default=SD_URL, help="SD-Forge API URL (default: SD_FORGE_URL env)"
    )
    args = parser.parse_args()

    SD_URL = args.sd_url
    generate(args.reference, args.prompt, args.out, args.pose)
