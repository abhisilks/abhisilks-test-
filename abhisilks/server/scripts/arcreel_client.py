#!/usr/bin/env python3
"""
arcreel_client.py
HTTP client for ArcReel REST API.
Usage: python arcreel_client.py --product '{"title":"...","description":"..."}' --output session_id.json
Output: JSON { session_id, video_url, thumbnail_url, status }
"""

import sys
import json
import argparse
import os
import time
import requests


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--product", required=True, help="JSON product data")
    parser.add_argument("--output",  default="", help="Optional file to write session ID")
    parser.add_argument("--wait",    action="store_true", help="Wait for completion (polls)")
    args = parser.parse_args()

    arcreel_url = os.environ.get("ARCREEL_URL", "http://localhost:8765")
    api_key     = os.environ.get("ARCREEL_API_KEY", "")

    try:
        product_data = json.loads(args.product)
    except json.JSONDecodeError:
        print(json.dumps({"error": "Invalid JSON in --product"}))
        sys.exit(1)

    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    try:
        # Create session
        res = requests.post(
            f"{arcreel_url}/api/sessions",
            json={"product": product_data},
            headers=headers,
            timeout=30,
        )
        res.raise_for_status()
        session = res.json()
        session_id = session.get("session_id") or session.get("id", "")

        if args.output:
            with open(args.output, "w") as f:
                json.dump({"session_id": session_id}, f)

        if not args.wait:
            print(json.dumps({"session_id": session_id, "status": "created"}))
            return

        # Poll for completion
        for _ in range(60):  # max 5 minutes (60 * 5s)
            time.sleep(5)
            status_res = requests.get(
                f"{arcreel_url}/api/sessions/{session_id}",
                headers=headers,
                timeout=15,
            )
            status_data = status_res.json()
            status = status_data.get("status", "")

            if status == "completed":
                print(json.dumps({
                    "session_id":    session_id,
                    "status":        "completed",
                    "video_url":     status_data.get("video_url", ""),
                    "thumbnail_url": status_data.get("thumbnail_url", ""),
                }))
                return
            elif status == "failed":
                print(json.dumps({"session_id": session_id, "status": "failed", "error": status_data.get("error", "")}))
                sys.exit(1)

        print(json.dumps({"session_id": session_id, "status": "timeout", "error": "Polling timed out after 5 minutes"}))
        sys.exit(1)

    except requests.ConnectionError:
        print(json.dumps({"error": f"Cannot connect to ArcReel at {arcreel_url}. Check ARCREEL_URL env."}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
