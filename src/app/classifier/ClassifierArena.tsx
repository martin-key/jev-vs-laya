"use client";

import { useCallback, useRef, useState } from "react";
import { PageIntro } from "@/components/ArenaControls";
import { CostRace, ENGINE_META, EngineHeading, StatsGrid } from "@/components/EnginePanel";
import { ProbabilityBars } from "@/components/ProbabilityBars";
import {
  classifierRequest,
  DOC_LABEL,
  heuristicClassify,
  SAMPLE_DOCUMENTS,
  TEAM_LABEL,
  type ClassifierQuestions,
  type DocType,
  type SampleDocument,
  type Team,
} from "@/lib/classifier/documents";
import { decide } from "@/lib/engines/client";
import type { DecisionResult, EngineId } from "@/lib/engines/types";
import { useSettings } from "@/lib/settings";
import { EMPTY_STATS, recordCall, recordError, type EngineStats } from "@/lib/stats";
import { ENGINES } from "@/lib/useArena";

type Result = DecisionResult<ClassifierQuestions>;

interface Routed {
  key: number;
  docTitle: string;
  docType: DocType;
  team: Team;
  correct?: boolean;
}

interface Lane {
  stats: EngineStats;
  last?: Result;
  pending: boolean;
  routed: Routed[];
  graded: number;
  correct: number;
}

const EMPTY_LANE: Lane = { stats: EMPTY_STATS, pending: false, routed: [], graded: 0, correct: 0 };

export function ClassifierArena() {
  const { settings } = useSettings();
  const [selected, setSelected] = useState<SampleDocument | null>(SAMPLE_DOCUMENTS[0]);
  const [text, setText] = useState(SAMPLE_DOCUMENTS[0].body);
  const [lanes, setLanes] = useState<Record<EngineId, Lane>>({ jev: EMPTY_LANE, laya: EMPTY_LANE });
  const [batch, setBatch] = useState<{ done: number; total: number } | null>(null);
  const keyRef = useRef(0);

  const runOne = useCallback(
    async (engine: EngineId, body: string, title: string, expected?: SampleDocument["expected"]) => {
      setLanes((l) => ({ ...l, [engine]: { ...l[engine], pending: true } }));
      const guess = heuristicClassify(body);
      try {
        const r = await decide(engine, settings, classifierRequest(body), {
          docType: () => guess.docType,
          team: () => guess.team,
        });
        const correct = expected
          ? r.answers.docType.choice === expected.docType && r.answers.team.choice === expected.team
          : undefined;
        const routed: Routed = {
          key: ++keyRef.current,
          docTitle: title,
          docType: r.answers.docType.choice,
          team: r.answers.team.choice,
          correct,
        };
        setLanes((l) => {
          const lane = l[engine];
          return {
            ...l,
            [engine]: {
              ...lane,
              pending: false,
              last: r,
              stats: recordCall(lane.stats, r),
              routed: [routed, ...lane.routed].slice(0, 40),
              graded: lane.graded + (expected ? 1 : 0),
              correct: lane.correct + (correct ? 1 : 0),
            },
          };
        });
      } catch (err) {
        setLanes((l) => ({
          ...l,
          [engine]: {
            ...l[engine],
            pending: false,
            stats: recordError(l[engine].stats, (err as Error).message),
          },
        }));
      }
    },
    [settings],
  );

  const classify = () => {
    const title = selected && selected.body === text ? selected.title : "Custom document";
    const expected = selected && selected.body === text ? selected.expected : undefined;
    ENGINES.forEach((e) => void runOne(e, text, title, expected));
  };

  const runAll = async () => {
    setBatch({ done: 0, total: SAMPLE_DOCUMENTS.length });
    for (const [i, doc] of SAMPLE_DOCUMENTS.entries()) {
      setSelected(doc);
      setText(doc.body);
      await Promise.all(ENGINES.map((e) => runOne(e, doc.body, doc.title, doc.expected)));
      setBatch({ done: i + 1, total: SAMPLE_DOCUMENTS.length });
    }
    setTimeout(() => setBatch(null), 1500);
  };

  const busy = batch !== null || ENGINES.some((e) => lanes[e].pending);

  return (
    <>
      <PageIntro kicker="Demo 1 · Document routing" title="Classify it, then route it">
        Each document goes to both models in one call with two questions: what kind of document is it, and
        which team should handle it. Pick a sample, paste your own, or run the whole set to compare accuracy.
      </PageIntro>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section className="card flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_DOCUMENTS.map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  setSelected(d);
                  setText(d.body);
                }}
                className={`rounded-full border px-2.5 py-1 text-xs transition ${
                  selected?.id === d.id && text === d.body
                    ? "text-text border-white/30 bg-white/10"
                    : "border-line text-muted hover:text-text"
                }`}
              >
                {d.title}
              </button>
            ))}
          </div>
          <label className="flex flex-1 flex-col gap-2">
            <span className="text-muted flex items-center justify-between text-xs">
              <span>Document text</span>
              {selected && selected.body === text ? (
                <span>
                  Expected: {DOC_LABEL[selected.expected.docType]} → {TEAM_LABEL[selected.expected.team]}
                </span>
              ) : (
                <span>Custom text (not graded)</span>
              )}
            </span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={12}
              className="border-line bg-bg/60 min-h-64 flex-1 resize-y rounded-xl border p-3 font-mono text-[12.5px] leading-relaxed outline-none focus:border-white/30"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={classify} disabled={busy || !text.trim()} className="btn-primary">
              Classify with both
            </button>
            <button
              onClick={runAll}
              disabled={busy}
              className="border-line text-muted hover:text-text rounded-full border px-4 py-2 text-sm disabled:opacity-50"
            >
              {batch ? `Running ${batch.done}/${batch.total}…` : `Run all ${SAMPLE_DOCUMENTS.length} samples`}
            </button>
            <button
              onClick={() => setLanes({ jev: EMPTY_LANE, laya: EMPTY_LANE })}
              disabled={busy}
              className="text-muted hover:text-text ml-auto text-xs disabled:opacity-50"
            >
              Reset
            </button>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          {ENGINES.map((e) => (
            <EngineResult key={e} engine={e} lane={lanes[e]} />
          ))}
        </div>
      </div>

      <section className="card mt-4 p-4 sm:p-5">
        <h3 className="mb-3 text-sm font-semibold">Team inboxes</h3>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {(Object.keys(TEAM_LABEL) as Team[]).map((team) => (
            <div key={team} className="border-line min-h-32 rounded-xl border bg-black/20 p-2.5">
              <div className="mb-2 text-xs font-medium">{TEAM_LABEL[team]}</div>
              <div className="flex flex-col gap-1">
                {ENGINES.flatMap((e) =>
                  lanes[e].routed
                    .filter((r) => r.team === team)
                    .slice(0, 6)
                    .map((r) => (
                      <div
                        key={`${e}-${r.key}`}
                        className="slide-in flex items-center gap-1.5 rounded-md bg-white/5 px-2 py-1 text-[11px]"
                        title={`${ENGINE_META[e].name}: ${DOC_LABEL[r.docType]}`}
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${ENGINE_META[e].bg}`} />
                        <span className="truncate">{r.docTitle}</span>
                        {r.correct !== undefined && (
                          <span className={`ml-auto ${r.correct ? "text-emerald-300" : "text-red-300"}`}>
                            {r.correct ? "✓" : "✗"}
                          </span>
                        )}
                      </div>
                    )),
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-4">
        <CostRace stats={{ jev: lanes.jev.stats, laya: lanes.laya.stats }} />
      </div>
    </>
  );
}

function EngineResult({ engine, lane }: { engine: EngineId; lane: Lane }) {
  const meta = ENGINE_META[engine];
  const a = lane.last?.answers;
  return (
    <section className={`card flex flex-col gap-4 p-4 sm:p-5 ${meta.border}`}>
      <EngineHeading engine={engine} running={lane.pending} />
      <div className="border-line rounded-xl border bg-black/20 p-3">
        <div className="text-muted text-[10px] tracking-wider uppercase">Routed to</div>
        <div className={`mt-1 text-xl font-semibold ${meta.text}`}>
          {lane.pending ? "Thinking…" : a ? TEAM_LABEL[a.team.choice] : "–"}
        </div>
        <div className="text-muted mt-0.5 text-xs">
          {a
            ? `${DOC_LABEL[a.docType.choice]} · ${Math.round(lane.last?.latencyMs ?? 0)} ms`
            : "No document yet"}
        </div>
      </div>
      <div>
        <div className="text-muted mb-2 text-xs">Document type</div>
        <ProbabilityBars
          probabilities={a?.docType.probabilities ?? {}}
          labels={DOC_LABEL}
          choice={a?.docType.choice}
          color={meta.hex}
        />
      </div>
      <div>
        <div className="text-muted mb-2 text-xs">Team</div>
        <ProbabilityBars
          probabilities={a?.team.probabilities ?? {}}
          labels={TEAM_LABEL}
          choice={a?.team.choice}
          color={meta.hex}
        />
      </div>
      {lane.graded > 0 && (
        <div className="text-muted text-xs">
          Accuracy on samples:{" "}
          <span className={`font-mono ${meta.text}`}>
            {lane.correct}/{lane.graded} ({Math.round((lane.correct / lane.graded) * 100)}%)
          </span>
        </div>
      )}
      <StatsGrid engine={engine} stats={lane.stats} compact />
    </section>
  );
}
