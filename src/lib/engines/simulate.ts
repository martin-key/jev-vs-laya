import { buildSystemOneBody, estimateTokens } from "./protocol";
import type { ChoiceAnswer, DecisionRequest, DecisionResult, Hints } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Offline stand-in used when an engine has no credentials. It applies the
 * demo's own heuristic (`hints`) and is always labelled as simulated in the UI.
 * It says nothing about how the real models behave.
 */
export async function simulateDecision<Q extends Record<string, string>>(
  req: DecisionRequest<Q>,
  hints?: Partial<Hints<Q>>,
): Promise<DecisionResult<Q>> {
  const latencyMs = 40 + Math.random() * 70;
  await sleep(latencyMs);
  const answers = {} as DecisionResult<Q>["answers"];
  for (const id of Object.keys(req.questions) as (keyof Q)[]) {
    const options = Object.keys(req.questions[id].options) as Q[typeof id][];
    const hint = hints?.[id];
    const choice = hint ? hint() : options[Math.floor(Math.random() * options.length)];
    const rest = (1 - 0.82) / Math.max(1, options.length - 1);
    answers[id] = {
      choice,
      confidence: 0.82,
      probabilities: Object.fromEntries(options.map((o) => [o, o === choice ? 0.82 : rest])),
    } as ChoiceAnswer<Q[typeof id]>;
  }
  return {
    answers,
    latencyMs,
    inputTokens: estimateTokens(buildSystemOneBody(req.state, req.questions)),
    outputTokens: 0,
    simulated: true,
  };
}
