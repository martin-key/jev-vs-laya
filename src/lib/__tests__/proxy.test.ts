import { describe, expect, it } from "vitest";
import { isAllowedTarget } from "../proxyTarget";

const ok = (u: string) => isAllowedTarget(new URL(u));

describe("dev proxy targets", () => {
  it("allows any https target", () => {
    expect(ok("https://api.laya-ai.com/v1/systemone")).toBe(true);
  });

  it("allows http on localhost and private networks", () => {
    for (const u of [
      "http://localhost:8000/v1/systemone",
      "http://127.0.0.1:8000",
      "http://[::1]:8000",
      "http://192.168.1.20:8000",
      "http://10.0.0.5",
      "http://172.20.1.1",
      "http://laya.local:8000",
    ])
      expect(ok(u), u).toBe(true);
  });

  it("rejects http on public hosts and other protocols", () => {
    for (const u of ["http://api.laya-ai.com", "http://8.8.8.8", "http://172.32.0.1", "ftp://localhost"])
      expect(ok(u), u).toBe(false);
  });
});
