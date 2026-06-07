# Google Colab Setup for AbhiSilks GPU Tasks

## What Colab Does

Colab runs GPU-intensive tasks in batches.
It polls your backend for queued jobs, processes them, and returns results.
The backend queues jobs automatically when features like content_pipeline,
virtual_ambassador, fraud_detection, virtual_tryon, or nemo_finetuning are unlocked.

## Setup Steps

### Step 1: Create Colab Notebook

Go to colab.research.google.com  
Create a new notebook.

### Step 2: Paste this code in the first cell

```python
# AbhiSilks GPU Worker
# Run this notebook when you need GPU processing

import requests
import json
import time
import os

BACKEND_URL = "https://your-render-url.onrender.com"
COLAB_API_KEY = "your_colab_api_key_from_env"
POLL_INTERVAL = 30  # seconds between job checks

def get_next_job():
    r = requests.get(
        f"{BACKEND_URL}/api/v1/colab/next-job",
        headers={"x-colab-api-key": COLAB_API_KEY}
    )
    return r.json().get("job")

def complete_job(job_id, output):
    requests.post(
        f"{BACKEND_URL}/api/v1/colab/complete-job",
        headers={"x-colab-api-key": COLAB_API_KEY},
        json={"jobId": job_id, "output": output}
    )

def fail_job(job_id, error):
    requests.post(
        f"{BACKEND_URL}/api/v1/colab/fail-job",
        headers={"x-colab-api-key": COLAB_API_KEY},
        json={"jobId": job_id, "error": str(error)}
    )

def process_job(job):
    job_type = job["jobType"]
    job_id = job["_id"]
    input_data = job["input"]

    print(f"Processing: {job_type} (ID: {job_id})")

    if job_type == "reel_generation":
        output = generate_reel(input_data)
    elif job_type == "ambassador_photo":
        output = generate_ambassador(input_data)
    elif job_type == "fraud_analysis":
        output = analyze_fraud(input_data)
    elif job_type == "virtual_tryon":
        output = generate_tryon(input_data)
    elif job_type == "image_generation":
        output = generate_image(input_data)
    else:
        raise ValueError(f"Unknown job type: {job_type}")

    return output

# Main polling loop
print("AbhiSilks GPU Worker started")
print(f"Polling every {POLL_INTERVAL} seconds...")

job = None
while True:
    try:
        job = get_next_job()
        if job:
            output = process_job(job)
            complete_job(job["_id"], output)
            print(f"Completed: {job['jobType']}")
            job = None
        else:
            print("No jobs queued. Waiting...")
            time.sleep(POLL_INTERVAL)
    except Exception as e:
        if job:
            fail_job(job["_id"], str(e))
            job = None
        print(f"Error: {e}")
        time.sleep(10)
```

### Step 3: Install models in separate cells

Each job type has its own cell with model setup.
Only install what you need for the current batch.

**For reel_generation (content_pipeline feature):**
```python
# Install ArcReel dependencies
!pip install diffusers transformers accelerate
# Add your reel generation logic in generate_reel(input_data)
```

**For ambassador_photo (virtual_ambassador feature):**
```python
# Install SD-Forge + IP-Adapter
!pip install diffusers transformers
# Add your ambassador generation logic in generate_ambassador(input_data)
```

**For fraud_analysis (fraud_detection feature):**
```python
# Install MiniCPM-V + YOLO
!pip install ultralytics
# Add your fraud analysis logic in analyze_fraud(input_data)
```

**For virtual_tryon (virtual_tryon feature):**
```python
# Install TRELLIS + SD-Forge
!pip install diffusers
# Add your try-on generation logic in generate_tryon(input_data)
```

### Step 4: Set environment variables

In Colab: click the key icon (Secrets panel on the left)  
Add these secrets:
- `BACKEND_URL` — your Render backend URL (e.g. https://abhisilks-api.onrender.com)
- `COLAB_API_KEY` — the value from your server's `COLAB_API_KEY` env variable

Then update the first cell to read from secrets:
```python
from google.colab import userdata
BACKEND_URL = userdata.get('BACKEND_URL')
COLAB_API_KEY = userdata.get('COLAB_API_KEY')
```

### Step 5: Run when needed

1. Open the notebook
2. Run all cells (Runtime → Run all)
3. The notebook polls for jobs automatically
4. Close/stop when queue is empty (check `/owner/system` → Colab Queue)

## Job Types and When to Run

| Job Type | Feature Required | When to Run |
|---|---|---|
| `reel_generation` | content_pipeline | When new products added |
| `ambassador_photo` | virtual_ambassador | Monthly batch |
| `fraud_analysis` | fraud_detection | When return requests come in |
| `virtual_tryon` | virtual_tryon | On-demand customer requests |
| `nemo_training` | nemo_finetuning | Quarterly only |
| `image_generation` | (always available) | Any time |

## Checking Queue Status

Owner dashboard: `/owner/system` → Colab GPU Queue section  
API: `GET /api/v1/colab/queue-status` (requires owner auth)

## Security Notes

- The `COLAB_API_KEY` is a shared secret between your server and Colab notebooks
- Never commit it to git
- Rotate it from `.env` if a notebook is compromised
- The key only grants access to job polling endpoints — not to owner data
