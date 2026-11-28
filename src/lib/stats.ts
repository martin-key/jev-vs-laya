import { addUsage, EMPTY_USAGE, type Usage } from "./pricing";

/** Running statistics for one engine during a demo session. */
export interface EngineStats {
  usage: Usage;
  totalLatencyMs: number;
  errors: number;
  lastError?: string;
  simulated: boolean;
}

export const EMPTY_STATS: EngineStats = {
  usage: EMPTY_USAGE,
  totalLatencyMs: 0,
  errors: 0,
  simulated: false,
};

export function recordCall(
  s: EngineStats,
  r: { latencyMs: number; inputTokens: number; outputTokens: number; simulated: boolean },
): EngineStats {
  return {
    ...s,
    usage: addUsage(s.usage, r.inputTokens, r.outputTokens),
    totalLatencyMs: s.totalLatencyMs + r.latencyMs,
    simulated: r.simulated,
  };
}

export function recordError(s: EngineStats, message: string): EngineStats {
  return { ...s, errors: s.errors + 1, lastError: message };
}

export function avgLatency(s: EngineStats): number {
  return s.usage.calls ? s.totalLatencyMs / s.usage.calls : 0;
}
