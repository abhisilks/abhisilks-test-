#!/usr/bin/env python3
"""
miniCPM_analyze.py
AbhiSilks wrapper for MiniCPM-V vision model.

Modes (--mode flag):
  fraud   --video video.mp4                              → fraud analysis
  size    --image photo.jpg --ref_pixels W,H             → body measurements
  tryon   --image customer.jpg --product product.jpg     → virtual try-on
  outfit  --image product.jpg                            → outfit analysis

Legacy (--task flag, kept for backwards compat):
  return_fraud  --video ...
  size_analysis --photo ...
  virtual_tryon --customer-photo ... --product-image ...

Output: JSON to stdout
"""

import sys
import json
import argparse
import os

FRAUD_PROMPT = """You are a return fraud detection assistant for an e-commerce saree business.
Analyse this video carefully and look for:
1. Signs of product damage (tears, stains, missing fabric)
2. Evidence the product was worn or washed
3. Packaging tampering (box already open before video starts)
4. Product substitution (wrong item being returned)
5. Continuity issues (cuts, pauses suggesting edited video)

Respond ONLY in JSON:
{"score":<0-100>,"findings":"<summary>","flags":["flag1"],"objects_detected":["saree"]}
"""

SIZE_PROMPT = """Estimate clothing measurements from this full-body photo.
The person is holding an A4 paper (21cm x 29.7cm) for scale.
Respond ONLY in JSON with approximate values:
{"height_cm":<N>,"bust_cm":<N>,"waist_cm":<N>,"hip_cm":<N>,"blouse_size":"XS|S|M|L|XL|XXL","confidence":<0-100>}
"""

OUTFIT_PROMPT = """Analyse this saree/fabric product image and return style details.
Respond ONLY in JSON:
{"colors":["color1","color2"],"fabric":"Pure Silk|Cotton|etc","occasion":"wedding|casual|festive|daily","patterns":["zari","floral"],"suggestions":["suggestion1"]}
"""


def load_model(model_path):
    import torch
    from transformers import AutoModel, AutoTokenizer
    mp        = model_path or os.environ.get("MINICPM_MODEL_PATH", "openbmb/MiniCPM-V-2_6")
    model     = AutoModel.from_pretrained(mp, trust_remote_code=True, torch_dtype=torch.bfloat16)
    tokenizer = AutoTokenizer.from_pretrained(mp, trust_remote_code=True)
    model.eval()
    return model, tokenizer


def run_fraud_analysis(video_path, model_path):
    try:
        import torch
        from PIL import Image
        import cv2

        if not os.path.exists(video_path):
            return {"error": f"Video not found: {video_path}", "score": 0, "findings": "", "flags": []}

        cap      = cv2.VideoCapture(video_path)
        frames   = []
        total    = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        sample_at = [int(total * i / 8) for i in range(8)]

        for fi in sample_at:
            cap.set(cv2.CAP_PROP_POS_FRAMES, fi)
            ret, frame = cap.read()
            if ret:
                frames.append(Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)))
        cap.release()

        if not frames:
            return {"score": 0, "findings": "No frames extracted", "flags": [], "objects_detected": []}

        model, tokenizer = load_model(model_path)
        msgs   = [{"role": "user", "content": frames[:4] + [FRAUD_PROMPT]}]
        result = model.chat(image=None, msgs=msgs, tokenizer=tokenizer)
        return json.loads(result)

    except json.JSONDecodeError:
        return {"score": 30, "findings": "Model response not parseable", "flags": [], "objects_detected": []}
    except Exception as e:
        return {"score": 0, "findings": f"Analysis failed: {str(e)}", "flags": [], "objects_detected": [], "error": str(e)}


def run_size_analysis(photo_path, ref_pixels, model_path):
    try:
        from PIL import Image

        if not os.path.exists(photo_path):
            return {"error": f"Photo not found: {photo_path}"}

        img  = Image.open(photo_path).convert("RGB")
        prompt = SIZE_PROMPT
        if ref_pixels:
            prompt += f"\nReference object is {ref_pixels[0]}x{ref_pixels[1]} pixels = 21cm x 29.7cm."

        model, tokenizer = load_model(model_path)
        msgs   = [{"role": "user", "content": [img, prompt]}]
        result = model.chat(image=None, msgs=msgs, tokenizer=tokenizer)
        return json.loads(result)

    except json.JSONDecodeError:
        return {"blouse_size": "M", "confidence": 0, "error": "Parse error"}
    except Exception as e:
        return {"blouse_size": "M", "confidence": 0, "error": str(e)}


def run_outfit_analysis(image_path, model_path):
    try:
        from PIL import Image

        if not os.path.exists(image_path):
            # Try to fetch URL
            import urllib.request, tempfile
            tmp = tempfile.mktemp(suffix=".jpg")
            urllib.request.urlretrieve(image_path, tmp)
            image_path = tmp

        img  = Image.open(image_path).convert("RGB")
        model, tokenizer = load_model(model_path)
        msgs   = [{"role": "user", "content": [img, OUTFIT_PROMPT]}]
        result = model.chat(image=None, msgs=msgs, tokenizer=tokenizer)
        return json.loads(result)

    except json.JSONDecodeError:
        return {"colors": [], "fabric": "unknown", "occasion": "general", "patterns": [], "suggestions": []}
    except Exception as e:
        return {"colors": [], "fabric": "unknown", "occasion": "general", "patterns": [], "suggestions": [], "error": str(e)}


def main():
    parser = argparse.ArgumentParser()

    # New --mode interface
    parser.add_argument("--mode",         default="", choices=["fraud", "size", "tryon", "outfit", ""])
    parser.add_argument("--image",        help="Image path")
    parser.add_argument("--product",      help="Product image path (tryon mode)")
    parser.add_argument("--ref_pixels",   help="W,H reference pixels (size mode)")
    parser.add_argument("--video",        help="Video file path")

    # Legacy --task interface (kept for backwards compat)
    parser.add_argument("--task",         default="", choices=["return_fraud", "size_analysis", "virtual_tryon", ""])
    parser.add_argument("--photo",        help="Legacy: customer photo")
    parser.add_argument("--customer-photo", dest="customer_photo")
    parser.add_argument("--product-image",  dest="product_image")
    parser.add_argument("--out",          help="Output path for tryon result")
    parser.add_argument("--model-path",   default="", dest="model_path")

    args = parser.parse_args()

    # Resolve mode from legacy --task
    mode = args.mode
    if not mode and args.task:
        mode = {"return_fraud": "fraud", "size_analysis": "size", "virtual_tryon": "tryon"}.get(args.task, "")

    model_path = args.model_path or ""

    ref_pixels = None
    if args.ref_pixels:
        try:
            parts = args.ref_pixels.split(",")
            ref_pixels = (int(parts[0]), int(parts[1]))
        except Exception:
            ref_pixels = None

    if mode == "fraud":
        src = args.video
        if not src:
            print(json.dumps({"error": "--video required for fraud mode"}))
            sys.exit(1)
        result = run_fraud_analysis(src, model_path)

    elif mode == "size":
        photo = args.image or args.photo
        if not photo:
            print(json.dumps({"error": "--image required for size mode"}))
            sys.exit(1)
        result = run_size_analysis(photo, ref_pixels, model_path)

    elif mode == "outfit":
        img = args.image or args.product_image
        if not img:
            print(json.dumps({"error": "--image required for outfit mode"}))
            sys.exit(1)
        result = run_outfit_analysis(img, model_path)

    elif mode == "tryon":
        result = {"result_url": args.product_image or args.product or "", "mock": True}

    else:
        print(json.dumps({"error": f"Unknown mode: {mode}. Use --mode fraud|size|tryon|outfit"}))
        sys.exit(1)

    print(json.dumps(result))


if __name__ == "__main__":
    main()
