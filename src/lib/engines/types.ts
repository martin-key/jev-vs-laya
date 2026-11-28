/** Identifies one of the two engines compared in the app. */
export type EngineId = "jev" | "laya";

/** One multiple-choice question. */
export interface ChoiceQuestion<T extends string = string> {
  /** What the model should decide. */
  instructions: string;
  /** Allowed options mapped to a short description of each. */
  options: Record<T, string>;
}

/** A decision request: one state and one or more choice questions. */
export interface DecisionRequest<Q extends Record<string, string> = Record<string, string>> {
  /** Plain-text description of the situation the model decides on. */
  state: string;
  questions: { [K in keyof Q]: ChoiceQuestion<Q[K]> };
}

/** The normalised answer to one question. */
export interface ChoiceAnswer<T extends string = string> {
  choice: T;
  /** Probability per option (0..1). May be empty if the provider omits it. */
  probabilities: Partial<Record<T, number>>;
  /** Provider-reported confidence (0..1), or the top probability. */
  confidence: number;
}

/** The normalised result of one API call. */
export interface DecisionResult<Q extends Record<string, string> = Record<string, string>> {
  answers: { [K in keyof Q]: ChoiceAnswer<Q[K]> };
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  /** True when the answer came from the offline simulator instead of an API. */
  simulated: boolean;
  /** Model name echoed by the provider, if any. */
  model?: string;
}

/** Heuristic used by the offline simulator, one per question. */
export type Hints<Q extends Record<string, string>> = { [K in keyof Q]: () => Q[K] };

export interface JevConfig {
  apiKey: string;
  /** Base URL of a TypeSafe-compatible API. */
  baseUrl: string;
  model: string;
}

export interface LayaConfig {
  /** Full endpoint URL of the Laya deployment. */
  url: string;
  apiKey: string;
  /** Optional model name sent in the request body. */
  model: string;
}

export interface EngineSettings {
  jev: JevConfig;
  laya: LayaConfig;
}

export class EngineError extends Error {
  constructor(
    message: string,
    readonly engine: EngineId,
    readonly status?: number,
  ) {
    super(message);
    this.name = "EngineError";
  }
}
