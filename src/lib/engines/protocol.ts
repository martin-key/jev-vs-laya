import type { ChoiceQuestion } from "./types";

/**
 * Builds a request body in the TypeSafe "System One" format
 * (`POST /v1/systemone`), see https://docs.typesafe.ai/introduction/quickstart.
 */
export function buildSystemOneBody(state: string, questions: Record<string, ChoiceQuestion>, model?: string) {
  return {
    ...(model ? { model } : {}),
    state,
    questions: Object.fromEntries(
      Object.entries(questions).map(([id, q]) => [
        id,
        { type: "choice", instructions: q.instructions, criteria: q.options },
      ]),
    ),
  };
}

export interface ParsedAnswer {
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
}

export interface ParsedResponse {
  answers: Record<string, ParsedAnswer>;
  inputTokens?: number;
  outputTokens?: number;
  model?: string;
}

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

function toProbabilities(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isObject(v)) {
    for (const [k, p] of Object.entries(v)) if (typeof p === "number") out[k] = p;
  } else if (Array.isArray(v)) {
    for (const item of v) {
      if (!isObject(item)) continue;
      const key = item.value ?? item.label ?? item.choice ?? item.name;
      const p = item.probability ?? item.p;
      if (typeof key === "string" && typeof p === "number") out[key] = p;
    }
  }
  return out;
}

function pickAnswer(answers: unknown, id: string, index: number): Json | undefined {
  if (Array.isArray(answers)) {
    const named = answers.find((a) => isObject(a) && a.name === id);
    const item = named ?? answers[index];
    return isObject(item) ? item : undefined;
  }
  if (isObject(answers)) {
    const direct = answers[id];
    return isObject(direct) ? direct : undefined;
  }
  return undefined;
}

/**
 * Parses a decision response. Accepts the TypeSafe shape
 * (`answers: { id: { choice, probabilities, confidence } }`) and the
 * array shape used by OpenAI-style `/v1/decisions` gateways.
 */
export function parseChoiceResponse(data: unknown, questions: Record<string, string[]>): ParsedResponse {
  if (!isObject(data)) throw new Error("Response is not a JSON object");
  const raw = data.answers ?? data.choices ?? data.results;
  const answers: Record<string, ParsedAnswer> = {};
  Object.entries(questions).forEach(([id, options], i) => {
    const answer = pickAnswer(raw, id, i);
    if (!answer) throw new Error(`Response has no answer for "${id}"`);
    answers[id] = parseAnswer(answer, options);
  });
  const usage = isObject(data.usage) ? data.usage : {};
  return {
    answers,
    inputTokens: typeof usage.input_tokens === "number" ? usage.input_tokens : undefined,
    outputTokens: typeof usage.output_tokens === "number" ? usage.output_tokens : undefined,
    model: typeof data.model === "string" ? data.model : undefined,
  };
}

function parseAnswer(answer: Json, options: string[]): ParsedAnswer {
  const probabilities = toProbabilities(answer.probabilities);
  let choice = [answer.choice, answer.value, answer.label].find((c): c is string => typeof c === "string");
  if (!choice) {
    const best = Object.entries(probabilities).sort((a, b) => b[1] - a[1])[0];
    choice = best?.[0];
  }
  if (!choice || !options.includes(choice)) {
    throw new Error(`Unexpected choice: ${String(choice)}`);
  }
  const confidence = typeof answer.confidence === "number" ? answer.confidence : (probabilities[choice] ?? 1);
  return { choice, probabilities, confidence };
}

/** Rough token estimate (≈4 characters per token) used when usage is missing. */
export function estimateTokens(body: unknown): number {
  return Math.ceil(JSON.stringify(body).length / 4);
}
