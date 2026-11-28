/** Compact horizontal bars for an answer's per-option probabilities. */
export function ProbabilityBars({
  probabilities,
  labels,
  choice,
  color,
  narrow = false,
}: {
  probabilities: Partial<Record<string, number>>;
  labels: Record<string, string>;
  choice?: string;
  color: string;
  narrow?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-1.5">
      {Object.keys(labels).map((k) => {
        const p = probabilities[k] ?? 0;
        const chosen = k === choice;
        return (
          <li key={k} className="flex items-center gap-2 text-xs">
            <span
              className={`${narrow ? "w-14" : "w-28"} shrink-0 truncate ${chosen ? "text-text font-semibold" : "text-muted"}`}
            >
              {labels[k]}
            </span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
              <span
                className="block h-full rounded-full transition-[width] duration-100"
                style={{ width: `${Math.round(p * 100)}%`, background: color, opacity: chosen ? 1 : 0.45 }}
              />
            </span>
            <span className="tabular text-muted w-10 text-right font-mono">{Math.round(p * 100)}%</span>
          </li>
        );
      })}
    </ul>
  );
}
