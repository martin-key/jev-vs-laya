import { describe, expect, it } from "vitest";
import { costFor, formatUsd, projectedPerMillionCalls } from "../pricing";

describe("pricing", () => {
  it("charges Laya $0.05 per 1,000 calls", () => {
    expect(costFor("laya", { calls: 1000, inputTokens: 999_999, outputTokens: 5 })).toBeCloseTo(0.05);
  });

  it("charges Jev $0.042 per 1M input tokens and nothing for output", () => {
    expect(costFor("jev", { calls: 3, inputTokens: 1_000_000, outputTokens: 1_000_000 })).toBeCloseTo(0.042);
  });

  it("projects cost per million calls", () => {
    expect(projectedPerMillionCalls("laya", { calls: 10, inputTokens: 0, outputTokens: 0 })).toBeCloseTo(50);
    expect(projectedPerMillionCalls("jev", { calls: 0, inputTokens: 0, outputTokens: 0 })).toBe(0);
  });

  it("formats tiny amounts", () => {
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(0.0000123)).toBe("$0.000012");
    expect(formatUsd(1234.5)).toBe("$1,234.50");
  });
});
