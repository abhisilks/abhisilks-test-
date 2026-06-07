#!/usr/bin/env python3
"""
fraud_investigation_crew.py — crewAI fraud investigation for returns.
Agents: video_analyst → pattern_detector → decision_maker

Usage: python fraud_investigation_crew.py '{"videoUrl": "...", "orderId": "...", "fraudScore": 75}'
Output: JSON { recommendation, confidence, evidence }

Requires: pip install crewai langchain-ollama
"""

import json
import os
import sys


def run(inputs: dict) -> dict:
    video_url   = inputs.get("videoUrl",   "")
    order_id    = inputs.get("orderId",    "")
    fraud_score = inputs.get("fraudScore", 0)

    try:
        from crewai import Agent, Task, Crew, Process
        from langchain_community.llms import Ollama

        llm = Ollama(
            model=os.environ.get("REASON_MODEL", "deepseek-r1:7b"),
            base_url=os.environ.get("OLLAMA_URL", "http://localhost:11434"),
        )

        analyst = Agent(
            role="Video Fraud Analyst",
            goal="Analyse the unboxing video for signs of fraud or tampering",
            backstory="Expert at identifying genuine vs fraudulent return videos in e-commerce",
            llm=llm, verbose=False, allow_delegation=False,
        )

        detector = Agent(
            role="Fraud Pattern Detector",
            goal="Identify fraud patterns based on video analysis and historical data",
            backstory="Expert at recognising return fraud patterns in saree/textile e-commerce",
            llm=llm, verbose=False, allow_delegation=False,
        )

        decision_maker = Agent(
            role="Return Decision Advisor",
            goal="Provide a recommendation for the owner to make the final decision",
            backstory="Provides balanced, evidence-based recommendations. The owner always makes the final call.",
            llm=llm, verbose=False, allow_delegation=False,
        )

        analysis_task = Task(
            description=f"Analyse return fraud for order {order_id}. Current AI fraud score: {fraud_score}/100. Video: {video_url or 'not provided'}. What patterns suggest fraud or legitimacy?",
            expected_output="List of observations: what looks genuine, what looks suspicious",
            agent=analyst,
        )

        pattern_task = Task(
            description="Based on the analysis, identify specific fraud patterns if any. Consider: product substitution, damage staging, different product, packaging tampering.",
            expected_output="Fraud patterns identified (or none). Confidence level: low/medium/high.",
            agent=detector,
            context=[analysis_task],
        )

        decision_task = Task(
            description="Provide a recommendation for the owner. Remember: the owner always makes the final decision — this is advisory only.",
            expected_output="Recommendation: approve/reject/investigate_further. Supporting evidence. Confidence: 0-100.",
            agent=decision_maker,
            context=[analysis_task, pattern_task],
        )

        crew = Crew(
            agents=[analyst, detector, decision_maker],
            tasks=[analysis_task, pattern_task, decision_task],
            process=Process.sequential,
            verbose=False,
        )

        result = crew.kickoff()
        rec_str = str(result).lower()
        recommendation = "investigate_further"
        if "approve" in rec_str and "reject" not in rec_str:
            recommendation = "approve"
        elif "reject" in rec_str:
            recommendation = "reject"

        return {
            "recommendation": recommendation,
            "confidence":     fraud_score,
            "evidence":       str(result),
        }

    except ImportError as e:
        return {
            "recommendation": "investigate_further",
            "confidence":     fraud_score,
            "evidence":       f"crewAI analysis unavailable ({e}). Use AI fraud score {fraud_score}/100.",
            "error":          str(e),
        }
    except Exception as e:
        return {
            "recommendation": "investigate_further",
            "confidence":     0,
            "evidence":       f"Error: {e}",
            "error":          str(e),
        }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No inputs provided"}))
        sys.exit(1)
    inputs = json.loads(sys.argv[1])
    print(json.dumps(run(inputs)))
