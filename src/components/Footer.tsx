import { EncorpMark, ENCORP_URL, REPO_URL } from "./Brand";
import { JEV_PRICING, LAYA_PRICING } from "@/lib/pricing";

export function Footer() {
  return (
    <footer className="border-line border-t">
      <div className="text-muted mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <a
            href={ENCORP_URL}
            target="_blank"
            rel="noopener"
            className="text-text hover:text-encorp flex items-center gap-2 font-medium"
          >
            <EncorpMark className="text-encorp h-5 w-5" />
            Made by encorp.ai
          </a>
          <span className="hidden text-white/20 sm:inline">·</span>
          <a href={REPO_URL} target="_blank" rel="noopener" className="hover:text-text">
            Open source (MIT)
          </a>
        </div>
        <p className="max-w-xl text-xs leading-relaxed md:text-right">
          Prices: Jev ${JEV_PRICING.inputPerMillionTokens} per 1M input tokens, output free (
          <a href={JEV_PRICING.source} target="_blank" rel="noopener" className="hover:text-text underline">
            TypeSafe
          </a>
          ). Laya ${LAYA_PRICING.perThousandCalls} per 1,000 calls. Your API keys stay in this browser&apos;s
          local storage and are sent only to the endpoints you configure (through the local proxy in
          development).
        </p>
      </div>
    </footer>
  );
}
