import type { EngineId } from "./engines/types";

/**
 * Jev pricing as published by TypeSafe:
 * "Input tokens: $0.042 / MTok … Output tokens: FREE".
 * Source: https://typesafe.ai/blog/introducing-system-one-models-and-jev
 */
export const JEV_PRICING = {
  inputPerMillionTokens: 0.042,
  outputPerMillionTokens: 0,
  source: "https://typesafe.ai/blog/introducing-system-one-models-and-jev",
} as const;

/** Laya pricing: a flat $0.05 per 1,000 API calls. */
export const LAYA_PRICING = {
  perThousandCalls: 0.05,
} as const;

export interface Usage {
  calls: number;
  inputTokens: number;
  outputTokens: number;
}

export const EMPTY_USAGE: Usage = { calls: 0, inputTokens: 0, outputTokens: 0 };

/** Cost in US dollars for the given usage. */
export function costFor(engine: EngineId, u: Usage): number {
  if (engine === "laya") return (u.calls / 1000) * LAYA_PRICING.perThousandCalls;
  return (
    (u.inputTokens / 1e6) * JEV_PRICING.inputPerMillionTokens +
    (u.outputTokens / 1e6) * JEV_PRICING.outputPerMillionTokens
  );
}

/** Projected cost of one million calls at the average usage seen so far. */
export function projectedPerMillionCalls(engine: EngineId, u: Usage): number {
  if (u.calls === 0) return 0;
  return (costFor(engine, u) / u.calls) * 1e6;
}

export function addUsage(u: Usage, inputTokens: number, outputTokens: number): Usage {
  return {
    calls: u.calls + 1,
    inputTokens: u.inputTokens + inputTokens,
    outputTokens: u.outputTokens + outputTokens,
  };
}

/** Formats tiny dollar amounts with enough precision to see them move. */
export function formatUsd(v: number): string {
  if (v === 0) return "$0.00";
  if (v < 0.01) return `$${v.toFixed(6)}`;
  if (v < 1) return `$${v.toFixed(4)}`;
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
