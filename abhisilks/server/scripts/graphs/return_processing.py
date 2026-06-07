#!/usr/bin/env python3
"""
return_processing.py — langgraph state machine for return processing.

States: received → video_analysed → fraud_checked → owner_review → decision_made → customer_notified
Input: { "returnRequest": "<returnId>" }
Output: JSON { finalStatus, customerMessage, state }

Requires: pip install langgraph langchain-ollama
"""

import json
import os
import sys
from typing import TypedDict


class ReturnState(TypedDict):
    return_id: str
    state: str
    video_analysis: dict
    fraud_score: int
    owner_decision: str
    customer_message: str
    error: str


def run(inputs: dict) -> dict:
    return_id = inputs.get("returnRequest", "")

    try:
        from langgraph.graph import StateGraph, END
        from langchain_community.llms import Ollama

        llm = Ollama(
            model=os.environ.get("REASON_MODEL", "deepseek-r1:7b"),
            base_url=os.environ.get("OLLAMA_URL", "http://localhost:11434"),
        )

        def receive_return(state: ReturnState) -> ReturnState:
            return {**state, "state": "video_analysed", "video_analysis": {"received": True}}

        def check_fraud(state: ReturnState) -> ReturnState:
            return {**state, "state": "fraud_checked", "fraud_score": 0}

        def prepare_owner_review(state: ReturnState) -> ReturnState:
            return {**state, "state": "owner_review"}

        def notify_customer(state: ReturnState) -> ReturnState:
            decision = state.get("owner_decision", "pending")
            if decision == "approved":
                msg = "Your return has been approved. Refund will be processed in 5-7 business days."
            elif decision == "rejected":
                msg = "After careful review, we are unable to process this return. Please contact us for more details."
            else:
                msg = "Your return request is under review. We will update you within 24 hours."
            return {**state, "state": "customer_notified", "customer_message": msg}

        graph = StateGraph(ReturnState)
        graph.add_node("receive",      receive_return)
        graph.add_node("check_fraud",  check_fraud)
        graph.add_node("owner_review", prepare_owner_review)
        graph.add_node("notify",       notify_customer)

        graph.set_entry_point("receive")
        graph.add_edge("receive",      "check_fraud")
        graph.add_edge("check_fraud",  "owner_review")
        graph.add_edge("owner_review", "notify")
        graph.add_edge("notify",       END)

        app = graph.compile()
        result = app.invoke({
            "return_id":       return_id,
            "state":           "received",
            "video_analysis":  {},
            "fraud_score":     0,
            "owner_decision":  "pending",
            "customer_message": "",
            "error":           "",
        })

        return {
            "finalStatus":     result.get("state", "owner_review"),
            "customerMessage": result.get("customer_message", ""),
            "fraudScore":      result.get("fraud_score", 0),
        }

    except ImportError as e:
        return {
            "finalStatus":     "owner_review",
            "customerMessage": "Your return is under review.",
            "fraudScore":      0,
            "error":           f"langgraph not installed: {e}",
        }
    except Exception as e:
        return {
            "finalStatus":     "owner_review",
            "customerMessage": "Your return is under review.",
            "fraudScore":      0,
            "error":           str(e),
        }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No inputs"}))
        sys.exit(1)
    inputs = json.loads(sys.argv[1])
    print(json.dumps(run(inputs)))
