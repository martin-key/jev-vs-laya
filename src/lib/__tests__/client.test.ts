import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, endpointFor, isConfigured } from "../engines/client";

describe("engine client", () => {
  it("defaults Laya to its public System One endpoint", () => {
    expect(endpointFor("laya", DEFAULT_SETTINGS)).toBe("https://api.laya-ai.com/v1/systemone");
  });

  it("builds Jev's endpoint from the base URL", () => {
    expect(
      endpointFor("jev", {
        ...DEFAULT_SETTINGS,
        jev: { ...DEFAULT_SETTINGS.jev, baseUrl: "https://x.dev/" },
      }),
    ).toBe("https://x.dev/v1/systemone");
  });

  it("needs only an API key once the default URL is set", () => {
    expect(isConfigured("laya", DEFAULT_SETTINGS)).toBe(false);
    expect(
      isConfigured("laya", { ...DEFAULT_SETTINGS, laya: { ...DEFAULT_SETTINGS.laya, apiKey: "k" } }),
    ).toBe(true);
  });
});
