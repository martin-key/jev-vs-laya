"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** True when the visitor asked the OS for less motion. */
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Cycles 0..n-1 every `ms`, paused when reduced motion is on. */
function useCycle(n: number, ms: number) {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), ms);
    return () => clearInterval(t);
  }, [n, ms, reduced]);
  return [i, setI] as const;
}

/* ------------------------------------------------------------------ */
/* Hero: state + questions flow into the model, typed answers come out */
/* ------------------------------------------------------------------ */

export function HeroFlow() {
  return (
    <svg viewBox="0 0 900 300" className="h-auto w-full" role="img" aria-labelledby="hero-flow-title">
      <title id="hero-flow-title">
        A support ticket and three typed questions go into the decision model in one pass. Out come three
        typed answers: a choice, a score and a yes-or-no probability.
      </title>
      <defs>
        <linearGradient id="hf-core" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c3aed" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0891b2" stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id="hf-glow">
          <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.5" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Input: the state */}
      <g className="float-y">
        <rect x="16" y="30" width="230" height="150" rx="16" fill="#131624" stroke="rgba(255,255,255,0.14)" />
        <text x="36" y="58" fontSize="12" fill="#8b90a7" fontFamily="var(--font-geist-mono)">
          state
        </text>
        <text x="36" y="86" fontSize="13" fill="#eef0f7">
          &ldquo;I was charged twice
        </text>
        <text x="36" y="106" fontSize="13" fill="#eef0f7">
          for March. Refund it
        </text>
        <text x="36" y="126" fontSize="13" fill="#eef0f7">
          or we cancel.&rdquo;
        </text>
        <rect x="36" y="146" width="70" height="18" rx="9" fill="rgba(255,255,255,0.06)" />
        <text x="71" y="159" fontSize="10" fill="#8b90a7" textAnchor="middle">
          any text / JSON
        </text>
      </g>

      {/* Input: the questions */}
      <g>
        <rect x="16" y="198" width="230" height="84" rx="16" fill="#131624" stroke="rgba(255,255,255,0.14)" />
        <text x="36" y="224" fontSize="12" fill="#8b90a7" fontFamily="var(--font-geist-mono)">
          questions
        </text>
        {[
          ["team?", "#a78bfa", 36],
          ["urgency?", "#2dd4bf", 104],
          ["churn?", "#1d9cff", 186],
        ].map(([label, color, x]) => (
          <g key={label as string}>
            <rect
              x={x as number}
              y="238"
              width={label === "urgency?" ? 72 : 58}
              height="26"
              rx="13"
              fill="none"
              stroke={color as string}
              strokeOpacity="0.7"
            />
            <text
              x={(x as number) + (label === "urgency?" ? 36 : 29)}
              y="255"
              fontSize="11"
              fill={color as string}
              textAnchor="middle"
            >
              {label}
            </text>
          </g>
        ))}
      </g>

      {/* Flow into the model */}
      <path
        d="M250 105 C300 105 300 150 345 150"
        stroke="#a78bfa"
        strokeWidth="2"
        fill="none"
        className="dash-flow"
      />
      <path
        d="M250 240 C300 240 300 150 345 150"
        stroke="#2dd4bf"
        strokeWidth="2"
        fill="none"
        className="dash-flow"
      />

      {/* The model */}
      <circle cx="450" cy="150" r="120" fill="url(#hf-glow)" className="core-pulse" />
      <rect
        x="350"
        y="90"
        width="200"
        height="120"
        rx="26"
        fill="url(#hf-core)"
        stroke="rgba(255,255,255,0.25)"
      />
      <rect x="360" y="100" width="180" height="100" rx="20" fill="#0d0f17" fillOpacity="0.7" />
      <text x="450" y="140" textAnchor="middle" fontSize="18" fontWeight="600" fill="#eef0f7">
        Jev / Laya
      </text>
      <text x="450" y="162" textAnchor="middle" fontSize="11" fill="#8b90a7">
        one forward pass
      </text>
      <text x="450" y="179" textAnchor="middle" fontSize="11" fill="#8b90a7">
        ~0.03 to 0.5 s · no text generated
      </text>

      {/* Flow out to the answers */}
      {[60, 150, 240].map((y) => (
        <path
          key={y}
          d={`M555 150 C600 150 600 ${y} 640 ${y}`}
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="2"
          fill="none"
          className="dash-flow"
        />
      ))}

      {/* Typed answers */}
      {[
        { y: 35, type: "choice", value: "billing", sub: "p = 0.95", color: "#a78bfa", delay: "0s" },
        { y: 125, type: "score", value: "2.4 of 3", sub: "urgent", color: "#2dd4bf", delay: "0.25s" },
        { y: 215, type: "noul", value: "0.97", sub: "P(yes)", color: "#1d9cff", delay: "0.5s" },
      ].map((a) => (
        <g key={a.type} className="chip-in" style={{ animationDelay: a.delay }}>
          <rect
            x="645"
            y={a.y}
            width="240"
            height="50"
            rx="12"
            fill="#131624"
            stroke={a.color}
            strokeOpacity="0.8"
          />
          <text x="662" y={a.y + 30} fontSize="11" fill="#8b90a7" fontFamily="var(--font-geist-mono)">
            {a.type}
          </text>
          <text x="728" y={a.y + 31} fontSize="16" fontWeight="600" fill="#eef0f7">
            {a.value}
          </text>
          <text x="872" y={a.y + 30} fontSize="11" fill={a.color} textAnchor="end">
            {a.sub}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------- */
/* System 2 vs System 1: a chat LLM types, a decision model snaps */
/* ------------------------------------------------------------- */

export function RaceLanes() {
  return (
    <div className="grid min-w-0 gap-3 [&>*]:min-w-0">
      <div className="card p-5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">
            <span className="text-text font-semibold">Chat LLM</span> · System 2, writes token by token
          </span>
          <span className="text-muted tabular">~2 to 30 s</span>
        </div>
        <div className="bg-bg/60 border-line mt-3 flex overflow-hidden rounded-lg border p-3 font-mono text-[13px] leading-relaxed">
          <span className="text-muted shrink-0">&gt;&nbsp;</span>
          <span className="type-out min-w-0">
            Sure! This looks like a billing issue. The customer seems upset and may cancel, so I&apos;d…
          </span>
          <span className="caret text-text shrink-0">▍</span>
        </div>
        <p className="text-muted mt-2 text-xs">
          Then your code has to parse that sentence, and hope it said what you needed.
        </p>
      </div>
      <div className="card border-jev/30 p-5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">
            <span className="text-gradient-jev font-semibold">Decision model</span> · System 1, answers in one
            pass
          </span>
          <span className="text-laya tabular">~0.03 to 0.5 s</span>
        </div>
        <div className="bg-bg/60 border-line mt-3 rounded-lg border p-3 font-mono text-[13px] leading-relaxed">
          <div className="snap-in">
            <span className="text-jev">team</span> <span className="text-muted">=</span> billing{" "}
            <span className="text-muted">(0.95)</span>
            <span className="text-muted"> · </span>
            <span className="text-laya">urgency</span> <span className="text-muted">=</span> 2.4
            <span className="text-muted"> · </span>
            <span className="text-encorp">churn</span> <span className="text-muted">=</span> 0.97
          </div>
        </div>
        <p className="text-muted mt-2 text-xs">
          Typed, with probabilities. Your code branches on it directly.
        </p>
      </div>
    </div>
  );
}

/* --------------------------------------- */
/* The three question types, as mini charts */
/* --------------------------------------- */

export function ChoiceViz() {
  const rows: [string, number][] = [
    ["billing", 0.95],
    ["technical", 0.03],
    ["other", 0.02],
  ];
  return (
    <div className="space-y-2" aria-hidden>
      {rows.map(([k, p], i) => (
        <div key={k} className="flex items-center gap-2 text-xs">
          <span className="text-muted w-16 shrink-0 font-mono">{k}</span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/5">
            <div
              className="grow-x h-full rounded-full bg-gradient-to-r from-violet-300 to-violet-600"
              style={{ width: `${Math.max(p * 100, 3)}%`, animationDelay: `${i * 0.12}s` }}
            />
          </div>
          <span className="tabular w-9 text-right">{p.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

export function ScoreViz() {
  const levels = ["week", "days", "today", "now"];
  const score = 2.4;
  return (
    <div aria-hidden>
      <div className="relative mt-3 h-2.5 rounded-full bg-gradient-to-r from-teal-900 via-teal-500 to-cyan-300">
        <div
          className="border-bg absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 bg-white shadow-[0_0_0_4px_rgba(45,212,191,0.25)] transition-[left] duration-700"
          style={{ left: `${(score / 3) * 100}%` }}
        />
      </div>
      <div className="text-muted mt-3 flex justify-between font-mono text-[11px]">
        {levels.map((l, i) => (
          <span key={l}>
            {i} {l}
          </span>
        ))}
      </div>
      <p className="mt-2 text-center text-xs">
        score <span className="tabular font-semibold">2.4</span> = probability-weighted level
      </p>
    </div>
  );
}

export function NoulViz({ p = 0.97 }: { p?: number }) {
  // A half-circle gauge; the arc length shows P(true).
  const r = 52;
  const len = Math.PI * r;
  return (
    <svg viewBox="0 0 140 84" className="mx-auto h-24 w-auto" aria-hidden>
      <path
        d="M18 74 A52 52 0 0 1 122 74"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="12"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M18 74 A52 52 0 0 1 122 74"
        stroke="#1d9cff"
        strokeWidth="12"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${len * p} ${len}`}
        style={{ transition: "stroke-dasharray 0.8s ease" }}
      />
      <text x="70" y="66" textAnchor="middle" fontSize="20" fontWeight="600" fill="#eef0f7">
        {p.toFixed(2)}
      </text>
      <text x="70" y="82" textAnchor="middle" fontSize="9" fill="#8b90a7">
        P(true)
      </text>
    </svg>
  );
}

/* ------------------------------------------------ */
/* Laya's engine: the input settles in a valley      */
/* ------------------------------------------------ */

export function ValleyDiagram() {
  const reduced = useReducedMotion();
  // Energy landscape with three valleys; the deepest one is the answer.
  const curve =
    "M20 70 C70 70 80 150 120 150 C160 150 170 60 220 60 C270 60 280 205 330 205 C380 205 390 80 440 80 C490 80 500 130 540 130 C580 130 590 70 620 70";
  return (
    <svg viewBox="0 0 640 260" className="h-auto w-full" role="img" aria-labelledby="valley-title">
      <title id="valley-title">
        Each possible answer is a valley. The input is dropped in as a particle, rolls, and settles in the
        deepest valley, which is the answer. How deep it settles gives the probability.
      </title>
      <defs>
        <linearGradient id="valley-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2dd4bf" stopOpacity="0.22" />
          <stop offset="1" stopColor="#2dd4bf" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${curve} L620 250 L20 250 Z`} fill="url(#valley-fill)" />
      <path d={curve} stroke="#2dd4bf" strokeWidth="2.5" fill="none" />
      {[
        [120, 150, "technical", "0.03"],
        [330, 205, "billing", "0.95"],
        [540, 130, "other", "0.02"],
      ].map(([x, y, label, p]) => (
        <g key={label as string}>
          <text
            x={x as number}
            y={(y as number) + 30}
            textAnchor="middle"
            fontSize="13"
            fill={label === "billing" ? "#eef0f7" : "#8b90a7"}
            fontWeight={label === "billing" ? 600 : 400}
          >
            {label}
          </text>
          <text
            x={x as number}
            y={(y as number) + 46}
            textAnchor="middle"
            fontSize="11"
            fill={label === "billing" ? "#2dd4bf" : "#8b90a7"}
          >
            p {p}
          </text>
        </g>
      ))}
      {/* The particle: drops in, overshoots once, settles in the billing valley.
          SMIL ignores the reduced-motion media query, so draw it at rest instead. */}
      {reduced ? (
        <circle cx="330" cy="196" r="9" fill="#eef0f7" stroke="#0891b2" strokeWidth="3" />
      ) : (
        <circle r="9" fill="#eef0f7" stroke="#0891b2" strokeWidth="3">
          <animateMotion
            dur="5s"
            repeatCount="indefinite"
            keyPoints="0.30;0.43;0.62;0.47;0.55;0.505;0.515;0.51;0.51"
            keyTimes="0;0.12;0.28;0.42;0.54;0.64;0.72;0.8;1"
            calcMode="spline"
            keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0 0 1 1"
            path={curve}
          />
        </circle>
      )}
      <text x="220" y="40" textAnchor="middle" fontSize="11" fill="#8b90a7">
        input dropped in here
      </text>
    </svg>
  );
}

/* -------------------------------------------------------------- */
/* Playground: pick an example and watch the typed answers come in */
/* -------------------------------------------------------------- */

type Example = {
  label: string;
  text: string;
  team: [string, number][];
  urgency: number;
  churn: number;
};

const EXAMPLES: Example[] = [
  {
    label: "Angry billing ticket",
    text: "I was charged twice for March. Refund it today or we cancel.",
    team: [
      ["billing", 0.95],
      ["technical", 0.02],
      ["other", 0.03],
    ],
    urgency: 2.6,
    churn: 0.97,
  },
  {
    label: "Bug report",
    text: "Since this morning the export button returns a 500 error for every report.",
    team: [
      ["billing", 0.02],
      ["technical", 0.94],
      ["other", 0.04],
    ],
    urgency: 2.1,
    churn: 0.12,
  },
  {
    label: "Friendly question",
    text: "Hi! Is there a way to change the colour of my dashboard? No rush.",
    team: [
      ["billing", 0.04],
      ["technical", 0.31],
      ["other", 0.65],
    ],
    urgency: 0.3,
    churn: 0.03,
  },
];

export function Playground() {
  const [i, setI] = useState(0);
  const ex = EXAMPLES[i];
  const top = ex.team.reduce((a, b) => (b[1] > a[1] ? b : a));
  return (
    <div className="card overflow-hidden">
      <div
        className="border-line flex flex-wrap gap-2 border-b p-4"
        role="tablist"
        aria-label="Example inputs"
      >
        {EXAMPLES.map((e, k) => (
          <button
            key={e.label}
            type="button"
            role="tab"
            aria-selected={k === i}
            onClick={() => setI(k)}
            className={`rounded-full px-3 py-1.5 text-sm transition ${
              k === i
                ? "text-bg bg-white font-medium"
                : "border-line text-muted hover:text-text border bg-white/5"
            }`}
          >
            {e.label}
          </button>
        ))}
      </div>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="border-line border-b p-5 md:border-r md:border-b-0">
          <p className="text-muted text-xs tracking-wide uppercase">You send</p>
          <p className="bg-bg/60 border-line mt-2 rounded-lg border p-3 text-sm">&ldquo;{ex.text}&rdquo;</p>
          <ul className="text-muted mt-4 space-y-2 text-sm">
            <li>
              <span className="text-jev font-mono text-xs">choice</span> Which team should handle it?
            </li>
            <li>
              <span className="text-laya font-mono text-xs">score</span> How urgent is it, 0 to 3?
            </li>
            <li>
              <span className="text-encorp font-mono text-xs">noul</span> Does it threaten to cancel?
            </li>
          </ul>
        </div>
        <div className="p-5" key={i}>
          <p className="text-muted text-xs tracking-wide uppercase">You get back</p>
          <div className="mt-3 space-y-5">
            <div>
              <p className="mb-2 text-sm">
                team = <span className="font-semibold">{top[0]}</span>
              </p>
              <div className="space-y-1.5">
                {ex.team.map(([k, p], j) => (
                  <div key={k} className="flex items-center gap-2 text-xs">
                    <span className="text-muted w-16 shrink-0 font-mono">{k}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="grow-x h-full rounded-full bg-gradient-to-r from-violet-300 to-violet-600"
                        style={{ width: `${Math.max(p * 100, 2)}%`, animationDelay: `${j * 0.1}s` }}
                      />
                    </div>
                    <span className="tabular w-9 text-right">{p.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm">
                urgency = <span className="tabular font-semibold">{ex.urgency.toFixed(1)}</span>
                <span className="text-muted"> of 3</span>
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-white/5">
                <div
                  className="grow-x h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-300"
                  style={{ width: `${(ex.urgency / 3) * 100}%`, animationDelay: "0.3s" }}
                />
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm">
                churn risk = <span className="tabular font-semibold">{ex.churn.toFixed(2)}</span>
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-white/5">
                <div
                  className="grow-x bg-encorp h-full rounded-full"
                  style={{ width: `${Math.max(ex.churn * 100, 2)}%`, animationDelay: "0.45s" }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="border-line text-muted border-t px-5 py-3 text-xs">
        Illustrative numbers that show the shape of a real response. Open the{" "}
        <Link href="/classifier" className="text-text underline">
          classifier demo
        </Link>{" "}
        to run Jev and Laya live on your own keys.
      </p>
    </div>
  );
}

/* ------------------------------------------------ */
/* Routing: Jev reads the request and picks a model  */
/* ------------------------------------------------ */

const ROUTES = [
  { req: "What's the capital of Portugal?", score: "0.1", tier: 0, why: "trivial lookup" },
  {
    req: "Draft a polite reply to this customer email",
    score: "1.3",
    tier: 1,
    why: "a few steps of writing",
  },
  {
    req: "Refactor our payment service to use dependency injection",
    score: "2.4",
    tier: 2,
    why: "long, specialist code",
  },
];
const MODELS = [
  { name: "Haiku", note: "fast, cheapest", color: "#5eead4" },
  { name: "Sonnet", note: "balanced", color: "#a78bfa" },
  { name: "Opus", note: "deepest reasoning", color: "#1d9cff" },
];

export function RoutingDiagram() {
  const [i, setI] = useCycle(ROUTES.length, 3200);
  const r = ROUTES[i];
  const ys = [50, 150, 250];
  return (
    <div className="card grid-bg overflow-hidden p-4 sm:p-6">
      <svg viewBox="0 0 900 300" className="h-auto w-full" role="img" aria-labelledby="route-title">
        <title id="route-title">
          A request goes to Jev, which scores how hard it is in one call. Easy requests go to Haiku, medium
          ones to Sonnet and hard ones to Opus.
        </title>
        {/* request */}
        <rect x="10" y="105" width="250" height="90" rx="14" fill="#131624" stroke="rgba(255,255,255,0.14)" />
        <text x="28" y="130" fontSize="11" fill="#8b90a7" fontFamily="var(--font-geist-mono)">
          request
        </text>
        <foreignObject x="24" y="136" width="225" height="54">
          <p className="text-text text-[13px] leading-snug">{r.req}</p>
        </foreignObject>
        <path d="M262 150 H340" stroke="rgba(255,255,255,0.35)" strokeWidth="2" className="dash-flow" />
        {/* Jev */}
        <rect
          x="345"
          y="100"
          width="190"
          height="100"
          rx="20"
          fill="rgba(124,58,237,0.16)"
          stroke="#a78bfa"
        />
        <text x="440" y="136" textAnchor="middle" fontSize="16" fontWeight="600" fill="#eef0f7">
          Jev router
        </text>
        <text x="440" y="158" textAnchor="middle" fontSize="12" fill="#c4b5fd">
          difficulty {r.score} of 3
        </text>
        <text x="440" y="178" textAnchor="middle" fontSize="11" fill="#8b90a7">
          {r.why}
        </text>
        {/* paths to models */}
        {ys.map((y, k) => (
          <path
            key={y}
            d={`M540 150 C600 150 600 ${y} 660 ${y}`}
            stroke={k === r.tier ? MODELS[k].color : "rgba(255,255,255,0.12)"}
            strokeWidth={k === r.tier ? 3 : 2}
            fill="none"
            className={k === r.tier ? "dash-flow" : undefined}
            style={{ transition: "stroke 0.4s" }}
          />
        ))}
        {MODELS.map((m, k) => (
          <g key={m.name} style={{ opacity: k === r.tier ? 1 : 0.4, transition: "opacity 0.4s" }}>
            <rect
              x="665"
              y={ys[k] - 32}
              width="220"
              height="64"
              rx="14"
              fill="#131624"
              stroke={m.color}
              strokeOpacity={k === r.tier ? 0.9 : 0.3}
            />
            <text x="685" y={ys[k] - 4} fontSize="16" fontWeight="600" fill="#eef0f7">
              Claude {m.name}
            </text>
            <text x="685" y={ys[k] + 16} fontSize="11" fill="#8b90a7">
              {m.note}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex justify-center gap-2" role="tablist" aria-label="Routing examples">
        {ROUTES.map((x, k) => (
          <button
            key={x.req}
            type="button"
            role="tab"
            aria-selected={k === i}
            aria-label={`Example ${k + 1}: ${MODELS[x.tier].name}`}
            onClick={() => setI(k)}
            className={`h-2 rounded-full transition-all ${k === i ? "w-8 bg-white" : "w-2 bg-white/25 hover:bg-white/50"}`}
          />
        ))}
      </div>
    </div>
  );
}

/* ----------------------- */
/* Small line-art use icons */
/* ----------------------- */

export function UseIcon({ kind }: { kind: "route" | "triage" | "guard" | "moderate" | "score" | "agent" }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
      {kind === "route" && (
        <>
          <circle cx="5" cy="12" r="2" {...common} />
          <path d="M7 12h4m0 0 6-6m-6 6 6 6m-6-6h6" {...common} />
          <circle cx="19" cy="6" r="1.6" {...common} />
          <circle cx="19" cy="12" r="1.6" {...common} />
          <circle cx="19" cy="18" r="1.6" {...common} />
        </>
      )}
      {kind === "triage" && (
        <>
          <rect x="3" y="4" width="18" height="16" rx="3" {...common} />
          <path d="M7 9h10M7 13h6M7 17h3" {...common} />
        </>
      )}
      {kind === "guard" && (
        <path
          d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6L12 3Zm-3 9 2 2 4-4"
          {...common}
        />
      )}
      {kind === "moderate" && (
        <>
          <path d="M4 5h16v11H9l-5 4V5Z" {...common} />
          <path d="m10 9 4 4m0-4-4 4" {...common} />
        </>
      )}
      {kind === "score" && <path d="M4 20V10m6 10V4m6 16v-7m4 7H3" {...common} />}
      {kind === "agent" && (
        <>
          <rect x="5" y="7" width="14" height="11" rx="3" {...common} />
          <path d="M12 3v4M9 12h.01M15 12h.01M9.5 15h5" {...common} />
        </>
      )}
    </svg>
  );
}
