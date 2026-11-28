# jev-router: a Claude skill that routes requests with Jev or Laya

The `jev-model-router` skill lets Claude ask a System One decision model (Jev from TypeSafe, or
open-source Laya) which Claude model should handle a request: Haiku, Sonnet or Opus. One call,
four typed questions, a JSON answer with the pick and the reasons.

## Install

**Claude Code, as a plugin (recommended)**

```bash
claude plugin marketplace add martin-key/jev-vs-laya
claude plugin install jev-router@jev-vs-laya
```

**Claude Code, as a plain skill**

```bash
git clone https://github.com/martin-key/jev-vs-laya
mkdir -p ~/.claude/skills
cp -r jev-vs-laya/plugins/jev-router/skills/jev-model-router ~/.claude/skills/
```

Use `.claude/skills/` inside a project instead of `~/.claude/skills/` to share it with that repo.

**Claude apps (claude.ai, desktop)**

Zip the skill folder and upload it under Settings, Capabilities, Skills:

```bash
cd jev-vs-laya/plugins/jev-router/skills && zip -r jev-model-router.zip jev-model-router
```

## Configure

Set one engine before you ask Claude to route:

```bash
export TYPESAFE_API_KEY=...                                  # Jev, https://console.typesafe.ai/keys
# or
export SYSTEMONE_URL=http://localhost:8000/v1/systemone      # Laya via laya-serve
```

Then ask Claude something like "Which Claude model should handle this prompt?" or
"Route these 50 tickets to the cheapest model that can answer each one".

## Run the router yourself

```bash
python3 skills/jev-model-router/scripts/route.py "Prove that the square root of 2 is irrational"
```

Python 3.9+, standard library only. See [SKILL.md](skills/jev-model-router/SKILL.md) for the
questions and the mapping.
