"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/lib/settings";
import { ArenaLogo, MadeByEncorp } from "./Brand";

const NAV: { href: string; label: string; short?: string }[] = [
  { href: "/guide", label: "How it works", short: "Guide" },
  { href: "/classifier", label: "Classifier" },
  { href: "/snake", label: "Snake" },
  { href: "/glide", label: "Glide" },
];

export function Header() {
  const pathname = usePathname();
  const { configured, setDialogOpen, loaded } = useSettings();

  return (
    <header className="border-line bg-bg/70 sticky top-0 z-30 border-b backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <ArenaLogo className="h-7 w-7" />
          <span className="hidden text-[15px] font-semibold tracking-tight min-[400px]:inline">
            <span className="text-gradient-jev">Jev</span>
            <span className="text-muted px-1.5">vs</span>
            <span className="text-gradient-laya">Laya</span>
          </span>
        </Link>
        <span className="hidden md:block">
          <MadeByEncorp />
        </span>
        <nav className="ml-auto flex items-center gap-0.5 sm:gap-1">
          {NAV.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-1.5 py-1.5 text-xs whitespace-nowrap transition min-[360px]:px-2 sm:px-3 sm:text-sm ${
                  active ? "text-text bg-white/10" : "text-muted hover:text-text"
                }`}
              >
                {item.short ? (
                  <>
                    <span className="min-[440px]:hidden">{item.short}</span>
                    <span className="hidden min-[440px]:inline">{item.label}</span>
                  </>
                ) : (
                  item.label
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="border-line ml-1 inline-flex items-center gap-2 rounded-full border bg-white/5 px-2.5 py-1.5 text-sm transition hover:bg-white/10 sm:ml-2 sm:px-3"
          >
            <StatusDot on={loaded && configured.jev} color="bg-jev" label="Jev" />
            <StatusDot on={loaded && configured.laya} color="bg-laya" label="Laya" />
            <span className="hidden sm:inline">API keys</span>
          </button>
        </nav>
      </div>
    </header>
  );
}

function StatusDot({ on, color, label }: { on: boolean; color: string; label: string }) {
  return (
    <span
      title={`${label}: ${on ? "key saved" : "no key, demos run in simulation"}`}
      className={`h-2 w-2 rounded-full ${on ? color : "bg-white/20"}`}
    />
  );
}
