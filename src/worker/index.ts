/**
 * Cloudflare Worker entry: serves the static export from `out/` and handles
 * `/api/proxy/` (see apiProxy.ts). Configured in wrangler.jsonc.
 */
import { handleApiProxy } from "./apiProxy";

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  PROXY_ALLOWED_HOSTS?: string;
}

const worker = {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === "/api/proxy" || pathname === "/api/proxy/") {
      return handleApiProxy(req, { extraHosts: env.PROXY_ALLOWED_HOSTS });
    }
    return env.ASSETS.fetch(req);
  },
};

export default worker;
