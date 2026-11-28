import Link from "next/link";
import { MadeByEncorp } from "@/components/Brand";
import { JEV_PRICING, LAYA_PRICING } from "@/lib/pricing";
import { OpenSettingsButton } from "@/components/OpenSettingsButton";
import { HeroFlow } from "@/components/guide/Visuals";

const DEMOS = [
  {
    href: "/classifier",
    n: "01",
    title: "Document classifier",
    body: "Contracts, invoices and support tickets. Each model names the document type and picks the team that should handle it.",
    tag: "2 decisions per call",
    art: <ClassifierArt />,
  },
  {
    href: "/snake",
    n: "02",
    title: "Snake",
    body: "The model reads the board and chooses every turn. Same apples for both, so the better driver wins.",
    tag: "1 call per move",
    art: <SnakeArt />,
  },
  {
    href: "/glide",
    n: "03",
    title: "Glide",
    body: "An original side-scroller: lift or coast through rock spires. Split-second decisions, many calls a minute.",
    tag: "1 call per 0.12 s of flight",
    art: <GlideArt />,
  },
];

export default function Home() {
  return (
    <>
      <section className="relative pt-16 pb-14 text-center sm:pt-24">
        <MadeByEncorp className="mx-auto" />
        <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
          Two decision models.
          <br />
          <span className="text-gradient-jev">Jev</span>
          <span className="text-muted px-3">vs</span>
          <span className="text-gradient-laya">Laya</span>
          <span>, live.</span>
        </h1>
        <p className="text-muted mx-auto mt-5 max-w-2xl text-lg">
          Run both models side by side on three visual tasks and watch speed, accuracy and cost add up in real
          time. Bring your own keys; everything runs in your browser.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/classifier" className="btn-primary">
            Start the demos
          </Link>
          <Link
            href="/guide"
            className="border-line rounded-full border bg-white/5 px-5 py-2 text-sm font-medium transition hover:bg-white/10"
          >
            How decision models work
          </Link>
          <OpenSettingsButton />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {DEMOS.map((d) => (
          <Link
            key={d.href}
            href={d.href}
            className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-white/20"
          >
            <div className="grid-bg border-line relative h-44 border-b">{d.art}</div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <div className="text-muted flex items-center justify-between text-xs">
                <span className="font-mono">{d.n}</span>
                <span className="border-line rounded-full border px-2 py-0.5">{d.tag}</span>
              </div>
              <h2 className="text-lg font-semibold">{d.title}</h2>
              <p className="text-muted text-sm">{d.body}</p>
              <span className="text-text/80 group-hover:text-text mt-auto pt-3 text-sm font-medium">
                Open demo →
              </span>
            </div>
          </Link>
        ))}
      </section>

      <section className="mt-4">
        <Link
          href="/guide"
          className="card group grid overflow-hidden transition hover:border-white/20 md:grid-cols-[1fr_1.3fr]"
        >
          <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
            <span className="text-encorp text-xs font-medium tracking-wide uppercase">
              New · visual guide
            </span>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              How do decision models like Jev and Laya work?
            </h2>
            <p className="text-muted">
              Diagrams and animations that explain System One models, how they differ from chat LLMs, how to
              run each one, and how to let Jev pick the right Claude model.
            </p>
            <span className="text-text mt-2 text-sm font-medium">Read the guide →</span>
          </div>
          <div className="grid-bg border-line border-t p-4 md:border-t-0 md:border-l">
            <HeroFlow />
          </div>
        </Link>
      </section>

      <section className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="card border-jev/25 p-6">
          <div className="flex items-baseline justify-between">
            <h3 className="text-gradient-jev text-xl font-semibold">Jev</h3>
            <span className="text-muted text-xs">by TypeSafe</span>
          </div>
          <p className="tabular mt-3 text-3xl font-semibold">
            ${JEV_PRICING.inputPerMillionTokens}
            <span className="text-muted text-base font-normal"> / 1M input tokens</span>
          </p>
          <p className="text-muted mt-1 text-sm">
            Output tokens are free. Cost scales with how much context you send.{" "}
            <a href={JEV_PRICING.source} target="_blank" rel="noopener" className="hover:text-text underline">
              Official pricing
            </a>
          </p>
        </div>
        <div className="card border-laya/25 p-6">
          <div className="flex items-baseline justify-between">
            <h3 className="text-gradient-laya text-xl font-semibold">Laya</h3>
            <span className="text-muted text-xs">laya-ai.com</span>
          </div>
          <p className="tabular mt-3 text-3xl font-semibold">
            ${LAYA_PRICING.perThousandCalls}
            <span className="text-muted text-base font-normal"> / 1,000 calls</span>
          </p>
          <p className="text-muted mt-1 text-sm">Flat per-call price, whatever the size of the request.</p>
        </div>
      </section>

      <section className="mt-4 grid gap-4 md:grid-cols-3">
        {[
          ["Frontend only", "A static Next.js site. No backend, no telemetry, nothing stored server-side."],
          [
            "Keys stay local",
            "Saved in your browser's local storage and sent only to the endpoints you set.",
          ],
          [
            "Works without keys",
            "Engines without a key run a clearly labelled local simulation, so you can explore first.",
          ],
        ].map(([t, b]) => (
          <div key={t} className="card p-5">
            <h3 className="text-sm font-semibold">{t}</h3>
            <p className="text-muted mt-1 text-sm">{b}</p>
          </div>
        ))}
      </section>
    </>
  );
}

function ClassifierArt() {
  return (
    <svg viewBox="0 0 300 170" className="h-full w-full" aria-hidden>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${30 + i * 14} ${30 + i * 12})`}>
          <rect width="70" height="90" rx="8" fill="#131624" stroke="rgba(255,255,255,0.15)" />
          {[18, 30, 42, 54].map((y) => (
            <rect
              key={y}
              x="12"
              y={y}
              width={y === 18 ? 30 : 46}
              height="4"
              rx="2"
              fill="rgba(255,255,255,0.18)"
            />
          ))}
        </g>
      ))}
      <path
        d="M140 85 C180 85 180 40 220 40"
        stroke="#a78bfa"
        strokeWidth="2"
        fill="none"
        strokeDasharray="4 4"
      />
      <path
        d="M140 85 C180 85 180 130 220 130"
        stroke="#2dd4bf"
        strokeWidth="2"
        fill="none"
        strokeDasharray="4 4"
      />
      <rect x="222" y="24" width="56" height="32" rx="8" fill="rgba(167,139,250,0.15)" stroke="#a78bfa" />
      <rect x="222" y="114" width="56" height="32" rx="8" fill="rgba(45,212,191,0.15)" stroke="#2dd4bf" />
      <text x="250" y="44" textAnchor="middle" fontSize="10" fill="#c4b5fd">
        Legal
      </text>
      <text x="250" y="134" textAnchor="middle" fontSize="10" fill="#5eead4">
        Finance
      </text>
    </svg>
  );
}

function SnakeArt() {
  const cells = [
    [3, 5],
    [4, 5],
    [5, 5],
    [6, 5],
    [6, 4],
    [6, 3],
    [7, 3],
    [8, 3],
  ];
  return (
    <svg viewBox="0 0 300 170" className="h-full w-full" aria-hidden>
      {cells.map(([x, y], i) => (
        <rect
          key={i}
          x={x * 18 + 40}
          y={y * 18 + 10}
          width="15"
          height="15"
          rx="4"
          fill="#a78bfa"
          opacity={0.35 + (i / cells.length) * 0.65}
        />
      ))}
      {[
        [9, 7],
        [10, 7],
        [11, 7],
        [11, 6],
      ].map(([x, y], i) => (
        <rect
          key={i}
          x={x * 18 + 40}
          y={y * 18 + 10}
          width="15"
          height="15"
          rx="4"
          fill="#2dd4bf"
          opacity={0.4 + i * 0.2}
        />
      ))}
      <circle cx={12 * 18 + 47} cy={3 * 18 + 17} r="6" fill="#f5b544" />
    </svg>
  );
}

function GlideArt() {
  return (
    <svg viewBox="0 0 300 170" className="h-full w-full" aria-hidden>
      <rect x="150" y="0" width="30" height="55" fill="#1c1f2e" />
      <rect x="150" y="115" width="30" height="55" fill="#1c1f2e" />
      <rect x="150" y="52" width="30" height="3" fill="#2dd4bf" />
      <rect x="150" y="115" width="30" height="3" fill="#2dd4bf" />
      <rect x="250" y="0" width="30" height="85" fill="#1c1f2e" />
      <rect x="250" y="82" width="30" height="3" fill="#a78bfa" />
      <path
        d="M40 120 Q 90 60 130 90 T 200 80"
        stroke="rgba(255,255,255,0.25)"
        strokeDasharray="3 5"
        fill="none"
      />
      <path d="M220 80 l-22 -9 l5 9 l-5 9 Z" fill="#f4f4fb" />
    </svg>
  );
}
