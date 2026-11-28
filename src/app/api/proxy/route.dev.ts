/**
 * Development-only proxy (served by `npm run dev`, never part of the static
 * build). The browser posts to this route with the real endpoint in the
 * `x-proxy-target` header; the request is forwarded from the Node.js server,
 * where CORS does not apply.
 */
import { isAllowedTarget } from "@/lib/proxyTarget";

export const dynamic = "force-dynamic";

const FORWARDED_HEADERS = ["authorization", "content-type", "accept"];

export async function POST(req: Request): Promise<Response> {
  const target = req.headers.get("x-proxy-target");
  let url: URL;
  try {
    url = new URL(target ?? "");
  } catch {
    return Response.json({ message: "Missing or invalid x-proxy-target header" }, { status: 400 });
  }
  if (!isAllowedTarget(url)) {
    return Response.json(
      { message: "Only https:// targets, or http:// on localhost and private networks, can be proxied" },
      { status: 400 },
    );
  }

  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(url, { method: "POST", headers, body: await req.text() });
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
    });
  } catch (err) {
    return Response.json(
      { message: `Proxy could not reach ${url.host}: ${(err as Error).message}` },
      { status: 502 },
    );
  }
}
