export const ENCORP_URL = "https://encorp.ai/?utm_source=jev-vs-laya&utm_medium=app";
export const REPO_URL = "https://github.com/martin-key/jev-vs-laya";

/** "made by encorp.ai" badge used in the header and footer. */
export function MadeByEncorp({ className = "" }: { className?: string }) {
  return (
    <a
      href={ENCORP_URL}
      target="_blank"
      rel="noopener"
      className={`group border-encorp/30 bg-encorp/10 text-encorp hover:border-encorp/60 hover:bg-encorp/15 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${className}`}
    >
      <EncorpMark className="h-3.5 w-3.5" />
      <span>
        made by <span className="font-semibold">encorp.ai</span>
      </span>
    </a>
  );
}

export function EncorpMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 2 21 7v10l-9 5-9-5V7l9-5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M8 9h8M8 12h6M8 15h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Two-tone arena mark: Jev (violet) meets Laya (teal). */
export function ArenaLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg-jev" x1="0" x2="1">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id="lg-laya" x1="0" x2="1">
          <stop offset="0" stopColor="#5eead4" />
          <stop offset="1" stopColor="#0891b2" />
        </linearGradient>
      </defs>
      <path d="M16 3 4 9.5v13L16 29V3Z" fill="url(#lg-jev)" />
      <path d="M16 3l12 6.5v13L16 29V3Z" fill="url(#lg-laya)" />
      <path d="M16 9v14" stroke="#06070b" strokeWidth="2" />
    </svg>
  );
}
