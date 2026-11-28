"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { decide } from "./engines/client";
import type { DecisionRequest, DecisionResult, EngineId, Hints } from "./engines/types";
import { useSettings } from "./settings";
import { EMPTY_STATS, recordCall, recordError, type EngineStats } from "./stats";

export const ENGINES: EngineId[] = ["jev", "laya"];

/** Describes a turn-based game that two engines play side by side. */
export interface ArenaGame<S, Q extends Record<string, string>> {
  create: (seed: number) => S;
  isOver: (s: S) => boolean;
  request: (s: S) => DecisionRequest<Q>;
  hints: (s: S) => Partial<Hints<Q>>;
  /** Returns the frames to play after a decision; the last one is the new state. */
  frames: (s: S, answers: DecisionResult<Q>["answers"]) => S[];
}

export interface EngineLane<S, Q extends Record<string, string>> {
  state: S;
  stats: EngineStats;
  last?: DecisionResult<Q>;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MAX_CONSECUTIVE_ERRORS = 3;

/**
 * Runs the same game for both engines in parallel. Each engine plays its own
 * copy of an identically seeded world, as fast as its API answers (bounded by
 * `turnMs`), so speed and accuracy differences are visible side by side.
 */
export function useArena<S, Q extends Record<string, string>>(game: ArenaGame<S, Q>, turnMs: number) {
  const { settings } = useSettings();
  const [seed, setSeed] = useState(() => 1 + Math.floor(Math.random() * 1e9));
  const [running, setRunning] = useState(false);
  const [lanes, setLanes] = useState<Record<EngineId, EngineLane<S, Q>>>(() => ({
    jev: { state: game.create(seed), stats: EMPTY_STATS },
    laya: { state: game.create(seed), stats: EMPTY_STATS },
  }));
  // The game loop reads lanes through this ref. It is updated synchronously on
  // every change, because React may apply state updaters lazily.
  const lanesRef = useRef(lanes);
  const runId = useRef(0);
  const turnRef = useRef(turnMs);
  turnRef.current = turnMs;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const commit = useCallback((next: Record<EngineId, EngineLane<S, Q>>) => {
    lanesRef.current = next;
    setLanes(next);
  }, []);

  const update = useCallback(
    (engine: EngineId, fn: (l: EngineLane<S, Q>) => EngineLane<S, Q>) => {
      const prev = lanesRef.current;
      commit({ ...prev, [engine]: fn(prev[engine]) });
    },
    [commit],
  );

  const loop = useCallback(
    async (engine: EngineId, id: number, controller: AbortController) => {
      let errorsInRow = 0;
      while (runId.current === id && !game.isOver(lanesRef.current[engine].state)) {
        const started = performance.now();
        const state = lanesRef.current[engine].state;
        try {
          const result = await decide(
            engine,
            settingsRef.current,
            game.request(state),
            game.hints(state),
            controller.signal,
          );
          if (runId.current !== id) return;
          errorsInRow = 0;
          const frames = game.frames(state, result.answers);
          const remaining = Math.max(0, turnRef.current - (performance.now() - started));
          const perFrame = frames.length > 1 ? remaining / frames.length : 0;
          for (let i = 0; i < frames.length; i++) {
            if (runId.current !== id) return;
            const frame = frames[i];
            update(engine, (l) =>
              i === frames.length - 1
                ? { state: frame, stats: recordCall(l.stats, result), last: result }
                : { ...l, state: frame },
            );
            if (perFrame > 0) await sleep(perFrame);
          }
          if (frames.length <= 1 && remaining > 0) await sleep(remaining);
        } catch (err) {
          if ((err as Error).name === "AbortError" || runId.current !== id) return;
          errorsInRow += 1;
          update(engine, (l) => ({ ...l, stats: recordError(l.stats, (err as Error).message) }));
          if (errorsInRow >= MAX_CONSECUTIVE_ERRORS) return;
          await sleep(500);
        }
      }
    },
    [game, update],
  );

  const controllerRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    runId.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setRunning(false);
  }, []);

  const start = useCallback(() => {
    stop();
    const id = runId.current;
    const controller = new AbortController();
    controllerRef.current = controller;
    setRunning(true);
    void Promise.all(ENGINES.map((e) => loop(e, id, controller))).then(() => {
      if (runId.current === id) setRunning(false);
    });
  }, [loop, stop]);

  /** New round with a fresh world. Cost counters keep accumulating. */
  const newRound = useCallback(() => {
    stop();
    const next = 1 + Math.floor(Math.random() * 1e9);
    setSeed(next);
    const prev = lanesRef.current;
    commit({
      jev: { stats: { ...prev.jev.stats, lastError: undefined }, state: game.create(next) },
      laya: { stats: { ...prev.laya.stats, lastError: undefined }, state: game.create(next) },
    });
  }, [game, stop, commit]);

  const resetCosts = useCallback(() => {
    const prev = lanesRef.current;
    commit({
      jev: { ...prev.jev, stats: EMPTY_STATS },
      laya: { ...prev.laya, stats: EMPTY_STATS },
    });
  }, [commit]);

  useEffect(() => stop, [stop]);

  return { lanes, running, start, stop, newRound, resetCosts, seed };
}
