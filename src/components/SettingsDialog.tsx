"use client";

import { useEffect, useRef, useState } from "react";
import { decide, DEFAULT_SETTINGS, isConfigured } from "@/lib/engines/client";
import type { EngineId, EngineSettings } from "@/lib/engines/types";
import { useSettings } from "@/lib/settings";

type TestState = { status: "idle" | "running" | "ok" | "error"; message?: string };

export function SettingsDialog() {
  const { settings, save, clear, dialogOpen, setDialogOpen } = useSettings();
  const [draft, setDraft] = useState<EngineSettings>(settings);
  const [tests, setTests] = useState<Record<EngineId, TestState>>({
    jev: { status: "idle" },
    laya: { status: "idle" },
  });
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (dialogOpen && !el.open) {
      setDraft(settings);
      setTests({ jev: { status: "idle" }, laya: { status: "idle" } });
      el.showModal();
    } else if (!dialogOpen && el.open) {
      el.close();
    }
  }, [dialogOpen, settings]);

  const set = <E extends EngineId>(engine: E, key: keyof EngineSettings[E], value: string) =>
    setDraft((d) => ({ ...d, [engine]: { ...d[engine], [key]: value } }));

  async function test(engine: EngineId) {
    setTests((t) => ({ ...t, [engine]: { status: "running" } }));
    const probe: EngineSettings = draft;
    const configured = engine === "jev" ? draft.jev.apiKey.trim() : isConfigured("laya", draft);
    if (!configured) {
      setTests((t) => ({ ...t, [engine]: { status: "error", message: "Fill in the fields first." } }));
      return;
    }
    try {
      const r = await decide(engine, probe, {
        state: "The traffic light in front of the car just turned red.",
        questions: {
          action: {
            instructions: "What should the driver do?",
            options: { stop: "Brake and stop", go: "Keep driving" },
          },
        },
      });
      setTests((t) => ({
        ...t,
        [engine]: {
          status: "ok",
          message: `Answered "${r.answers.action.choice}" in ${Math.round(r.latencyMs)} ms${r.model ? ` (${r.model})` : ""}.`,
        },
      }));
    } catch (err) {
      setTests((t) => ({ ...t, [engine]: { status: "error", message: (err as Error).message } }));
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={() => setDialogOpen(false)}
      onClick={(e) => e.target === ref.current && setDialogOpen(false)}
      className="border-line bg-surface text-text m-auto w-[min(640px,calc(100vw-2rem))] rounded-3xl border p-0 shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          save(draft);
          setDialogOpen(false);
        }}
        className="flex flex-col gap-6 p-6 sm:p-8"
      >
        <div>
          <h2 className="text-xl font-semibold tracking-tight">API keys</h2>
          <p className="text-muted mt-1 text-sm">
            Saved in this browser&apos;s local storage only. Requests go straight from your browser to each
            endpoint. Without a key, that engine runs in a clearly labelled simulation.
          </p>
        </div>

        <fieldset className="border-jev/25 bg-jev/5 flex flex-col gap-3 rounded-2xl border p-4">
          <legend className="text-jev px-2 text-sm font-semibold">Jev · TypeSafe</legend>
          <Field
            label="API key"
            type="password"
            value={draft.jev.apiKey}
            onChange={(v) => set("jev", "apiKey", v)}
            placeholder="ts_…"
            hint={
              <>
                Get one at{" "}
                <a
                  className="underline"
                  href="https://console.typesafe.ai/keys"
                  target="_blank"
                  rel="noopener"
                >
                  console.typesafe.ai
                </a>
              </>
            }
          />
          <details className="text-sm">
            <summary className="text-muted hover:text-text cursor-pointer">Advanced</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field
                label="Base URL"
                value={draft.jev.baseUrl}
                onChange={(v) => set("jev", "baseUrl", v)}
                placeholder={DEFAULT_SETTINGS.jev.baseUrl}
                hint="Any TypeSafe-compatible API, e.g. a CORS proxy or https://ai-gateway.vercel.sh/typesafe"
              />
              <Field
                label="Model"
                value={draft.jev.model}
                onChange={(v) => set("jev", "model", v)}
                placeholder={DEFAULT_SETTINGS.jev.model}
              />
            </div>
          </details>
          <TestRow state={tests.jev} onTest={() => test("jev")} />
        </fieldset>

        <fieldset className="border-laya/25 bg-laya/5 flex flex-col gap-3 rounded-2xl border p-4">
          <legend className="text-laya px-2 text-sm font-semibold">Laya</legend>
          <Field
            label="Endpoint URL"
            value={draft.laya.url}
            onChange={(v) => set("laya", "url", v)}
            placeholder={DEFAULT_SETTINGS.laya.url}
            hint="Laya's System One endpoint. For a local Laya use e.g. http://localhost:8000/v1/systemone; it is called straight from the browser and needs no key unless it requires one."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="API key"
              type="password"
              value={draft.laya.apiKey}
              onChange={(v) => set("laya", "apiKey", v)}
            />
            <Field
              label="Model (optional)"
              value={draft.laya.model}
              onChange={(v) => set("laya", "model", v)}
              placeholder="leave empty to omit"
            />
          </div>
          <TestRow state={tests.laya} onTest={() => test("laya")} />
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              clear();
              setDraft(DEFAULT_SETTINGS);
            }}
            className="text-muted text-sm hover:text-red-300"
          >
            Forget saved keys
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="text-muted hover:text-text rounded-full px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-text text-bg rounded-full px-5 py-2 text-sm font-semibold transition hover:bg-white"
            >
              Save
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: "text" | "password";
  placeholder?: string;
  hint?: React.ReactNode;
}) {
  const [reveal, setReveal] = useState(false);
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="relative">
        <input
          type={type === "password" && !reveal ? "password" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          className="border-line bg-bg/60 w-full rounded-xl border px-3 py-2 font-mono text-[13px] transition outline-none placeholder:text-white/25 focus:border-white/30"
        />
        {type === "password" && (
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            className="text-muted hover:text-text absolute inset-y-0 right-2 my-auto h-6 rounded px-2 text-xs"
          >
            {reveal ? "Hide" : "Show"}
          </button>
        )}
      </span>
      {hint && <span className="text-muted/80 text-xs">{hint}</span>}
    </label>
  );
}

function TestRow({ state, onTest }: { state: TestState; onTest: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      <button
        type="button"
        onClick={onTest}
        disabled={state.status === "running"}
        className="border-line rounded-full border px-3 py-1 hover:bg-white/5 disabled:opacity-50"
      >
        {state.status === "running" ? "Testing…" : "Test connection"}
      </button>
      {state.message && (
        <span className={state.status === "ok" ? "text-emerald-300" : "text-red-300"}>{state.message}</span>
      )}
    </div>
  );
}
