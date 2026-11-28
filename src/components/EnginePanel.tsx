"use client";

import type { EngineId } from "@/lib/engines/types";
import { costFor, formatUsd, projectedPerMillionCalls } from "@/lib/pricing";
import { useSettings } from "@/lib/settings";
import { avgLatency, type EngineStats } from "@/lib/stats";

export const ENGINE_META: Record<
  EngineId,
  { name: string; vendor: string; text: string; border: string; bg: string; hex: string; gradient: string }
> = {
  jev: {
    name: "Jev",
    vendor: "TypeSafe",
    text: "text-jev",
    border: "border-jev/30",
    bg: "bg-jev",
    hex: "#a78bfa",
    gradient: "text-gradient-jev",
  },
  laya: {
    name: "Laya",
    vendor: "laya-ai.com",
    text: "text-laya",
    border: "border-laya/30",
    bg: "bg-laya",
    hex: "#2dd4bf",
    gradient: "text-gradient-laya",
  },
};

export function EngineHeading({ engine, running }: { engine: EngineId; running?: boolean }) {
  const { configured, loaded } = useSettings();
  const meta = ENGINE_META[engine];
  const live = loaded && configured[engine];
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-baseline gap-2">
        <h2 className={`text-2xl font-semibold tracking-tight ${meta.gradient}`}>{meta.name}</h2>
        <span className="text-muted text-xs">{meta.vendor}</span>
      </div>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
          live
            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
            : "border-amber-400/30 bg-amber-400/10 text-amber-200"
        }`}
        title={
          live ? "Calling the real API" : "No key saved: answers come from a local heuristic, not the model"
        }
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${live ? "bg-emerald-300" : "bg-amber-200"} ${running ? "live-dot" : ""}`}
        />
        {live ? "Live API" : "Simulated"}
      </span>
    </div>
  );
}

/** Live counters: calls, latency, spend so far and projected spend. */
export function StatsGrid({
  engine,
  stats,
  compact = false,
}: {
  engine: EngineId;
  stats: EngineStats;
  compact?: boolean;
}) {
  const cost = costFor(engine, stats.usage);
  return (
    <div className={`grid grid-cols-2 gap-2 ${compact ? "" : "sm:grid-cols-4"}`}>
      <Stat label="Calls" value={stats.usage.calls.toLocaleString("en-US")} />
      <Stat label="Avg latency" value={stats.usage.calls ? `${Math.round(avgLatency(stats))} ms` : "–"} />
      <Stat label="Spend" value={formatUsd(cost)} accent={ENGINE_META[engine].text} />
      <Stat
        label="Per 1M calls"
        value={stats.usage.calls ? formatUsd(projectedPerMillionCalls(engine, stats.usage)) : "–"}
      />
      {stats.lastError && (
        <p className="col-span-full rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-xs text-red-200">
          {stats.errors} error{stats.errors === 1 ? "" : "s"}. Last: {stats.lastError}
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, accent = "text-text" }: { label: string; value: string; accent?: string }) {
  return (
    <div className="border-line rounded-xl border bg-black/20 px-3 py-2">
      <div className="text-muted text-[10px] tracking-wider uppercase">{label}</div>
      <div className={`tabular mt-0.5 truncate font-mono text-sm font-medium ${accent}`}>{value}</div>
    </div>
  );
}

/** A horizontal "race" bar comparing what both engines have cost so far. */
export function CostRace({ stats }: { stats: Record<EngineId, EngineStats> }) {
  const jev = costFor("jev", stats.jev.usage);
  const laya = costFor("laya", stats.laya.usage);
  const max = Math.max(jev, laya, 1e-12);
  const ratio = jev && laya ? (jev > laya ? jev / laya : laya / jev) : 0;
  const cheaper = jev === laya ? null : jev < laya ? "Jev" : "Laya";
  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">Running cost</h3>
        <p className="text-muted text-xs">
          {cheaper && ratio
            ? `${cheaper} is ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}× cheaper so far`
            : "Start a run to compare cost"}
        </p>
      </div>
      {(["jev", "laya"] as EngineId[]).map((e) => {
        const v = e === "jev" ? jev : laya;
        return (
          <div key={e} className="mb-2 flex items-center gap-3 last:mb-0">
            <span className={`w-10 text-xs font-medium ${ENGINE_META[e].text}`}>{ENGINE_META[e].name}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/5">
              <div
                className={`h-full rounded-full ${ENGINE_META[e].bg} transition-[width] duration-300`}
                style={{ width: `${(v / max) * 100}%` }}
              />
            </div>
            <span className="tabular w-24 text-right font-mono text-xs">{formatUsd(v)}</span>
          </div>
        );
      })}
    </div>
  );
}
