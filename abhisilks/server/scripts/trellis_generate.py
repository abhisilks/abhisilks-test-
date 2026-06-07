#!/usr/bin/env python3
"""
trellis_generate.py — 3D mesh generation via TRELLIS.2

Usage:
  python trellis_generate.py --image <image_path_or_url> --out <output.glb>

Requires TRELLIS.2 installed: cd repos/TRELLIS.2 && pip install -e .
"""

import argparse
import json
import os
import sys
import tempfile
import urllib.request


def download_if_url(image_ref: str) -> str:
    if image_ref.startswith("http://") or image_ref.startswith("https://"):
        suffix = os.path.splitext(image_ref.split("?")[0])[-1] or ".jpg"
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
        urllib.request.urlretrieve(image_ref, tmp.name)
        return tmp.name
    return image_ref


def generate(image_path: str, out_path: str):
    try:
        import trellis  # noqa: F401
        from trellis.pipelines import TrellisImageTo3DPipeline
        from trellis.utils import render_utils
    except ImportError:
        print(
            json.dumps({"error": "TRELLIS not installed. Run: cd repos/TRELLIS.2 && pip install -e ."}),
            file=sys.stderr,
        )
        sys.exit(1)

    local_path = download_if_url(image_path)
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)

    pipeline = TrellisImageTo3DPipeline.from_pretrained("JeffreyXiang/TRELLIS-image-large")
    outputs  = pipeline.run(local_path)

    # Export first result as GLB
    glb = render_utils.export_as_glb(outputs[0])
    with open(out_path, "wb") as f:
        f.write(glb)

    print(json.dumps({"output": out_path, "success": True}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True)
    parser.add_argument("--out",   required=True)
    args = parser.parse_args()
    generate(args.image, args.out)
