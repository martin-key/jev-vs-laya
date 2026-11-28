import { describe, expect, it, vi } from "vitest";
import { handleApiProxy } from "../../worker/apiProxy";

const SITE = "https://jev-vs-laya.encorp.ai";

function proxyReq(target: string, headers: Record<string, string> = {}, method = "POST") {
  return new Request(`${SITE}/api/proxy/`, {
    method,
    headers: { origin: SITE, "x-proxy-target": target, authorization: "Bearer k", ...headers },
    body: method === "POST" ? '{"q":1}' : undefined,
  });
}

describe("hosted API proxy", () => {
  it("forwards allowed targets with the key and body", async () => {
    const fetchImpl = vi.fn(async () => Response.json({ ok: true }, { status: 200 }));
    const res = await handleApiProxy(proxyReq("https://api.laya-ai.com/v1/systemone"), {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe("https://api.laya-ai.com/v1/systemone");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer k");
    expect(new Headers(init.headers).get("x-proxy-target")).toBeNull();
    expect(init.body).toBe('{"q":1}');
  });

  it("rejects hosts outside the allowlist, plain http and other origins", async () => {
    const fetchImpl = vi.fn();
    const opts = { fetchImpl: fetchImpl as unknown as typeof fetch };
    expect((await handleApiProxy(proxyReq("https://evil.example/x"), opts)).status).toBe(400);
    expect((await handleApiProxy(proxyReq("http://api.typesafe.ai/v1/systemone"), opts)).status).toBe(400);
    expect((await handleApiProxy(proxyReq("http://localhost:8000"), opts)).status).toBe(400);
    expect(
      (
        await handleApiProxy(
          proxyReq("https://api.typesafe.ai/v1/systemone", { origin: "https://other.site" }),
          opts,
        )
      ).status,
    ).toBe(403);
    expect((await handleApiProxy(proxyReq("https://api.typesafe.ai", {}, "GET"), opts)).status).toBe(405);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects bodies over the size limit without forwarding", async () => {
    const fetchImpl = vi.fn();
    const big = new Request(`${SITE}/api/proxy/`, {
      method: "POST",
      headers: { origin: SITE, "x-proxy-target": "https://api.typesafe.ai/v1/systemone" },
      body: "x".repeat(300 * 1024),
    });
    const res = await handleApiProxy(big, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(res.status).toBe(413);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("accepts extra hosts from configuration", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}"));
    const res = await handleApiProxy(proxyReq("https://laya.example.com/v1/systemone"), {
      extraHosts: "laya.example.com",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(res.status).toBe(200);
  });
});
