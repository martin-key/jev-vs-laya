import { describe, expect, it } from "vitest";
import { classifierRequest, heuristicClassify, SAMPLE_DOCUMENTS } from "../classifier/documents";
import { createGlide, heuristicGlide, stepDecision } from "../games/glide";
import { createSnake, heuristicMove, isDeadly, legalMoves, step } from "../games/snake";

describe("snake", () => {
  it("is deterministic for a seed", () => {
    expect(createSnake(42).food).toEqual(createSnake(42).food);
  });

  it("never allows reversing", () => {
    const s = createSnake(1);
    expect(legalMoves(s)).not.toContain("left");
    expect(step(s, "left").direction).toBe("right");
  });

  it("dies when hitting a wall", () => {
    let s = createSnake(1, 6);
    for (let i = 0; i < 10 && s.alive; i++) s = step(s, "right");
    expect(s.alive).toBe(false);
    expect(s.deathReason).toMatch(/wall/);
  });

  it("detects deadly moves", () => {
    const s = {
      ...createSnake(1, 6),
      body: [
        { x: 5, y: 2 },
        { x: 4, y: 2 },
      ],
    };
    expect(isDeadly(s, "right")).toBe(true);
    expect(isDeadly(s, "up")).toBe(false);
  });

  it("heuristic eats apples", () => {
    let s = createSnake(7);
    for (let i = 0; i < 400 && s.alive; i++) s = step(s, heuristicMove(s, legalMoves(s)));
    expect(s.score).toBeGreaterThan(3);
  });
});

describe("glide", () => {
  it("falls without lift", () => {
    let s = createGlide(3);
    for (let i = 0; i < 40 && s.alive; i++) s = stepDecision(s, "coast");
    expect(s.alive).toBe(false);
  });

  it("heuristic clears several gaps", () => {
    let s = createGlide(11);
    for (let i = 0; i < 400 && s.alive; i++) s = stepDecision(s, heuristicGlide(s));
    expect(s.score).toBeGreaterThan(5);
  });
});

describe("classifier", () => {
  it("asks two questions", () => {
    const r = classifierRequest("hello");
    expect(Object.keys(r.questions)).toEqual(["docType", "team"]);
  });

  it("heuristic gets most samples right", () => {
    const right = SAMPLE_DOCUMENTS.filter((d) => {
      const g = heuristicClassify(d.body);
      return g.docType === d.expected.docType && g.team === d.expected.team;
    }).length;
    expect(right).toBeGreaterThanOrEqual(SAMPLE_DOCUMENTS.length - 2);
  });
});
