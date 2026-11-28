"use client";

import { useSettings } from "@/lib/settings";

export function OpenSettingsButton() {
  const { setDialogOpen } = useSettings();
  return (
    <button
      type="button"
      onClick={() => setDialogOpen(true)}
      className="border-line rounded-full border bg-white/5 px-5 py-2 text-sm font-medium hover:bg-white/10"
    >
      Add API keys
    </button>
  );
}
