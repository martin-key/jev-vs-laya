"use client";

export const SPEEDS = [
  { label: "Turbo", ms: 0 },
  { label: "Fast", ms: 70 },
  { label: "Normal", ms: 160 },
] as const;

export function ArenaControls({
  running,
  finished,
  onStart,
  onStop,
  onNewRound,
  speed,
  onSpeed,
}: {
  running: boolean;
  finished: boolean;
  onStart: () => void;
  onStop: () => void;
  onNewRound: () => void;
  speed: number;
  onSpeed: (ms: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {running ? (
        <button onClick={onStop} className="btn-primary text-text bg-white/10 hover:bg-white/15">
          Pause
        </button>
      ) : finished ? (
        <button onClick={onNewRound} className="btn-primary">
          New round
        </button>
      ) : (
        <button onClick={onStart} className="btn-primary">
          Start
        </button>
      )}
      <button
        onClick={onNewRound}
        className="border-line text-muted hover:text-text rounded-full border px-4 py-2 text-sm"
      >
        Reset board
      </button>
      <div
        className="border-line ml-auto flex items-center gap-1 rounded-full border p-1"
        role="radiogroup"
        aria-label="Speed"
      >
        {SPEEDS.map((s) => (
          <button
            key={s.label}
            role="radio"
            aria-checked={speed === s.ms}
            onClick={() => onSpeed(s.ms)}
            className={`rounded-full px-3 py-1 text-xs transition ${
              speed === s.ms ? "text-text bg-white/15" : "text-muted hover:text-text"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PageIntro({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-10 mb-8 max-w-3xl">
      <p className="text-encorp text-xs font-medium tracking-[0.2em] uppercase">{kicker}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="text-muted mt-3">{children}</p>
    </div>
  );
}
