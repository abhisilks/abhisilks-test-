#!/usr/bin/env python3
"""
content_crew.py — crewAI content creation for social media.
Agents: researcher → scriptwriter → caption_writer

Usage: python content_crew.py '{"productId": "...", "weaverId": "...", "platform": "instagram"}'
Output: JSON { script, captions: {en, hi, te}, hashtags }

Requires: pip install crewai langchain-ollama
"""

import json
import os
import sys


def run(inputs: dict) -> dict:
    product_id = inputs.get("productId", "")
    weaver_id  = inputs.get("weaverId",  "")
    platform   = inputs.get("platform",  "instagram")

    try:
        from crewai import Agent, Task, Crew, Process
        from langchain_community.llms import Ollama

        llm = Ollama(
            model=os.environ.get("AGENT_MODEL", "glm4"),
            base_url=os.environ.get("OLLAMA_URL", "http://localhost:11434"),
        )

        researcher = Agent(
            role="Content Research Specialist",
            goal="Research the product and weaver story for compelling content",
            backstory="Expert at crafting narratives around Indian handloom heritage",
            llm=llm, verbose=False, allow_delegation=False,
        )

        scriptwriter = Agent(
            role="Video Script Writer",
            goal="Write an engaging short video script for silk saree promotion",
            backstory="Expert at writing compelling short-form video scripts for Indian fashion brands",
            llm=llm, verbose=False, allow_delegation=False,
        )

        caption_writer = Agent(
            role="Social Media Caption Writer",
            goal="Write captions in English, Hindi, and Telugu",
            backstory="Expert at writing engaging social media captions in multiple Indian languages",
            llm=llm, verbose=False, allow_delegation=False,
        )

        research_task = Task(
            description=f"Research content for product ID {product_id} and weaver ID {weaver_id}. Platform: {platform}. What makes this saree and weaver special?",
            expected_output="Key selling points, weaver story highlights, unique features",
            agent=researcher,
        )

        script_task = Task(
            description=f"Write a 30-second {platform} video script. Structure: Hook (3s) → Story (20s) → CTA (7s). Brand: AbhiSilks. Tone: warm, authentic.",
            expected_output="Full video script with [VISUAL] and [VOICE] cues",
            agent=scriptwriter,
            context=[research_task],
        )

        caption_task = Task(
            description="Write captions in English, Hindi, and Telugu. Include 5 relevant hashtags. Keep under 200 chars each. Start with an emoji.",
            expected_output="JSON with keys: en, hi, te (captions), hashtags (list of 5)",
            agent=caption_writer,
            context=[research_task, script_task],
        )

        crew = Crew(
            agents=[researcher, scriptwriter, caption_writer],
            tasks=[research_task, script_task, caption_task],
            process=Process.sequential,
            verbose=False,
        )

        result     = crew.kickoff()
        script_out = str(script_task.output or "")
        caption_out= str(result)

        # Try to parse captions JSON from output
        captions = {"en": "", "hi": "", "te": ""}
        try:
            import re
            m = re.search(r'\{[^{}]*"en"[^{}]*\}', caption_out, re.DOTALL)
            if m:
                captions = json.loads(m.group())
        except Exception:
            captions["en"] = caption_out[:200]

        return {
            "script":   script_out,
            "captions": captions,
            "hashtags": ["#AbhiSilks", "#HandloomSaree", "#SilkSaree", "#IndianFashion", "#GITagged"],
        }

    except ImportError as e:
        return {
            "script":   f"Product {product_id} video script — coming soon",
            "captions": {"en": "✨ Handcrafted silk saree by our master weavers. Shop now at abhisilks.com 🌸", "hi": "", "te": ""},
            "hashtags": ["#AbhiSilks", "#HandloomSaree", "#SilkSaree", "#IndianFashion", "#GITagged"],
            "error":    str(e),
        }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No inputs provided"}))
        sys.exit(1)
    inputs = json.loads(sys.argv[1])
    print(json.dumps(run(inputs)))
