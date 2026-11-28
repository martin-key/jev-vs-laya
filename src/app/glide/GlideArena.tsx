"use client";

import { useMemo, useState } from "react";
import { ArenaControls, PageIntro, SPEEDS } from "@/components/ArenaControls";
import { CostRace, ENGINE_META } from "@/components/EnginePanel";
import { GlideCanvas } from "@/components/GlideCanvas";
import { GameLane } from "@/components/GameLane";
import {
  createGlide,
  decisionFrames,
  describeGlide,
  GLIDE_INSTRUCTIONS,
  GLIDE_OPTIONS,
  heuristicGlide,
  type GlideAction,
  type GlideState,
} from "@/lib/games/glide";
import { ENGINES, useArena, type ArenaGame } from "@/lib/useArena";

type Q = { action: GlideAction };
const LABELS: Record<GlideAction, string> = { lift: "Lift ↑", coast: "Coast ↘" };

export function GlideArena() {
  const [speed, setSpeed] = useState<number>(SPEEDS[1].ms);
  const game = useMemo<ArenaGame<GlideState, Q>>(
    () => ({
      create: (seed) => createGlide(seed),
      isOver: (s) => !s.alive,
      request: (s) => ({
        state: describeGlide(s),
        questions: { action: { instructions: GLIDE_INSTRUCTIONS, options: GLIDE_OPTIONS } },
      }),
      hints: (s) => ({ action: () => heuristicGlide(s) }),
      frames: (s, a) => decisionFrames(s, a.action.choice),
    }),
    [],
  );
  const arena = useArena(game, speed);
  const finished = ENGINES.every((e) => !arena.lanes[e].state.alive);
  const { jev, laya } = arena.lanes;
  const winner = finished
    ? jev.state.distance === laya.state.distance
      ? "tie"
      : jev.state.distance > laya.state.distance
        ? "jev"
        : "laya"
    : null;

  return (
    <>
      <PageIntro kicker="Demo 3 · Split-second decisions" title="Glide through the spires">
        An original side-scroller. A paper glider rides the wind between rock spires. Every 0.12 s of game
        time the model chooses to lift or coast. The world waits for each answer, so a faster API flies
        faster.
      </PageIntro>

      <div className="mb-4">
        <ArenaControls
          running={arena.running}
          finished={finished}
          onStart={arena.start}
          onStop={arena.stop}
          onNewRound={arena.newRound}
          speed={speed}
          onSpeed={setSpeed}
        />
      </div>

      {winner && (
        <div className="slide-in border-encorp/30 bg-encorp/10 mb-4 rounded-2xl border px-4 py-3 text-sm">
          {winner === "tie" ? "It's a tie." : `${ENGINE_META[winner].name} flew further.`}{" "}
          <span className="text-muted">
            Jev {jev.state.score} gaps · Laya {laya.state.score} gaps
          </span>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {ENGINES.map((e) => {
          const lane = arena.lanes[e];
          return (
            <GameLane
              key={e}
              engine={e}
              running={arena.running && lane.state.alive}
              scoreLabel="Gaps cleared"
              score={lane.state.score}
              details={
                <>
                  {Math.round(lane.state.distance / 10)} m flown
                  <br />
                  {lane.state.alive
                    ? lane.last
                      ? LABELS[lane.last.answers.action.choice]
                      : "Ready"
                    : lane.state.deathReason}
                </>
              }
              board={<GlideCanvas state={lane.state} color={ENGINE_META[e].hex} />}
              labels={LABELS}
              last={lane.last?.answers.action}
              stats={lane.stats}
            />
          );
        })}
      </div>

      <div className="mt-4">
        <CostRace stats={{ jev: jev.stats, laya: laya.stats }} />
      </div>
    </>
  );
}
