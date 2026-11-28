import { describe, expect, it } from "vitest";
import { buildSystemOneBody, parseChoiceResponse } from "../engines/protocol";

describe("buildSystemOneBody", () => {
  it("builds a TypeSafe System One request", () => {
    const body = buildSystemOneBody(
      "state",
      { move: { instructions: "Pick", options: { up: "Go up", down: "Go down" } } },
      "jev-latest",
    );
    expect(body).toEqual({
      model: "jev-latest",
      state: "state",
      questions: {
        move: { type: "choice", instructions: "Pick", criteria: { up: "Go up", down: "Go down" } },
      },
    });
  });

  it("omits the model when not set", () => {
    expect(buildSystemOneBody("s", {})).not.toHaveProperty("model");
  });
});

describe("parseChoiceResponse", () => {
  it("parses the TypeSafe answers map", () => {
    const r = parseChoiceResponse(
      {
        model: "jev-1.13.0",
        answers: {
          move: { type: "choice", choice: "up", confidence: 0.9, probabilities: { up: 0.9, down: 0.1 } },
        },
        usage: { input_tokens: 120, output_tokens: 5 },
      },
      { move: ["up", "down"] },
    );
    expect(r.answers.move).toEqual({ choice: "up", confidence: 0.9, probabilities: { up: 0.9, down: 0.1 } });
    expect(r.inputTokens).toBe(120);
    expect(r.model).toBe("jev-1.13.0");
  });

  it("parses an array of named answers", () => {
    const r = parseChoiceResponse(
      {
        answers: [
          {
            name: "move",
            type: "choice",
            value: "down",
            probabilities: [{ value: "down", probability: 0.7 }],
          },
        ],
      },
      { move: ["up", "down"] },
    );
    expect(r.answers.move.choice).toBe("down");
    expect(r.answers.move.confidence).toBe(0.7);
  });

  it("falls back to the most probable option", () => {
    const r = parseChoiceResponse(
      { answers: { move: { probabilities: { up: 0.2, down: 0.8 } } } },
      { move: ["up", "down"] },
    );
    expect(r.answers.move.choice).toBe("down");
  });

  it("rejects choices that were not offered", () => {
    expect(() =>
      parseChoiceResponse({ answers: { move: { choice: "sideways" } } }, { move: ["up", "down"] }),
    ).toThrow(/Unexpected choice/);
  });
});
