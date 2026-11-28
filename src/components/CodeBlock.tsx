"use client";

import { useState } from "react";

/** A dark code panel with a title bar and a copy button. */
export function CodeBlock({ title, code }: { title: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked (insecure origin, permissions); the code stays selectable.
    }
  }

  return (
    <div className="border-line bg-bg/60 overflow-hidden rounded-xl border">
      <div className="border-line text-muted flex items-center justify-between border-b px-4 py-2 text-xs">
        <span className="font-mono">{title}</span>
        <button type="button" onClick={copy} className="hover:text-text transition">
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}
