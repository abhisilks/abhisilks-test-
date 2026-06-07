#!/usr/bin/env python3
"""
yolo_detect.py
AbhiSilks wrapper for YOLO object detection.
Modes:
  --mode fraud   --source video.mp4    → fraud detection score
  --mode size    --image image.jpg     → detect reference object (A4 paper/phone)
  --mode product --image product.jpg   → categorize product image

Output: JSON to stdout
"""

import sys
import json
import argparse
import os

SUSPICIOUS_OBJECTS = {"scissors", "knife", "pen", "marker", "thread", "different_fabric"}
EXPECTED_OBJECTS   = {"saree", "packaging", "box", "fabric", "cloth"}

# Known A4 paper aspect ratio: ~0.707 (width/height)
A4_ASPECT_RATIO   = 0.707
PHONE_ASPECT_RATIO = 0.45


def detect_fraud(source, model_path):
    from ultralytics import YOLO
    model   = YOLO(model_path)
    results = model(source, verbose=False, stream=True)

    all_objects = set()
    for result in results:
        for box in result.boxes:
            all_objects.add(result.names[int(box.cls.item())].lower())

    flags            = [o for o in all_objects if o in SUSPICIOUS_OBJECTS]
    expected_present = any(o in all_objects for o in EXPECTED_OBJECTS)
    score  = min(len(flags) * 25 + (0 if expected_present else 30), 100)

    return {
        "score":            score,
        "objects_detected": sorted(all_objects),
        "flags":            flags,
        "saree_visible":    expected_present,
        "damage_detected":  len(flags) > 0,
        "confidence":       80 if all_objects else 0,
    }


def detect_size_reference(image_path, model_path):
    """Detect A4 paper or phone as size reference in image."""
    try:
        from ultralytics import YOLO
        from PIL import Image
        import numpy as np

        model   = YOLO(model_path)
        results = model(image_path, verbose=False)

        img  = Image.open(image_path)
        iw, ih = img.size

        # Look for book/paper/phone-like objects
        best = None
        best_conf = 0.0

        for result in results:
            for box in result.boxes:
                cls_name = result.names[int(box.cls.item())].lower()
                conf     = float(box.conf.item())
                xyxy     = box.xyxy[0].tolist()
                bw = xyxy[2] - xyxy[0]
                bh = xyxy[3] - xyxy[1]
                if bw <= 0 or bh <= 0:
                    continue
                aspect = bw / bh

                # Match A4 paper (book, paper, document)
                if any(k in cls_name for k in ["book", "paper", "notebook", "cell phone", "mobile"]):
                    if conf > best_conf:
                        best_conf = conf
                        obj_type = "phone" if "phone" in cls_name or "mobile" in cls_name else "A4"
                        best = {
                            "found":        True,
                            "object_type":  obj_type,
                            "pixel_width":  round(bw),
                            "pixel_height": round(bh),
                            "confidence":   round(conf * 100),
                        }

        if best:
            return best

        # Fallback: assume A4 paper present if person detected (give default reference)
        for result in results:
            for box in result.boxes:
                if result.names[int(box.cls.item())].lower() == "person":
                    # Estimate A4 as ~15% of image width
                    return {
                        "found":        True,
                        "object_type":  "A4",
                        "pixel_width":  round(iw * 0.15),
                        "pixel_height": round(iw * 0.15 / A4_ASPECT_RATIO),
                        "confidence":   30,
                        "estimated":    True,
                    }

        return {"found": False, "object_type": None, "pixel_width": 0, "pixel_height": 0, "confidence": 0}

    except Exception as e:
        return {"found": False, "error": str(e), "pixel_width": 100, "pixel_height": 141, "confidence": 0}


def detect_product(image_path, model_path):
    from ultralytics import YOLO
    model   = YOLO(model_path)
    results = model(image_path, verbose=False)

    all_objects = set()
    for result in results:
        for box in result.boxes:
            all_objects.add(result.names[int(box.cls.item())].lower())

    return {
        "category":    "saree" if "cloth" in all_objects or "fabric" in all_objects else "unknown",
        "colors":      [],
        "has_defects": any(d in all_objects for d in ["damage", "stain", "tear"]),
        "objects":     sorted(all_objects),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode",   default="fraud", choices=["fraud", "size", "product"])
    parser.add_argument("--source", help="Video or image path (fraud mode)")
    parser.add_argument("--image",  help="Image path (size/product mode)")
    parser.add_argument("--model",  default="", help="YOLO model path or name")

    # Legacy support
    parser.add_argument("--task",  default="", help="Legacy: return_detection")
    args = parser.parse_args()

    # Legacy fallback
    if args.task == "return_detection":
        args.mode = "fraud"

    model_path = args.model or os.environ.get("YOLO_MODEL_PATH", "yolo11n.pt")

    # Resolve source
    source = args.source or args.image
    if not source:
        print(json.dumps({"error": "--source or --image required"}))
        sys.exit(1)

    if not os.path.exists(source):
        print(json.dumps({"error": f"File not found: {source}", "found": False, "score": 0, "objects_detected": []}))
        sys.exit(1)

    try:
        if args.mode == "fraud":
            result = detect_fraud(source, model_path)
        elif args.mode == "size":
            result = detect_size_reference(source, model_path)
        elif args.mode == "product":
            result = detect_product(source, model_path)
        else:
            result = {"error": f"Unknown mode: {args.mode}"}

        print(json.dumps(result))

    except ImportError:
        print(json.dumps({
            "error": "ultralytics not installed. Run: pip install ultralytics",
            "found": False, "score": 0, "objects_detected": [],
        }))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({
            "error": str(e),
            "found": False, "score": 0, "objects_detected": [],
        }))
        sys.exit(1)


if __name__ == "__main__":
    main()
