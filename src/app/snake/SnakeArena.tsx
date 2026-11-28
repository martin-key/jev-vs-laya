"use client";

import { useMemo, useState } from "react";
import { ArenaControls, PageIntro, SPEEDS } from "@/components/ArenaControls";
import { CostRace, ENGINE_META } from "@/components/EnginePanel";
import { GameLane } from "@/components/GameLane";
import { SnakeBoard } from "@/components/SnakeBoard";
import {
  createSnake,
  describeSnake,
  heuristicMove,
  legalMoves,
  SNAKE_INSTRUCTIONS,
  SNAKE_OPTIONS,
  step,
  type Direction,
  type SnakeState,
} from "@/lib/games/snake";
import { ENGINES, useArena, type ArenaGame } from "@/lib/useArena";

type Q = { move: Direction };

const ARROWS: Record<Direction, string> = { up: "↑ Up", down: "↓ Down", left: "← Left", right: "→ Right" };

export function SnakeArena() {
  const [speed, setSpeed] = useState<number>(SPEEDS[1].ms);
  const game = useMemo<ArenaGame<SnakeState, Q>>(
    () => ({
      create: (seed) => createSnake(seed),
      isOver: (s) => !s.alive,
      request: (s) => ({
        state: describeSnake(s),
        questions: {
          move: {
            instructions: SNAKE_INSTRUCTIONS,
            options: Object.fromEntries(legalMoves(s).map((d) => [d, SNAKE_OPTIONS[d]])) as Record<
              Direction,
              string
            >,
          },
        },
      }),
      hints: (s) => ({ move: () => heuristicMove(s, legalMoves(s)) }),
      frames: (s, a) => [step(s, a.move.choice)],
    }),
    [],
  );
  const arena = useArena(game, speed);
  const finished = ENGINES.every((e) => !arena.lanes[e].state.alive);
  const winner = finished ? pickWinner(arena.lanes.jev.state, arena.lanes.laya.state) : null;

  return (
    <>
      <PageIntro kicker="Demo 2 · Real-time control" title="Snake, steered by a model">
        Both engines play the same board with the same apples. On every step the model reads the board and
        picks up, down, left or right. Faster answers mean more moves per second; each move is one API call.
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
          {winner === "tie" ? "It's a tie." : `${ENGINE_META[winner].name} wins this round.`}{" "}
          <span className="text-muted">
            Jev {arena.lanes.jev.state.score} apples · Laya {arena.lanes.laya.state.score} apples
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
              scoreLabel="Apples"
              score={lane.state.score}
              details={
                <>
                  {lane.state.steps} moves · length {lane.state.body.length}
                  <br />
                  {lane.state.alive
                    ? lane.last
                      ? `Going ${lane.last.answers.move.choice}`
                      : "Ready"
                    : lane.state.deathReason}
                </>
              }
              board={<SnakeBoard state={lane.state} color={ENGINE_META[e].hex} />}
              labels={ARROWS}
              last={lane.last?.answers.move}
              stats={lane.stats}
            />
          );
        })}
      </div>

      <div className="mt-4">
        <CostRace stats={{ jev: arena.lanes.jev.stats, laya: arena.lanes.laya.stats }} />
      </div>
    </>
  );
}

function pickWinner(a: SnakeState, b: SnakeState): "jev" | "laya" | "tie" {
  if (a.score !== b.score) return a.score > b.score ? "jev" : "laya";
  if (a.steps !== b.steps) return a.steps > b.steps ? "jev" : "laya";
  return "tie";
}
