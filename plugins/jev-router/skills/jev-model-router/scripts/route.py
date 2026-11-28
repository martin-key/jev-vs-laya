#!/usr/bin/env python3
"""Pick the Claude model for a request with one System One decision call.

Sends the request to Jev (TypeSafe's hosted API) or Laya (self-hosted
laya-serve, or any endpoint that speaks the same protocol) and maps the
typed answers to a Claude model tier. Standard library only.

    export TYPESAFE_API_KEY=...            # Jev
    python3 route.py "Refactor this service to use dependency injection"

    export SYSTEMONE_URL=http://localhost:8000/v1/systemone   # Laya
    echo "What's the capital of France?" | python3 route.py

Prints one JSON object: the chosen tier and model id, the reasons, and the
raw answers, so the caller can log or override the decision.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from urllib.parse import urlparse

JEV_URL = "https://api.typesafe.ai/v1/systemone"
JEV_HOST = "api.typesafe.ai"

# Tier -> Claude model id. Override with CLAUDE_MODEL_SMALL / _MEDIUM / _LARGE.
MODELS = {
    "small": os.environ.get("CLAUDE_MODEL_SMALL", "claude-haiku-5-5"),
    "medium": os.environ.get("CLAUDE_MODEL_MEDIUM", "claude-sonnet-5-5"),
    "large": os.environ.get("CLAUDE_MODEL_LARGE", "claude-opus-5-5"),
}
TIERS = ["small", "medium", "large"]

# The same four questions as laya.router_questions(), so Jev and Laya are
# asked exactly the same thing. `request` refers to the key in the state.
QUESTIONS = {
    "difficulty": {
        "type": "score",
        "instructions": "How hard is `request` for a language model?",
        "criteria": [
            "trivial: a lookup or one-liner",
            "easy: short answer, no reasoning",
            "moderate: several steps",
            "hard: long multi-step reasoning or specialist knowledge",
        ],
    },
    "domain": {
        "type": "choice",
        "instructions": "What domain does `request` belong to?",
        "criteria": {
            "code": "software engineering, programming, refactoring, architecture, debugging",
            "math_or_logic": "mathematics, logic puzzles, proofs, complex calculation",
            "writing": "creative writing, essays, emails, blog posts, copywriting",
            "factual_lookup": "facts, definitions, trivia, history",
            "data_analysis": "statistics, SQL, data manipulation, metrics",
            "chitchat": "casual conversation, greetings, small talk",
        },
    },
    "needs_tools": {
        "type": "noul",
        "instructions": "Does answering `request` require external tools, search or private data?",
    },
    "is_sensitive": {
        "type": "noul",
        "instructions": "Does `request` involve money, legal, medical or safety consequences?",
    },
}


def ask(url: str, key: str | None, model: str | None, request: str, timeout: float) -> dict:
    body: dict = {"state": {"request": request}, "questions": QUESTIONS}
    if model:
        body["model"] = model
    headers = {"content-type": "application/json"}
    if key:
        headers["authorization"] = f"Bearer {key}"
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.load(resp)


def decide(answers: dict, min_confidence: float, min_answer_confidence: float) -> tuple[str, list[str]]:
    reasons: list[str] = []
    diff = answers.get("difficulty", {})
    score = float(diff.get("score", 1.5))
    domain = answers.get("domain", {}).get("choice", "")
    sensitive = float(answers.get("is_sensitive", {}).get("noul", 0.0))

    if score < 1.0:
        tier = 0
    elif score < 2.0:
        tier = 1
    else:
        tier = 2
    reasons.append(f"difficulty {score:.2f} of 3 -> {TIERS[tier]}")

    if domain in ("code", "math_or_logic") and score >= 1.5 and tier < 2:
        tier += 1
        reasons.append(f"{domain} with real reasoning -> up one tier")

    if sensitive >= 0.5 and tier < 1:
        tier = 1
        reasons.append(f"sensitive (p={sensitive:.2f}) -> at least medium")

    # Unsure answers fail safe towards the stronger model. The two engines
    # report confidence differently, so each gets its own threshold:
    # Laya: answer_confidence = max(p), plus low_confidence when the server
    #       was given min_confidence. Its `confidence` is 1 - normalised
    #       entropy and is not meant for gating.
    # Jev:  confidence from 0 to 1 on the selected answer.
    if "answer_confidence" in diff:
        unsure = bool(diff.get("low_confidence")) or float(diff["answer_confidence"]) < min_answer_confidence
    else:
        unsure = float(diff.get("confidence", 1.0)) < min_confidence
    if unsure and tier < 2:
        tier += 1
        reasons.append("decision model unsure about difficulty -> up one tier")

    return TIERS[tier], reasons


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("request", nargs="?", help="the user request (reads stdin when omitted)")
    p.add_argument("--url", default=os.environ.get("SYSTEMONE_URL", JEV_URL))
    p.add_argument("--model", default=os.environ.get("SYSTEMONE_MODEL"), help="decision model, e.g. jev-latest")
    p.add_argument("--min-confidence", type=float, default=0.35, help="Jev: escalate below this confidence")
    p.add_argument(
        "--min-answer-confidence",
        type=float,
        default=0.5,
        help="Laya: escalate below this answer_confidence (fit it on your own traffic)",
    )
    p.add_argument("--timeout", type=float, default=10.0)
    args = p.parse_args()

    request = args.request if args.request is not None else sys.stdin.read()
    request = request.strip()
    if not request:
        p.error("empty request")

    # Only send the TypeSafe key to TypeSafe itself, over https.
    parsed = urlparse(args.url)
    is_jev = parsed.scheme == "https" and parsed.hostname == JEV_HOST
    key = os.environ.get("TYPESAFE_API_KEY") if is_jev else os.environ.get("LAYA_API_KEY")
    model = args.model or ("jev-latest" if is_jev else None)
    if is_jev and not key:
        print(json.dumps({"error": "TYPESAFE_API_KEY is not set", "fallback": MODELS["medium"]}))
        return 2

    try:
        out = ask(args.url, key, model, request, args.timeout)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
        # Never block the user on the router: fall back to the middle tier.
        detail = e.read().decode(errors="replace")[:300] if isinstance(e, urllib.error.HTTPError) else str(e)
        print(json.dumps({"error": detail, "fallback": MODELS["medium"]}))
        return 1

    answers = out.get("answers", {})
    tier, reasons = decide(answers, args.min_confidence, args.min_answer_confidence)
    print(
        json.dumps(
            {
                "tier": tier,
                "model": MODELS[tier],
                "reasons": reasons,
                "needs_tools": answers.get("needs_tools", {}).get("noul"),
                "domain": answers.get("domain", {}).get("choice"),
                "decision_model": out.get("model"),
                "usage": out.get("usage"),
                "answers": answers,
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
