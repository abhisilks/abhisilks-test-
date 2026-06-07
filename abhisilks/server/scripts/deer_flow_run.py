#!/usr/bin/env python3
"""
deer_flow_run.py
AbhiSilks wrapper for deer-flow research agent skills.
Usage: python deer_flow_run.py --skill saree-research --input '{"query":"Kanjivaram"}'
Output: JSON result from deer-flow skill
Skills: saree-research, caption-writer, weaver-story, competitor-intel
"""

import sys
import json
import argparse
import os
import asyncio

DEER_FLOW_DIR = os.path.join(os.path.dirname(__file__), "../../repos/deer-flow")

SKILL_CONFIGS = {
    "saree-research": {
        "task_template": "Research the following saree topic and provide detailed information: {query}. Include weaving technique, origin, price range, and occasions.",
    },
    "caption-writer": {
        "task_template": "Write 3 engaging Instagram captions for this saree product: {product_info}. Include relevant hashtags. Format as JSON array.",
    },
    "weaver-story": {
        "task_template": "Write a 60-second narration script for a short documentary about this weaver: {weaver_info}. Make it emotional and authentic. Include English, Hindi, and Telugu versions.",
    },
    "competitor-intel": {
        "task_template": "Research competitor saree brands and provide price intelligence for category: {category}. Focus on: Nalli, Kanjivaram Silks, Pothys, Sundari Silks.",
    },
}


async def run_deer_flow(skill_name, input_data, model_url):
    try:
        sys.path.insert(0, DEER_FLOW_DIR)

        config = SKILL_CONFIGS.get(skill_name)
        if not config:
            return {"error": f"Unknown skill: {skill_name}. Available: {list(SKILL_CONFIGS.keys())}"}

        task = config["task_template"].format(**input_data)

        # Try deer-flow API approach
        from src.workflow import run_agent_workflow
        result = await run_agent_workflow(
            user_input=task,
            debug=False,
            max_plan_iterations=3,
            max_step_num=5,
        )
        return {"result": result, "skill": skill_name}

    except ImportError:
        # Fallback: call via HTTP if deer-flow running as service
        import aiohttp
        deer_url = os.environ.get("DEER_FLOW_URL", "http://localhost:8123")
        try:
            async with aiohttp.ClientSession() as session:
                payload = {"messages": [{"role": "user", "content": task}]}
                async with session.post(f"{deer_url}/api/chat/stream", json=payload, timeout=aiohttp.ClientTimeout(total=120)) as resp:
                    full = ""
                    async for line in resp.content:
                        full += line.decode("utf-8", errors="ignore")
            return {"result": full.strip(), "skill": skill_name}
        except Exception as e2:
            return {"error": f"deer-flow unavailable (tried import + HTTP): {e2}"}
    except Exception as e:
        return {"error": str(e), "skill": skill_name}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--skill", required=True)
    parser.add_argument("--input", default="{}")
    args = parser.parse_args()

    try:
        input_data = json.loads(args.input)
    except json.JSONDecodeError:
        input_data = {"query": args.input}

    model_url = os.environ.get("OLLAMA_URL", "http://localhost:11434")
    result = asyncio.run(run_deer_flow(args.skill, input_data, model_url))
    print(json.dumps(result))


if __name__ == "__main__":
    main()
