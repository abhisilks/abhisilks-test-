#!/usr/bin/env python3
"""
complaint_crew.py — crewAI multi-agent complaint resolution.
Agents: researcher → resolver → communicator

Usage: python complaint_crew.py '{"complaint": "...", "orderId": "...", "customerId": "..."}'
Output: JSON { resolution, customerMessage, actionRequired }

Requires: pip install crewai langchain-ollama
"""

import json
import os
import sys


def run(inputs: dict) -> dict:
    complaint  = inputs.get("complaint", "")
    order_id   = inputs.get("orderId",   "")
    customer_id= inputs.get("customerId","")

    try:
        from crewai import Agent, Task, Crew, Process
        from langchain_community.llms import Ollama

        llm = Ollama(
            model=os.environ.get("REASON_MODEL", "deepseek-r1:7b"),
            base_url=os.environ.get("OLLAMA_URL", "http://localhost:11434"),
        )

        researcher = Agent(
            role="Customer Complaint Researcher",
            goal="Understand the root cause of the customer complaint",
            backstory="Expert at analysing customer feedback and identifying the real problem",
            llm=llm,
            verbose=False,
            allow_delegation=False,
        )

        resolver = Agent(
            role="Resolution Specialist",
            goal="Find the best resolution for the customer complaint",
            backstory="Expert at finding fair, practical solutions for e-commerce issues",
            llm=llm,
            verbose=False,
            allow_delegation=False,
        )

        communicator = Agent(
            role="Customer Communication Specialist",
            goal="Draft a warm, professional response to the customer",
            backstory="Expert at writing empathetic, helpful customer service messages in Indian context",
            llm=llm,
            verbose=False,
            allow_delegation=False,
        )

        research_task = Task(
            description=f"Analyse this complaint for order {order_id}: '{complaint}'. Identify root cause, impact, and urgency.",
            expected_output="Root cause analysis: cause, impact level (low/medium/high), and whether it needs immediate action",
            agent=researcher,
        )

        resolution_task = Task(
            description="Based on the research, determine the best resolution. Consider refund, replacement, coupon, or apology.",
            expected_output="Resolution plan: action (refund/replacement/coupon/apology), amount if applicable, timeline",
            agent=resolver,
            context=[research_task],
        )

        communication_task = Task(
            description="Draft a customer-facing message implementing the resolution. Be warm, apologetic, specific. Max 200 words.",
            expected_output="Customer message in English. Mention specific resolution clearly.",
            agent=communicator,
            context=[research_task, resolution_task],
        )

        crew = Crew(
            agents=[researcher, resolver, communicator],
            tasks=[research_task, resolution_task, communication_task],
            process=Process.sequential,
            verbose=False,
        )

        result = crew.kickoff()

        return {
            "resolution":      str(resolution_task.output or "Review required"),
            "customerMessage": str(result),
            "actionRequired":  "refund" in str(result).lower() or "replace" in str(result).lower(),
        }

    except ImportError as e:
        # Graceful fallback without crewAI
        return {
            "resolution":      f"Complaint received for order {order_id}. Manual review required.",
            "customerMessage": f"We have received your concern regarding your order. Our team will review and respond within 24 hours.",
            "actionRequired":  True,
            "error":           f"crewAI not installed: {e}",
        }
    except Exception as e:
        return {
            "resolution":      "Error in crew processing",
            "customerMessage": "We have received your complaint and will respond shortly.",
            "actionRequired":  True,
            "error":           str(e),
        }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No inputs provided"}))
        sys.exit(1)
    inputs = json.loads(sys.argv[1])
    print(json.dumps(run(inputs)))
