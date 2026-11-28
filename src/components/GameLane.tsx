"use client";

import type { ReactNode } from "react";
import type { EngineId } from "@/lib/engines/types";
import type { EngineStats } from "@/lib/stats";
import { ENGINE_META, EngineHeading, StatsGrid } from "./EnginePanel";
import { ProbabilityBars } from "./ProbabilityBars";

/** One engine's side of a game: the board plus a sidebar of live numbers. */
export function GameLane({
  engine,
  running,
  scoreLabel,
  score,
  details,
  board,
  labels,
  last,
  stats,
}: {
  engine: EngineId;
  running: boolean;
  scoreLabel: string;
  score: number;
  details: ReactNode;
  board: ReactNode;
  labels: Record<string, string>;
  last?: { choice: string; probabilities: Partial<Record<string, number>> };
  stats: EngineStats;
}) {
  const meta = ENGINE_META[engine];
  return (
    <section className={`card flex flex-col gap-4 p-4 sm:p-5 ${meta.border}`}>
      <EngineHeading engine={engine} running={running} />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <div>{board}</div>
        <div className="flex flex-col gap-3">
          <div>
            <div className="text-muted text-[10px] tracking-wider uppercase">{scoreLabel}</div>
            <div className={`tabular text-5xl leading-none font-semibold ${meta.text}`}>{score}</div>
            <div className="text-muted mt-2 text-xs leading-relaxed">{details}</div>
          </div>
          <div className="border-line rounded-xl border bg-black/20 p-3">
            <div className="text-muted mb-2 text-[10px] tracking-wider uppercase">Last decision</div>
            <ProbabilityBars
              probabilities={last?.probabilities ?? {}}
              labels={labels}
              choice={last?.choice}
              color={meta.hex}
              narrow
            />
          </div>
        </div>
      </div>
      <StatsGrid engine={engine} stats={stats} />
    </section>
  );
}
