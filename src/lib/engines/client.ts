import { buildSystemOneBody, estimateTokens, parseChoiceResponse } from "./protocol";
import { simulateDecision } from "./simulate";
import {
  EngineError,
  type DecisionRequest,
  type DecisionResult,
  type EngineId,
  type EngineSettings,
  type Hints,
} from "./types";

export const DEFAULT_SETTINGS: EngineSettings = {
  jev: { apiKey: "", baseUrl: "https://api.typesafe.ai", model: "jev-latest" },
  laya: { url: "https://api.laya-ai.com/v1/systemone", apiKey: "", model: "" },
};

/** Whether the engine has enough configuration to call a real API. */
export function isConfigured(engine: EngineId, s: EngineSettings): boolean {
  return engine === "jev"
    ? Boolean(s.jev.apiKey.trim() && s.jev.baseUrl.trim())
    : Boolean(s.laya.url.trim() && s.laya.apiKey.trim());
}

export function endpointFor(engine: EngineId, s: EngineSettings): string {
  if (engine === "laya") return s.laya.url.trim();
  return `${s.jev.baseUrl.trim().replace(/\/+$/, "")}/v1/systemone`;
}

/**
 * Sends one decision request to an engine. Falls back to the offline
 * simulator when the engine has no credentials, so every demo works out of
 * the box.
 */
export async function decide<Q extends Record<string, string>>(
  engine: EngineId,
  settings: EngineSettings,
  req: DecisionRequest<Q>,
  hints?: Partial<Hints<Q>>,
  signal?: AbortSignal,
): Promise<DecisionResult<Q>> {
  if (!isConfigured(engine, settings)) return simulateDecision(req, hints);

  const cfg = engine === "jev" ? settings.jev : settings.laya;
  const body = buildSystemOneBody(req.state, req.questions, cfg.model.trim() || undefined);
  const started = performance.now();
  let res: Response;
  try {
    const endpoint = endpointFor(engine, settings);
    const proxy = process.env.NEXT_PUBLIC_DEV_PROXY;
    res = await fetch(proxy || endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey.trim()}`,
        "Content-Type": "application/json",
        ...(proxy ? { "x-proxy-target": endpoint } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new EngineError(
      process.env.NEXT_PUBLIC_DEV_PROXY
        ? "Network error. Check that the dev server is still running."
        : "Network error. The API may not allow browser requests (CORS). Run the app with npm run dev, or see the README for proxy options.",
      engine,
    );
  }
  const latencyMs = performance.now() - started;
  const text = await res.text();
  if (!res.ok) {
    throw new EngineError(`HTTP ${res.status}: ${text.slice(0, 200)}`, engine, res.status);
  }
  const optionsById = Object.fromEntries(
    Object.entries(req.questions).map(([id, q]) => [id, Object.keys(q.options)]),
  );
  let parsed;
  try {
    parsed = parseChoiceResponse(JSON.parse(text), optionsById);
  } catch (err) {
    throw new EngineError((err as Error).message, engine);
  }
  return {
    answers: parsed.answers as DecisionResult<Q>["answers"],
    latencyMs,
    inputTokens: parsed.inputTokens ?? estimateTokens(body),
    outputTokens: parsed.outputTokens ?? 0,
    simulated: false,
    model: parsed.model,
  };
}
