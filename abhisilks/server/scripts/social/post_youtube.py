#!/usr/bin/env python3
"""
post_youtube.py
Uploads a video to YouTube via Data API v3.
Usage: python post_youtube.py --video path.mp4 --title "text" --description "text" --tags "tag1,tag2"
Output: JSON { success, video_id, url }
"""

import sys
import json
import argparse
import os

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video",       required=True)
    parser.add_argument("--title",       default="AbhiSilks")
    parser.add_argument("--description", default="")
    parser.add_argument("--tags",        default="")
    args = parser.parse_args()

    api_key = os.environ.get("YOUTUBE_API_KEY", "")
    # For uploads, OAuth2 client secrets are needed (API key alone cannot upload)
    client_secrets = os.environ.get("YOUTUBE_CLIENT_SECRETS_FILE", "")

    if not api_key and not client_secrets:
        print(json.dumps({"success": False, "error": "YOUTUBE_API_KEY or YOUTUBE_CLIENT_SECRETS_FILE not set"}))
        sys.exit(1)

    if not os.path.exists(args.video):
        print(json.dumps({"success": False, "error": f"Video not found: {args.video}"}))
        sys.exit(1)

    tags = [t.strip() for t in args.tags.split(",") if t.strip()]

    try:
        from googleapiclient.discovery import build
        from googleapiclient.http import MediaFileUpload
        from google.oauth2.credentials import Credentials

        creds_json = os.environ.get("YOUTUBE_OAUTH_CREDENTIALS", "")
        if not creds_json:
            print(json.dumps({"success": False, "error": "YOUTUBE_OAUTH_CREDENTIALS not set"}))
            sys.exit(1)

        import json as _json
        creds_data = _json.loads(creds_json)
        creds = Credentials(
            token=creds_data.get("token"),
            refresh_token=creds_data.get("refresh_token"),
            token_uri="https://oauth2.googleapis.com/token",
            client_id=creds_data.get("client_id"),
            client_secret=creds_data.get("client_secret"),
        )

        youtube = build("youtube", "v3", credentials=creds)

        body = {
            "snippet": {
                "title":       args.title[:100],
                "description": args.description[:5000],
                "tags":        tags[:500],
                "categoryId":  "22",  # People & Blogs
            },
            "status": {
                "privacyStatus": "public",
            },
        }

        media = MediaFileUpload(args.video, chunksize=-1, resumable=True)
        req   = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

        response = None
        while response is None:
            _, response = req.next_chunk()

        video_id = response.get("id", "")
        print(json.dumps({
            "success":  True,
            "video_id": video_id,
            "url":      f"https://www.youtube.com/watch?v={video_id}",
        }))

    except ImportError:
        print(json.dumps({"success": False, "error": "google-api-python-client not installed. Run: pip install google-api-python-client"}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
