"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_SETTINGS, isConfigured } from "./engines/client";
import type { EngineSettings } from "./engines/types";

/** localStorage key. Keys never leave the browser except in calls to the APIs. */
export const STORAGE_KEY = "jev-vs-laya:settings:v1";

interface SettingsContextValue {
  settings: EngineSettings;
  save: (s: EngineSettings) => void;
  clear: () => void;
  loaded: boolean;
  configured: { jev: boolean; laya: boolean };
  dialogOpen: boolean;
  setDialogOpen: (open: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function readSettings(raw: string | null): EngineSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<EngineSettings>;
    return {
      jev: { ...DEFAULT_SETTINGS.jev, ...parsed.jev },
      laya: { ...DEFAULT_SETTINGS.laya, ...parsed.laya },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<EngineSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    try {
      setSettings(readSettings(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      // Storage can be unavailable (private mode); fall back to defaults.
    }
    setLoaded(true);
  }, []);

  const save = useCallback((s: EngineSettings) => {
    setSettings(s);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      // Ignore: settings still apply for this tab.
    }
  }, []);

  const clear = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore.
    }
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      save,
      clear,
      loaded,
      configured: { jev: isConfigured("jev", settings), laya: isConfigured("laya", settings) },
      dialogOpen,
      setDialogOpen,
    }),
    [settings, save, clear, loaded, dialogOpen],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}
