"""Run laya-serve with CORS headers, so a browser app can call it directly.

The stock `laya-serve` (pip install "laya[serve]") sends no CORS headers, so a
browser page on another origin, such as Jev vs Laya on http://localhost:3000,
cannot call it. This script starts the same app with FastAPI's CORS middleware.

    pip install "laya[serve]"
    LAYA_HOST=127.0.0.1 LAYA_DEVICE=cpu python scripts/laya_cors.py

Settings are the usual LAYA_* variables (LAYA_HOST, LAYA_PORT, LAYA_API_KEY and
so on), plus:

    LAYA_CORS_ORIGINS  comma-separated origins allowed to call the server.
                       Default: http://localhost:3000,http://127.0.0.1:3000
                       Add your deployed site, e.g. https://you.github.io
"""

import os

import uvicorn
from fastapi.middleware.cors import CORSMiddleware
from laya.serve import create_app

DEFAULT_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"


class PrivateNetworkAccess:
    """Answers Chrome's Private Network Access preflight for pages on public sites."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        async def send_with_header(message):
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                headers.append((b"access-control-allow-private-network", b"true"))
                message = {**message, "headers": headers}
            await send(message)

        await self.app(scope, receive, send_with_header)


def main() -> None:
    origins = [
        o.strip() for o in os.environ.get("LAYA_CORS_ORIGINS", DEFAULT_ORIGINS).split(",") if o.strip()
    ]
    app = create_app()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["authorization", "content-type", "accept"],
        max_age=600,
    )
    uvicorn.run(
        PrivateNetworkAccess(app),
        host=os.environ.get("LAYA_HOST", "127.0.0.1"),
        port=int(os.environ.get("LAYA_PORT") or 8000),
    )


if __name__ == "__main__":
    main()
