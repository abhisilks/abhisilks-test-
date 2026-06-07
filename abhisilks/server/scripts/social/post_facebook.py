#!/usr/bin/env python3
"""
post_facebook.py
Posts a video to a Facebook Page via Graph API.
Usage: python post_facebook.py --video path.mp4 --caption "text"
Output: JSON { success, post_id, url }
"""

import sys
import json
import argparse
import os
import requests


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video",   required=True)
    parser.add_argument("--caption", default="")
    args = parser.parse_args()

    token   = os.environ.get("FACEBOOK_PAGE_ACCESS_TOKEN", "")
    page_id = os.environ.get("FACEBOOK_PAGE_ID", "")

    if not token or not page_id:
        print(json.dumps({"success": False, "error": "FACEBOOK_PAGE_ACCESS_TOKEN or FACEBOOK_PAGE_ID not set"}))
        sys.exit(1)

    if not os.path.exists(args.video):
        print(json.dumps({"success": False, "error": f"Video not found: {args.video}"}))
        sys.exit(1)

    try:
        with open(args.video, "rb") as vf:
            res = requests.post(
                f"https://graph.facebook.com/v18.0/{page_id}/videos",
                data={"description": args.caption, "access_token": token},
                files={"source": vf},
                timeout=300,
            )

        data = res.json()
        if "error" in data:
            print(json.dumps({"success": False, "error": data["error"].get("message", "Upload failed")}))
            sys.exit(1)

        post_id = data.get("id", "")
        print(json.dumps({
            "success": True,
            "post_id": post_id,
            "url":     f"https://www.facebook.com/{page_id}/videos/{post_id}/",
        }))

    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
