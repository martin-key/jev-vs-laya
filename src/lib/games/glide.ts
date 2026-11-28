import { createRng } from "../random";

/**
 * "Glide": an original side-scrolling game. A paper glider rides thermals
 * through gaps between cliffs. Each decision step the model chooses to
 * "lift" (catch an updraft) or "coast" (let gravity pull it down).
 */
export type GlideAction = "lift" | "coast";

export interface Gate {
  x: number;
  gapTop: number;
  gapBottom: number;
  passed: boolean;
}

export interface GlideState {
  width: number;
  height: number;
  y: number;
  vy: number;
  gates: Gate[];
  score: number;
  distance: number;
  alive: boolean;
  deathReason?: string;
  rngState: number;
  nextGateIn: number;
}

export const GLIDER_X = 90;
export const GLIDER_RADIUS = 10;
const GRAVITY = 1400; // px/s²
const LIFT_VELOCITY = -380; // px/s
const MAX_FALL = 520;
const SPEED = 170; // px/s
const GATE_WIDTH = 56;
const GATE_SPACING = 240;
const GAP = 150;

/** Seconds of game time that pass between two decisions. */
export const DECISION_INTERVAL = 0.12;

function randomFrom(state: number): [number, number] {
  const value = createRng(state)();
  return [value, (state + 0x9e3779b9) >>> 0];
}

function makeGate(x: number, height: number, rngState: number): [Gate, number] {
  const [r, next] = randomFrom(rngState);
  const margin = 50;
  const gapTop = margin + r * (height - GAP - margin * 2);
  return [{ x, gapTop, gapBottom: gapTop + GAP, passed: false }, next];
}

export function createGlide(seed: number, width = 480, height = 360): GlideState {
  const [gate, rngState] = makeGate(width * 0.75, height, seed >>> 0);
  return {
    width,
    height,
    y: height / 2,
    vy: 0,
    gates: [gate],
    score: 0,
    distance: 0,
    alive: true,
    rngState,
    nextGateIn: GATE_SPACING,
  };
}

/** Advances physics by `dt` seconds. `lift` applies an updraft at the start. */
export function advance(s: GlideState, dt: number, lift: boolean): GlideState {
  if (!s.alive) return s;
  let vy = lift ? LIFT_VELOCITY : s.vy;
  vy = Math.min(MAX_FALL, vy + GRAVITY * dt);
  const y = s.y + vy * dt;
  const dx = SPEED * dt;
  let { rngState, nextGateIn, score } = s;
  let gates = s.gates.map((g) => ({ ...g, x: g.x - dx })).filter((g) => g.x + GATE_WIDTH > -10);
  nextGateIn -= dx;
  if (nextGateIn <= 0) {
    const [gate, next] = makeGate(s.width + 10, s.height, rngState);
    gates = [...gates, gate];
    rngState = next;
    nextGateIn += GATE_SPACING;
  }
  gates = gates.map((g) => {
    if (!g.passed && g.x + GATE_WIDTH < GLIDER_X - GLIDER_RADIUS) {
      score += 1;
      return { ...g, passed: true };
    }
    return g;
  });
  const next: GlideState = { ...s, y, vy, gates, rngState, nextGateIn, score, distance: s.distance + dx };
  if (y - GLIDER_RADIUS < 0) return { ...next, alive: false, deathReason: "Flew into the storm ceiling" };
  if (y + GLIDER_RADIUS > s.height) return { ...next, alive: false, deathReason: "Hit the ground" };
  for (const g of gates) {
    const overlapsX = GLIDER_X + GLIDER_RADIUS > g.x && GLIDER_X - GLIDER_RADIUS < g.x + GATE_WIDTH;
    if (overlapsX && (y - GLIDER_RADIUS < g.gapTop || y + GLIDER_RADIUS > g.gapBottom)) {
      return { ...next, alive: false, deathReason: "Clipped a cliff" };
    }
  }
  return next;
}

/** Physics sub-steps per decision; each one is also an animation frame. */
export const FRAMES_PER_DECISION = 6;

/** Runs one decision interval and returns every intermediate frame. */
export function decisionFrames(s: GlideState, action: GlideAction): GlideState[] {
  const frames: GlideState[] = [];
  let st = s;
  for (let i = 0; i < FRAMES_PER_DECISION && st.alive; i++) {
    st = advance(st, DECISION_INTERVAL / FRAMES_PER_DECISION, action === "lift" && i === 0);
    frames.push(st);
  }
  return frames.length ? frames : [s];
}

/** Runs one full decision interval. */
export function stepDecision(s: GlideState, action: GlideAction): GlideState {
  const frames = decisionFrames(s, action);
  return frames[frames.length - 1];
}

export const GATE_W = GATE_WIDTH;

export function nextGate(s: GlideState): Gate | undefined {
  return s.gates.find((g) => g.x + GATE_WIDTH >= GLIDER_X - GLIDER_RADIUS);
}

/** Predicts where the glider will be after one interval for a given action. */
export function predictY(s: GlideState, action: GlideAction): number {
  return stepDecision({ ...s, gates: [] }, action).y;
}

export function describeGlide(s: GlideState): string {
  const g = nextGate(s);
  const center = g ? (g.gapTop + g.gapBottom) / 2 : s.height / 2;
  const liftY = predictY(s, "lift");
  const coastY = predictY(s, "coast");
  const r = (n: number) => Math.round(n);
  return [
    `Side-scrolling glider game. Screen height ${s.height}px, y=0 is the top, y grows downward. Touching the top, the ground or a cliff ends the game.`,
    `Glider at y=${r(s.y)}, vertical speed ${r(s.vy)} px/s (${s.vy > 0 ? "falling" : "rising"}).`,
    g
      ? `Next opening is ${r(g.x - GLIDER_X)}px ahead, spanning y=${r(g.gapTop)} to y=${r(g.gapBottom)} (center y=${r(center)}).`
      : "No obstacle ahead.",
    `If you lift, the glider will be at y=${r(liftY)} next step. If you coast, it will be at y=${r(coastY)}.`,
    `The glider should stay close to y=${r(center)}.`,
  ].join("\n");
}

/** Simple target-tracking policy used only by the offline simulator. */
export function heuristicGlide(s: GlideState): GlideAction {
  const g = nextGate(s);
  const target = g ? (g.gapTop + g.gapBottom) / 2 + 10 : s.height / 2;
  const liftY = predictY(s, "lift");
  const coastY = predictY(s, "coast");
  return Math.abs(liftY - target) < Math.abs(coastY - target) ? "lift" : "coast";
}

export const GLIDE_INSTRUCTIONS =
  "You fly the glider. Choose the action whose predicted position is closer to the center of the next opening, without touching the top or the ground.";

export const GLIDE_OPTIONS: Record<GlideAction, string> = {
  lift: "Catch an updraft: the glider jumps upward",
  coast: "Coast: gravity pulls the glider down",
};
