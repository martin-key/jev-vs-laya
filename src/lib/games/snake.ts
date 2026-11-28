import { createRng } from "../random";

export type Direction = "up" | "down" | "left" | "right";
export interface Point {
  x: number;
  y: number;
}

export interface SnakeState {
  size: number;
  /** Head first. */
  body: Point[];
  direction: Direction;
  food: Point;
  score: number;
  steps: number;
  /** Steps since the last apple, used to end games that loop forever. */
  hunger: number;
  alive: boolean;
  deathReason?: string;
  rngState: number;
}

export const DIRECTIONS: Direction[] = ["up", "down", "left", "right"];
const DELTA: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const eq = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

function nextRandom(state: number): [number, number] {
  const rng = createRng(state);
  const value = rng();
  return [value, (state + 0x9e3779b9) >>> 0];
}

function placeFood(body: Point[], size: number, rngState: number): [Point, number] {
  const free: Point[] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (!body.some((b) => b.x === x && b.y === y)) free.push({ x, y });
  const [r, next] = nextRandom(rngState);
  return [free[Math.floor(r * free.length)] ?? { x: 0, y: 0 }, next];
}

export function createSnake(seed: number, size = 14): SnakeState {
  const mid = Math.floor(size / 2);
  const body = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  const [food, rngState] = placeFood(body, size, seed >>> 0);
  return { size, body, direction: "right", food, score: 0, steps: 0, hunger: 0, alive: true, rngState };
}

/** Moves the snake are allowed to request (no instant reversal). */
export function legalMoves(s: SnakeState): Direction[] {
  return DIRECTIONS.filter((d) => d !== OPPOSITE[s.direction]);
}

/** Whether moving in `d` would kill the snake on the next step. */
export function isDeadly(s: SnakeState, d: Direction): boolean {
  const head = s.body[0];
  const n = { x: head.x + DELTA[d].x, y: head.y + DELTA[d].y };
  if (n.x < 0 || n.y < 0 || n.x >= s.size || n.y >= s.size) return true;
  const willEat = eq(n, s.food);
  const body = willEat ? s.body : s.body.slice(0, -1);
  return body.some((b) => eq(b, n));
}

export function step(s: SnakeState, requested: Direction): SnakeState {
  if (!s.alive) return s;
  const direction = requested === OPPOSITE[s.direction] ? s.direction : requested;
  const head = s.body[0];
  const n = { x: head.x + DELTA[direction].x, y: head.y + DELTA[direction].y };
  const base = { ...s, direction, steps: s.steps + 1 };
  if (n.x < 0 || n.y < 0 || n.x >= s.size || n.y >= s.size) {
    return { ...base, alive: false, deathReason: "Hit the wall" };
  }
  const eats = eq(n, s.food);
  const rest = eats ? s.body : s.body.slice(0, -1);
  if (rest.some((b) => eq(b, n))) return { ...base, alive: false, deathReason: "Bit its own tail" };
  const body = [n, ...rest];
  if (eats) {
    const [food, rngState] = placeFood(body, s.size, s.rngState);
    return { ...base, body, food, rngState, score: s.score + 1, hunger: 0 };
  }
  const hunger = s.hunger + 1;
  if (hunger > s.size * s.size * 2) {
    return { ...base, body, hunger, alive: false, deathReason: "Starved (looping)" };
  }
  return { ...base, body, hunger };
}

/** Text description of the board sent to the models. */
export function describeSnake(s: SnakeState): string {
  const head = s.body[0];
  const dangers = legalMoves(s)
    .map((d) => `${d}: ${isDeadly(s, d) ? "DEADLY (wall or own body)" : "safe"}`)
    .join("; ");
  const dx = s.food.x - head.x;
  const dy = s.food.y - head.y;
  const towards = [
    dx > 0 ? `${dx} right` : dx < 0 ? `${-dx} left` : "",
    dy > 0 ? `${dy} down` : dy < 0 ? `${-dy} up` : "",
  ]
    .filter(Boolean)
    .join(" and ");
  return [
    `Snake game on a ${s.size}x${s.size} grid. x grows to the right, y grows downward. Walls surround the grid.`,
    `Snake head at (${head.x}, ${head.y}), moving ${s.direction}, length ${s.body.length}.`,
    `Body cells: ${s.body
      .slice(1)
      .map((b) => `(${b.x},${b.y})`)
      .join(" ")}.`,
    `Apple at (${s.food.x}, ${s.food.y}), which is ${towards || "here"} from the head.`,
    `Next-step safety: ${dangers}.`,
  ].join("\n");
}

/** Greedy-but-safe policy, used only by the offline simulator. */
export function heuristicMove(s: SnakeState, options: Direction[]): Direction {
  const head = s.body[0];
  const safe = options.filter((d) => !isDeadly(s, d));
  const pool = safe.length ? safe : options;
  const dist = (d: Direction) =>
    Math.abs(head.x + DELTA[d].x - s.food.x) + Math.abs(head.y + DELTA[d].y - s.food.y);
  return [...pool].sort((a, b) => dist(a) - dist(b))[0];
}

export const SNAKE_INSTRUCTIONS =
  "You control the snake. Pick the next move that keeps the snake alive and brings its head closer to the apple. Never pick a move marked DEADLY.";

export const SNAKE_OPTIONS: Record<Direction, string> = {
  up: "Move the head one cell up (y - 1)",
  down: "Move the head one cell down (y + 1)",
  left: "Move the head one cell left (x - 1)",
  right: "Move the head one cell right (x + 1)",
};
