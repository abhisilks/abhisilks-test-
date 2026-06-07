#!/usr/bin/env python3
"""
post_instagram.py
Posts a video reel to Instagram via Graph API.
Usage: python post_instagram.py --video path.mp4 --caption "text" --hashtags "#tag1 #tag2"
Output: JSON { success, post_id, url }
"""

import sys
import json
import argparse
import os
import time
import requests


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video",    required=True)
    parser.add_argument("--caption",  default="")
    parser.add_argument("--hashtags", default="")
    args = parser.parse_args()

    token     = os.environ.get("INSTAGRAM_ACCESS_TOKEN", "")
    page_id   = os.environ.get("INSTAGRAM_PAGE_ID", "")

    if not token or not page_id:
        print(json.dumps({"success": False, "error": "INSTAGRAM_ACCESS_TOKEN or INSTAGRAM_PAGE_ID not set"}))
        sys.exit(1)

    if not os.path.exists(args.video):
        print(json.dumps({"success": False, "error": f"Video not found: {args.video}"}))
        sys.exit(1)

    caption_text = f"{args.caption}\n\n{args.hashtags}".strip()

    try:
        # Step 1: Upload video to Instagram container
        video_url = os.environ.get("VIDEO_CDN_URL", "")  # must be publicly accessible
        if not video_url:
            # Try to upload via Cloudinary or use local path
            print(json.dumps({"success": False, "error": "VIDEO_CDN_URL env required for Instagram posting"}))
            sys.exit(1)

        container_res = requests.post(
            f"https://graph.facebook.com/v18.0/{page_id}/media",
            params={
                "media_type":  "REELS",
                "video_url":   video_url,
                "caption":     caption_text,
                "access_token": token,
            },
            timeout=60,
        )
        container_data = container_res.json()
        if "error" in container_data:
            print(json.dumps({"success": False, "error": container_data["error"].get("message", "Container creation failed")}))
            sys.exit(1)

        container_id = container_data.get("id")
        if not container_id:
            print(json.dumps({"success": False, "error": "No container ID returned"}))
            sys.exit(1)

        # Step 2: Poll until container is ready
        for _ in range(20):
            time.sleep(3)
            status_res = requests.get(
                f"https://graph.facebook.com/v18.0/{container_id}",
                params={"fields": "status_code", "access_token": token},
                timeout=15,
            )
            status = status_res.json().get("status_code", "")
            if status == "FINISHED":
                break
            if status == "ERROR":
                print(json.dumps({"success": False, "error": "Media processing failed"}))
                sys.exit(1)

        # Step 3: Publish container
        publish_res = requests.post(
            f"https://graph.facebook.com/v18.0/{page_id}/media_publish",
            params={"creation_id": container_id, "access_token": token},
            timeout=30,
        )
        publish_data = publish_res.json()
        if "error" in publish_data:
            print(json.dumps({"success": False, "error": publish_data["error"].get("message", "Publish failed")}))
            sys.exit(1)

        post_id = publish_data.get("id", "")
        print(json.dumps({
            "success": True,
            "post_id": post_id,
            "url":     f"https://www.instagram.com/p/{post_id}/",
        }))

    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
