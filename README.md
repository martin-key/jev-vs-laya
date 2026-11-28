<div align="center">

# Jev vs Laya

**Watch two AI decision models compete, live, on three visual tasks, with a running cost counter for each.**

[![CI](https://github.com/martin-key/jev-vs-laya/actions/workflows/ci.yml/badge.svg)](https://github.com/martin-key/jev-vs-laya/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Made by [encorp.ai](https://encorp.ai)

</div>

![Jev vs Laya home page](docs/screenshot.png)

---

Jev vs Laya is a frontend-only Next.js app that sends the same decisions to two
decision models and shows the results side by side:

| Demo                    | What the models decide                                                                                                                            | Calls                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **Document classifier** | Is this a contract, an invoice or a support ticket, and which team (Legal, Finance, Customer Support, Engineering, Procurement) should handle it? | 1 call per document (two questions in one request) |
| **Snake**               | Up, down, left or right, on every step. Both engines play an identically seeded board.                                                            | 1 call per move                                    |
| **Glide**               | An original side-scroller: lift or coast through gaps between rock spires, every 0.12 s of game time.                                             | 1 call per 0.12 s of flight                        |

The games are turn-based: the world waits for each answer, so a faster API
plays faster. Pick **Turbo**, **Fast** or **Normal** to set a minimum time per
turn for demos.

## Live cost counters

Every call is metered in the browser and priced as follows:

| Model              | Price                                          | Source                                                                                                                                                                                                                      |
| ------------------ | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Jev** (TypeSafe) | $0.042 per 1M input tokens, output tokens free | [TypeSafe launch post](https://typesafe.ai/blog/introducing-system-one-models-and-jev) ("Input tokens: $0.042 / MTok … Output tokens: FREE"), also on [typesafe.ai](https://typesafe.ai/) as "$42 per billion input tokens" |
| **Laya**           | $0.05 per 1,000 calls                          | Flat per-call price                                                                                                                                                                                                         |

Jev's token counts come from the `usage` field of each response. If a
provider omits `usage`, the app estimates about 4 characters per token. Prices
live in [`src/lib/pricing.ts`](src/lib/pricing.ts) if you need to change them.

## Quick start

```bash
git clone https://github.com/martin-key/jev-vs-laya.git
cd jev-vs-laya
npm ci
npm run dev
```

Open http://localhost:3000, click **API keys** and enter:

- **Jev**: your TypeSafe API key (get one at [console.typesafe.ai](https://console.typesafe.ai/keys)).
  Advanced settings let you change the base URL (default `https://api.typesafe.ai`) and model (default `jev-latest`).
- **Laya**: your Laya API key. The endpoint defaults to `https://api.laya-ai.com/v1/systemone` and can be changed for a self-hosted or proxied deployment.

Keys are saved in your browser's `localStorage` only. They are sent only to the
endpoints you configure, through the local dev proxy when you use `npm run dev`
(see [CORS and the local proxy](#cors-and-the-local-proxy)). Use **Forget saved keys**
to remove them.

An engine without a key runs a **local simulation**, clearly marked
"Simulated", so you can try the UI first. Simulated answers come from a simple
heuristic, not from either model.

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
- Laya's endpoint is the URL in settings (default `https://api.laya-ai.com/v1/systemone`), which takes the same System One format. `model` is sent only if you set one.

Responses are parsed leniently. The app accepts the TypeSafe shape
(`answers: { move: { choice, confidence, probabilities } }`) and the array
shape used by `/v1/decisions` gateways (`answers: [{ name, value, probabilities }]`).
See [`src/lib/engines/protocol.ts`](src/lib/engines/protocol.ts).

### CORS and the local proxy

In our testing, Jev's and Laya's APIs blocked calls made straight from a browser (CORS),
so:

- **`npm run dev` (recommended for demos)** also starts a small built-in proxy
  at `/api/proxy`. The browser sends each call there with the real endpoint in
  an `x-proxy-target` header, and the Next.js server forwards it. Only `https://`
  targets are forwarded, and only the `Authorization`, `Content-Type` and
  `Accept` headers are passed on. The proxy lives in
  [`src/app/api/proxy/route.dev.ts`](src/app/api/proxy/route.dev.ts) and is
  never part of the static build.
- **Static hosting** (`npm run build`): there is no proxy, so the browser calls
  the endpoints directly. Point Jev's **Base URL** and Laya's **Endpoint URL**
  at something that allows browser calls from your site, for example your own
  small proxy or a TypeSafe-compatible gateway such as Vercel AI Gateway
  (`https://ai-gateway.vercel.sh/typesafe`, with model `typesafe-ai/jev`).

## Scripts

| Command                           | Description                          |
| --------------------------------- | ------------------------------------ |
| `npm run dev`                     | Start the dev server                 |
| `npm run build`                   | Build the static site into `out/`    |
| `npm start`                       | Serve `out/` locally                 |
| `npm run lint`                    | ESLint                               |
| `npm run typecheck`               | TypeScript, no emit                  |
| `npm run format` / `format:check` | Prettier                             |
| `npm test`                        | Unit tests (Vitest)                  |
| `npm run check`                   | Everything CI runs, except the build |

## Deploying

`npm run build` produces a fully static site in `out/` that any static host can
serve (Vercel, Netlify, Cloudflare Pages, GitHub Pages, S3). To serve from a
sub-path, set `NEXT_PUBLIC_BASE_PATH`, for example
`NEXT_PUBLIC_BASE_PATH=/jev-vs-laya npm run build`.

## Project layout

```
src/
  app/                  Next.js routes: home, classifier, snake, glide
  components/           UI: header, settings dialog, game canvases, stats
  lib/
    engines/            API client, request/response protocol, simulator
    games/              Pure, deterministic game logic (snake, glide)
    classifier/         Sample documents, questions and labels
    pricing.ts          Price constants and cost maths
    useArena.ts         Runs both engines side by side on the same game
```

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and
our [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues as described
in [SECURITY.md](SECURITY.md).

## Disclaimer

Jev is a product of TypeSafe. Laya is a third-party model. This project is not
affiliated with or endorsed by either vendor. Prices are shown for comparison
and may change; check each vendor's current pricing before relying on them.

## License

[MIT](LICENSE) © [encorp.ai](https://encorp.ai)
