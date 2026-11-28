import { EncorpLogo } from "./EncorpLogo";

export const ENCORP_URL = "https://encorp.ai/?utm_source=jev-vs-laya&utm_medium=app";
export const REPO_URL = "https://github.com/martin-key/jev-vs-laya";

export { EncorpLogo, EncorpMark } from "./EncorpLogo";

/** "made by encorp.ai" badge with the official logo, used in the header and on page heroes. */
export function MadeByEncorp({ className = "" }: { className?: string }) {
  return (
    <a
      href={ENCORP_URL}
      target="_blank"
      rel="noopener"
      aria-label="Made by encorp.ai"
      className={`group border-encorp/30 bg-encorp/10 text-muted hover:border-encorp/60 hover:bg-encorp/15 hover:text-text inline-flex items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-3 text-xs font-medium transition ${className}`}
    >
      <span>made by</span>
      <EncorpLogo className="h-[15px] w-auto" />
    </a>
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
