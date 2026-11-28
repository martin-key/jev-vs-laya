<div align="center">

# Jev vs Laya

**Watch two AI decision models compete, live, on three visual tasks, with a running cost counter for each.**

[![CI](https://github.com/martin-key/jev-vs-laya/actions/workflows/ci.yml/badge.svg)](https://github.com/martin-key/jev-vs-laya/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js 20.9+](https://img.shields.io/badge/node-%3E%3D20.9-brightgreen)](.nvmrc)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org)

Made by [encorp.ai](https://encorp.ai)

[Quick start](#quick-start) · [API keys](#api-keys) · [Run Laya locally](#run-laya-locally) · [How calls are routed](#how-calls-are-routed) · [Deploying](#deploying) · [Contributing](#contributing)

</div>

![Jev vs Laya home page](docs/screenshot.png)

<!-- TODO: add a short GIF of Snake or Glide running side by side, e.g. docs/demo.gif -->

---

Jev vs Laya is a frontend-only Next.js app that sends the same decisions to two
decision models and shows the results side by side. It needs no backend and no
account: bring your own keys, or run Laya on your own machine for free.

| Demo                    | What the models decide                                                                                                                            | Calls                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **Document classifier** | Is this a contract, an invoice or a support ticket, and which team (Legal, Finance, Customer Support, Engineering, Procurement) should handle it? | 1 call per document (two questions in one request) |
| **Snake**               | Up, down, left or right, on every step. Both engines play an identically seeded board.                                                            | 1 call per move                                    |
| **Glide**               | An original side-scroller: lift or coast through gaps between rock spires, every 0.12 s of game time.                                             | 1 call per 0.12 s of flight                        |

The games are turn-based: the world waits for each answer, so a faster API
plays faster. Pick **Turbo**, **Fast** or **Normal** to set a minimum time per
turn for demos.

### Features

- **Same input, side by side.** Both engines get identical requests and, in the games, identically seeded worlds.
- **Live cost counters** per engine, priced per token (Jev) or per call (Laya).
- **Latency and probabilities** for every answer, plus accuracy against labelled sample documents in the classifier.
- **Works without keys.** An engine with no key runs a clearly labelled local simulation, so you can try the UI first.
- **Keys never leave your browser** except to the endpoints you configure.
- **Static site.** `npm run build` produces plain files for any static host.

## Quick start

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/martin-key/jev-vs-laya.git
cd jev-vs-laya
npm ci
npm run dev
```

Open http://localhost:3000. Every demo works right away in simulation mode.
To use the real models, click **API keys** (see below) or
[run Laya locally](#run-laya-locally).

## API keys

Click **API keys** in the header and fill in either engine, or both.

| Engine             | What to enter                                                                        | Defaults (under **Advanced**)                             |
| ------------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| **Jev** (TypeSafe) | A TypeSafe API key from [console.typesafe.ai/keys](https://console.typesafe.ai/keys) | Base URL `https://api.typesafe.ai`, model `jev-latest`    |
| **Laya**           | A Laya API key, or no key for a [local Laya](#run-laya-locally)                      | Endpoint `https://api.laya-ai.com/v1/systemone`, no model |

Use **Test connection** to check each engine before running a demo.

Keys are saved in your browser's `localStorage` only (key
`jev-vs-laya:settings:v1`). They are sent only to the endpoints you configure,
or to the local dev proxy that forwards them (see
[How calls are routed](#how-calls-are-routed)). **Forget saved keys** removes
them.

An engine without a key runs a **local simulation**, marked "Simulated".
The exception is a [local Laya](#run-laya-locally): an `http://localhost` (or
private-network) endpoint is called for real even with no key. Simulated
answers come from a simple heuristic, not from either model.

## Pricing and the cost counters

Every call is metered in the browser and priced as follows:

| Model              | Price                                          | Source                                                                                                                                                                                                                      |
| ------------------ | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Jev** (TypeSafe) | $0.042 per 1M input tokens, output tokens free | [TypeSafe launch post](https://typesafe.ai/blog/introducing-system-one-models-and-jev) ("Input tokens: $0.042 / MTok … Output tokens: FREE"), also on [typesafe.ai](https://typesafe.ai/) as "$42 per billion input tokens" |
| **Laya**           | $0.05 per 1,000 calls                          | Flat per-call price for the hosted API                                                                                                                                                                                      |

Jev's token counts come from the `usage` field of each response. If a
provider omits `usage`, the app estimates about 4 characters per token. A
local Laya costs nothing to run, but the counter still applies the hosted
price so you can compare like for like. Prices live in
[`src/lib/pricing.ts`](src/lib/pricing.ts) if you need to change them.

## Run Laya locally

Laya is an open-weight model ([github.com/NandhaKishorM/laya](https://github.com/NandhaKishorM/laya),
Apache-2.0), and its Python package includes `laya-serve`, a server with the
same `/v1/systemone` API. You can run it on a laptop CPU and point the app at
it, with no key and no cost.

The app calls a local Laya straight from the browser, so the server must send
CORS headers. The stock `laya-serve` does not, so this repository includes
[`scripts/laya_cors.py`](scripts/laya_cors.py), which starts the same server
with CORS enabled for `http://localhost:3000`:

```bash
python3 -m venv .venv-laya && source .venv-laya/bin/activate
pip install torch --index-url https://download.pytorch.org/whl/cpu   # CPU-only PyTorch
pip install "laya[serve]"
LAYA_HOST=127.0.0.1 LAYA_DEVICE=cpu LAYA_MODELS=english python scripts/laya_cors.py
```

Then, in the app, open **API keys** and set Laya's **Endpoint URL** to
`http://localhost:8000/v1/systemone`, with no key.

The full guide, with Docker, other origins, the exact CORS headers and
troubleshooting, is in
**[docs/running-laya-locally.md](docs/running-laya-locally.md)**.

## How calls are routed

In our testing, the hosted Jev and Laya APIs block calls made straight from a
browser (CORS). The app handles that in one of three ways, depending on the
endpoint and how you run it:

| Endpoint                                                                                   | `npm run dev`                                                 | Static build (`npm run build`, any host)                               |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **Remote** (`https://…`, e.g. `api.typesafe.ai`)                                           | Through the built-in dev proxy, so CORS does not apply        | Straight from the browser. The endpoint must allow your site's origin. |
| **Local** (`http://localhost`, `127.0.0.1`, `*.local`, `10.*`, `172.16-31.*`, `192.168.*`) | Straight from the browser. The server must send CORS headers. | Straight from the browser. The server must allow your site's origin.   |

`http://` is accepted only for local and private-network hosts. Everything else
must be `https://`.

**The dev proxy.** `npm run dev` also serves a small proxy at `/api/proxy`. The
browser sends each call there with the real endpoint in an `x-proxy-target`
header, and the Next.js server forwards it. Only the `Authorization`,
`Content-Type` and `Accept` headers are passed on. It lives in
[`src/app/api/proxy/route.dev.ts`](src/app/api/proxy/route.dev.ts) and is never
part of the static build.

**On a static host** there is no proxy. To use the hosted APIs from a deployed
copy, point Jev's **Base URL** and Laya's **Endpoint URL** at something that
allows browser calls from your site, for example:

- a TypeSafe-compatible gateway such as Vercel AI Gateway
  (`https://ai-gateway.vercel.sh/typesafe`, with model `typesafe-ai/jev`),
- your own small CORS proxy (a serverless function that forwards
  `POST /v1/systemone` and adds `Access-Control-Allow-Origin` for your site), or
- a local Laya started with your site in `LAYA_CORS_ORIGINS`.

## API contract

Both engines are called with the TypeSafe "System One" request format
([docs](https://docs.typesafe.ai/introduction/quickstart.md)):

```http
POST {endpoint}
Authorization: Bearer <api key>
Content-Type: application/json

{
  "model": "jev-latest",
  "state": "Snake game on a 14x14 grid …",
  "questions": {
    "move": {
      "type": "choice",
      "instructions": "Pick the next move …",
      "criteria": { "up": "Move the head one cell up", "down": "…", "right": "…" }
    }
  }
}
```

- Jev's endpoint is `{baseUrl}/v1/systemone`.
- Laya's endpoint is the URL in settings. `model` is sent only if you set one.
- `Authorization` is omitted when no key is set (local endpoints only).

Responses are parsed leniently. The app accepts the TypeSafe shape
(`answers: { move: { choice, confidence, probabilities } }`) and the array
shape used by `/v1/decisions` gateways (`answers: [{ name, value, probabilities }]`).
See [`src/lib/engines/protocol.ts`](src/lib/engines/protocol.ts).

## Deploying

`npm run build` produces a fully static site in `out/` that any static host can
serve: Vercel, Netlify, Cloudflare Pages, GitHub Pages or S3.

```bash
npm run build      # writes out/
npm start          # serves out/ on http://localhost:3000 to check it
```

To serve from a sub-path, set `NEXT_PUBLIC_BASE_PATH`, for example
`NEXT_PUBLIC_BASE_PATH=/jev-vs-laya npm run build` for
`https://you.github.io/jev-vs-laya`.

Remember that a static deployment has no proxy. Read
[How calls are routed](#how-calls-are-routed) before sharing a deployed link,
or use `npm run dev` for live demos.

## Scripts

| Command                           | Description                          |
| --------------------------------- | ------------------------------------ |
| `npm run dev`                     | Start the dev server (with proxy)    |
| `npm run build`                   | Build the static site into `out/`    |
| `npm start`                       | Serve `out/` locally                 |
| `npm run lint`                    | ESLint                               |
| `npm run typecheck`               | TypeScript, no emit                  |
| `npm run format` / `format:check` | Prettier                             |
| `npm test`                        | Unit tests (Vitest)                  |
| `npm run check`                   | Everything CI runs, except the build |

## Project layout

```
src/
  app/                  Next.js routes: home, classifier, snake, glide
    api/proxy/          Dev-only proxy (route.dev.ts)
  components/           UI: header, settings dialog, game canvases, stats
  lib/
    engines/            API client, request/response protocol, simulator
    games/              Pure, deterministic game logic (snake, glide)
    classifier/         Sample documents, questions and labels
    pricing.ts          Price constants and cost maths
    proxyTarget.ts      Which hosts may use http://
    useArena.ts         Runs both engines side by side on the same game
scripts/
  laya_cors.py          Runs laya-serve with CORS headers for local use
docs/
  running-laya-locally.md
```

## FAQ

**Do I need both keys?** No. Each engine works on its own, and an engine
without a key runs the simulation.

**Is my key sent to your servers?** No. There is no backend. The key goes from
your browser to the endpoint you set, or, in `npm run dev`, through the proxy
running on your own machine.

**Why is the deployed site's "Network error" different from dev?** A static
deployment has no proxy, so the hosted APIs reject the browser's calls. See
[How calls are routed](#how-calls-are-routed).

**Are the games fair?** Both engines get the same seed and the same state text
each turn. The world waits for each answer, so speed changes how fast a game
plays, not its outcome.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and
our [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues as described
in [SECURITY.md](SECURITY.md).

## Disclaimer

Jev is a product of TypeSafe. Laya is a third-party model; the open-weight
release is by Convai Innovations. This project is not affiliated with or
endorsed by either. Prices are shown for comparison and may change; check
each vendor's current pricing before relying on them.

## License

[MIT](LICENSE) © [encorp.ai](https://encorp.ai)
