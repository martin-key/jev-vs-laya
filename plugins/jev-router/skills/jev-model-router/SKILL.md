---
name: jev-model-router
description: Use a System One decision model (Jev from TypeSafe, or self-hosted Laya) to pick which Claude model should handle a request, in one cheap call of about 0.1 to 0.5 seconds. Use when the user asks to route a prompt or a batch of prompts to Haiku, Sonnet or Opus, to pick the cheapest model that can do a task, or to add model routing to an app or agent.
---

# Route requests to the right Claude model with Jev or Laya

Jev and Laya are **decision models** ("System One" models). They do not write text. You send a
`state` and typed `questions`, and you get back typed answers with probabilities in one forward
pass: a `choice` from a set of options, a `score` on a rubric, or a `noul` probability that a
statement is true. That makes them a fast, cheap router in front of a generative model.

This skill asks four questions about a request (how hard it is, what domain it is in, whether
it needs tools, whether it is sensitive) and maps the answers to a Claude model tier.

## When to use it

- The user wants to decide which Claude model to run for a prompt, a queue of prompts, or every
  request in an app.
- The user wants to cut cost by sending easy work to a small model, without hurting hard work.
- Do **not** use it to answer the request itself. The decision model only classifies.

## Setup

Pick one engine:

| Engine                          | What to set                                                             | Notes                                                                                             |
| ------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Jev (hosted, TypeSafe)          | `TYPESAFE_API_KEY` from https://console.typesafe.ai/keys                | $0.042 per 1M input tokens, output free. Model `jev-latest`.                                      |
| Laya (open source, self-hosted) | `SYSTEMONE_URL=http://localhost:8000/v1/systemone`                      | `pip install "laya[serve]"` then `laya-serve`. Set `LAYA_API_KEY` only if the server requires it. |
| Laya (hosted)                   | `SYSTEMONE_URL=https://api.laya-ai.com/v1/systemone` and `LAYA_API_KEY` | Same request format as Jev.                                                                       |

The tier-to-model map defaults to `claude-haiku-5-5`, `claude-sonnet-5-5` and `claude-opus-5-5`.
Override it with `CLAUDE_MODEL_SMALL`, `CLAUDE_MODEL_MEDIUM` and `CLAUDE_MODEL_LARGE` when the
user's account uses other model ids.

## Steps

1. Check which engine is configured (`TYPESAFE_API_KEY` or `SYSTEMONE_URL`). If neither is set,
   ask the user which one to use and point them at the Setup table. Never print a key.
2. Run the router on the request text. The script is in this skill's folder:

   ```bash
   python3 scripts/route.py "Refactor this service to use dependency injection"
   # or, for long text:
   cat prompt.txt | python3 scripts/route.py
   ```

3. Read the JSON it prints. `model` is the pick, `reasons` says why, `answers` holds the raw
   decision so the user can audit it. Exit code 1 or 2 means the router failed; use the
   `fallback` model (the middle tier) and say the router was unavailable.
4. Act on the pick: tell the user which model and why in one line, or, when building an app,
   pass `model` to the Claude API call. For a batch, run the script per request and summarise
   how many went to each tier.

## How the decision is made

`scripts/route.py` sends one request with the same four questions as Laya's built-in
`laya.router_questions()` preset, so Jev and Laya are asked exactly the same thing:

```json
{
  "model": "jev-latest",
  "state": { "request": "<the user's request>" },
  "questions": {
    "difficulty": {
      "type": "score",
      "instructions": "How hard is `request` for a language model?",
      "criteria": [
        "trivial: a lookup or one-liner",
        "easy: short answer, no reasoning",
        "moderate: several steps",
        "hard: long multi-step reasoning or specialist knowledge"
      ]
    },
    "domain": {
      "type": "choice",
      "instructions": "What domain does `request` belong to?",
      "criteria": {
        "code": "...",
        "math_or_logic": "...",
        "writing": "...",
        "factual_lookup": "...",
        "data_analysis": "...",
        "chitchat": "..."
      }
    },
    "needs_tools": {
      "type": "noul",
      "instructions": "Does answering `request` require external tools, search or private data?"
    },
    "is_sensitive": {
      "type": "noul",
      "instructions": "Does `request` involve money, legal, medical or safety consequences?"
    }
  }
}
```

Mapping (all in `decide()` in the script, easy to tune):

- `difficulty.score` (0 to 3): below 1.0 is **small**, below 2.0 is **medium**, otherwise **large**.
- `code` or `math_or_logic` with a score of 1.5 or more moves up one tier.
- `is_sensitive` at 0.5 or more never goes below **medium**.
- When the decision model is unsure it moves up one tier, so uncertainty fails safe towards the
  stronger model. On Jev that is `confidence` under 0.35 (`--min-confidence`). On Laya it is
  `answer_confidence` under 0.5 (`--min-answer-confidence`), or `low_confidence` when the server
  sets one. Laya's own `confidence` measures entropy and is not used for gating.
- The TypeSafe key is only sent when the URL's host is exactly `api.typesafe.ai` over https.
- `needs_tools` is reported but does not change the tier. Use it to decide whether to give the
  chosen model tools.

## Getting good decisions

- Ask one snap judgment per question, the kind a knowledgeable person makes in a second. Split
  a complex judgment into several questions and combine them in code, as above.
- Put every question in the same request: they run in parallel and cost the same input once.
- Refer to parts of a structured state with backtick paths, such as `` `request` ``.
- Add an `other` option to a `choice` question when the listed options may not cover the input.
- Laya's `confidence` is not computed the same way as Jev's, so a threshold tuned on one does not
  transfer. On Laya, gate on `answer_confidence`. Validate any threshold on the user's
  own traffic before relying on it.
- On Laya, avoid `yes`/`no` or `true`/`false` as `choice` option names, and keep a choice
  question to about 20 short options (Jev takes up to 255).

## Sources

- TypeSafe docs: https://docs.typesafe.ai/introduction/quickstart.md and https://docs.typesafe.ai/api/system-one.md
- Jev launch post and pricing: https://typesafe.ai/blog/introducing-system-one-models-and-jev
- Laya: https://github.com/NandhaKishorM/laya (Apache-2.0), `router_questions()` in `laya/presets.py`
