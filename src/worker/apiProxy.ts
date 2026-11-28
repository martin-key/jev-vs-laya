/**
 * Production API proxy, served by the Cloudflare Worker in front of the static
 * site. It does the same job as the dev proxy (`src/app/api/proxy/route.dev.ts`):
 * the browser posts to `/api/proxy/` with the real endpoint in the
 * `x-proxy-target` header, and the Worker forwards the call, where CORS does
 * not apply.
 *
 * Unlike the dev proxy it only forwards to an allowlist of API hosts, and only
 * for requests from the site itself, so it can't be used as an open proxy.
 * API keys are forwarded as-is and never logged or stored.
 */

/** Hosts the deployed proxy forwards to. Extend with the PROXY_ALLOWED_HOSTS variable. */
export const DEFAULT_ALLOWED_HOSTS = ["api.typesafe.ai", "api.laya-ai.com", "ai-gateway.vercel.sh"];

const FORWARDED_HEADERS = ["authorization", "content-type", "accept"];
const MAX_BODY_BYTES = 256 * 1024;

export interface ProxyOptions {
  /** Extra comma-separated hosts, from the Worker's PROXY_ALLOWED_HOSTS variable. */
  extraHosts?: string;
  fetchImpl?: typeof fetch;
}

function error(message: string, status: number): Response {
  return Response.json({ message }, { status });
}

export function allowedHosts(extraHosts?: string): Set<string> {
  const extra = (extraHosts ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_HOSTS, ...extra]);
}

/** True when the request comes from a page on the same origin as the Worker. */
function isSameOrigin(req: Request): boolean {
  const self = new URL(req.url).origin;
  const origin = req.headers.get("origin");
  if (origin) return origin === self;
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin === self;
    } catch {
      return false;
    }
  }
  return false;
}

export async function handleApiProxy(req: Request, opts: ProxyOptions = {}): Promise<Response> {
  if (req.method !== "POST") return error("Method not allowed", 405);
  if (!isSameOrigin(req)) return error("The proxy only accepts requests from this site", 403);

  let url: URL;
  try {
    url = new URL(req.headers.get("x-proxy-target") ?? "");
  } catch {
    return error("Missing or invalid x-proxy-target header", 400);
  }
  if (url.protocol !== "https:" || !allowedHosts(opts.extraHosts).has(url.hostname.toLowerCase())) {
    return error(
      `The hosted proxy only forwards to ${[...allowedHosts(opts.extraHosts)].join(", ")}. ` +
        "Run the app locally with npm run dev to use other endpoints.",
      400,
    );
  }

  const body = await req.text();
  if (body.length > MAX_BODY_BYTES) return error("Request body too large", 413);

  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await (opts.fetchImpl ?? fetch)(url, { method: "POST", headers, body });
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") ?? "application/json",
        "cache-control": "no-store",
      },
    });
  } catch (err) {
    return error(`Proxy could not reach ${url.host}: ${(err as Error).message}`, 502);
  }
}
