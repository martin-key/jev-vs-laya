# Running Laya locally

Laya is an open-weight decision model from Convai Innovations (Apache-2.0). Its
Python package ships `laya-serve`, an HTTP server that speaks the same
`POST /v1/systemone` format as TypeSafe's Jev API, so Jev vs Laya can use it
as the Laya engine with no API key and no per-call cost.

Upstream references:

- Code and docs: [github.com/NandhaKishorM/laya](https://github.com/NandhaKishorM/laya)
  (see the "Self-Hosting: HTTP Server" section and
  [docs/docker.md](https://github.com/NandhaKishorM/laya/blob/main/docs/docker.md))
- Weights: [huggingface.co/convaiinnovations/laya](https://huggingface.co/convaiinnovations/laya)
- Package: [pypi.org/project/laya](https://pypi.org/project/laya/)

The commands below come from those pages (Laya 0.5.x, November 2026). If they
drift, the upstream README wins.

## What you need

- Python 3.10 or newer, or Docker with Compose v2.
- About 4 to 5 GB of free RAM for the CPU build (Laya's Docker guide asks for
  8 GB of RAM and 10 GB of disk). A GPU is optional.
- Network access on the first start, to download the checkpoints from Hugging
  Face. No Hugging Face account is needed.

## 1. Start Laya with CORS enabled

The app calls a local Laya **straight from the browser**, not through a proxy.
The stock `laya-serve` does not send CORS headers, so the browser blocks those
calls. This repository includes a small wrapper,
[`scripts/laya_cors.py`](../scripts/laya_cors.py), that starts the same Laya
server with the CORS headers the app needs.

From the root of this repository:

```bash
python3 -m venv .venv-laya
source .venv-laya/bin/activate              # Windows: .venv-laya\Scripts\activate

# CPU-only PyTorch keeps the download small. Skip this line if you have a GPU build.
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install "laya[serve]"

LAYA_HOST=127.0.0.1 LAYA_DEVICE=cpu LAYA_MODELS=english python scripts/laya_cors.py
```

- `LAYA_MODELS=english` preloads only the English checkpoint, which is all the
  demos need and keeps memory and start-up time down. Leave it out to preload
  every checkpoint.
- On a GPU, use `LAYA_DEVICE=cuda` (NVIDIA) or leave `LAYA_DEVICE` unset to let
  Laya pick.
- The first start downloads the weights and can take several minutes.

Check that it is up:

```bash
curl -s http://127.0.0.1:8000/health
```

### Allowing other origins

By default the wrapper allows `http://localhost:3000` and
`http://127.0.0.1:3000`, which is where `npm run dev` and `npm start` serve the
app. To use a local Laya from a deployed copy of the app, add its origin:

```bash
LAYA_CORS_ORIGINS="http://localhost:3000,https://you.github.io" \
  LAYA_HOST=127.0.0.1 LAYA_DEVICE=cpu python scripts/laya_cors.py
```

An origin is the scheme, host and port only, with no path and no trailing
slash.

### Using a different Laya server

If you run Laya another way (Docker, Nix, a desktop app or your own wrapper),
make sure it answers browser requests from the app's origin with:

```http
Access-Control-Allow-Origin: http://localhost:3000
Access-Control-Allow-Methods: POST, OPTIONS
Access-Control-Allow-Headers: content-type, authorization
```

It must answer the `OPTIONS` preflight with those headers too. When the app is
served from a public `https://` site, Chromium-based browsers may also ask for
`Access-Control-Allow-Private-Network: true` on the preflight, or show a
permission prompt for local network access. `scripts/laya_cors.py` sends that
header.

For example, Laya's Docker image serves on `127.0.0.1:8000` with:

```bash
git clone https://github.com/NandhaKishorM/laya.git && cd laya
docker compose -f compose.yaml -f compose.http.yaml up --build laya-serve
```

That container has no CORS headers, so put a CORS-enabled reverse proxy in
front of it, or run `scripts/laya_cors.py` instead.

## 2. Point the app at it

1. Start the app: `npm run dev` and open http://localhost:3000.
2. Click **API keys**.
3. In the Laya section, set **Endpoint URL** to
   `http://localhost:8000/v1/systemone` and leave the key empty.
4. Click **Test connection**, then run any demo.

For a local endpoint the key is optional. If you started Laya with
`LAYA_API_KEY=...`, enter the same value as the Laya key.

`http://` is accepted only for `localhost`, `127.0.0.1`, `*.local` and private
network addresses (`10.*`, `172.16-31.*`, `192.168.*`). Everything else must be
`https://`.

## Cost

A local Laya has no per-call charge. The Laya cost counter still uses the price
in [`src/lib/pricing.ts`](../src/lib/pricing.ts) ($0.05 per 1,000 calls), so it
shows what the same traffic would cost on the hosted API.

## Troubleshooting

| Symptom                                                                                  | Likely cause and fix                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Network error. Check that the service … is running and allows browser requests (CORS)." | Laya is not running, is on another port, or sends no CORS headers. Open the browser's dev tools, Network tab, and look at the `OPTIONS` request. Run `scripts/laya_cors.py` rather than plain `laya-serve`.     |
| CORS error that names your origin                                                        | Add the exact origin the app runs on (including the port) to `LAYA_CORS_ORIGINS`.                                                                                                                               |
| `401` from Laya                                                                          | Laya was started with `LAYA_API_KEY`. Enter that value as the Laya key in the app.                                                                                                                              |
| `422` from Laya                                                                          | The request asked for something this Laya does not serve, for example a `model` that is not a Laya checkpoint. Clear **Model** in Laya's settings.                                                              |
| The first call is very slow                                                              | The checkpoint is loading. Keep `LAYA_PRELOAD=1` (the default) so it loads at start-up.                                                                                                                         |
| Works on `npm run dev`, fails from an `https://` deployment                              | Add the deployed origin to `LAYA_CORS_ORIGINS`, and allow the browser's local network prompt if it appears. Some browsers block `https` pages from calling `http://localhost`; use `npm run dev` locally if so. |
| Pages on another machine cannot reach Laya                                               | `LAYA_HOST=127.0.0.1` listens on this machine only. To share it on your network, use `LAYA_HOST=0.0.0.0` **and** set `LAYA_API_KEY`.                                                                            |
