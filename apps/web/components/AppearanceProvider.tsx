"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Toaster } from "sonner";

export type AppearanceSettings = {
  darkMode: boolean;
  animations: boolean;
  compactLayout: boolean;
};

const STORAGE_KEY = "njbv-appearance";

const DEFAULT_SETTINGS: AppearanceSettings = {
  darkMode: false,
  animations: true,
  compactLayout: false,
};

type AppearanceContextValue = {
  settings: AppearanceSettings;
  setDarkMode: (value: boolean) => void;
  setAnimations: (value: boolean) => void;
  setCompactLayout: (value: boolean) => void;
  resetAppearance: () => void;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function applyAppearanceToDom(settings: AppearanceSettings) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  root.classList.toggle("dark", settings.darkMode);
  root.style.colorScheme = settings.darkMode ? "dark" : "light";

  if (settings.animations) {
    root.removeAttribute("data-animations");
  } else {
    root.setAttribute("data-animations", "off");
  }

  if (settings.compactLayout) {
    root.setAttribute("data-compact", "true");
  } else {
    root.removeAttribute("data-compact");
  }
}

function readStoredAppearance(): AppearanceSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    return {
      darkMode: typeof parsed.darkMode === "boolean" ? parsed.darkMode : DEFAULT_SETTINGS.darkMode,
      animations: typeof parsed.animations === "boolean" ? parsed.animations : DEFAULT_SETTINGS.animations,
      compactLayout:
        typeof parsed.compactLayout === "boolean" ? parsed.compactLayout : DEFAULT_SETTINGS.compactLayout,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppearanceSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readStoredAppearance();
    applyAppearanceToDom(stored);
    // Sincroniza o estado React com o localStorage apenas após hidratação para evitar mismatch SSR
    const frame = window.requestAnimationFrame(() => {
      setSettings(stored);
      setHydrated(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    applyAppearanceToDom(settings);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignora indisponibilidade de storage
    }
  }, [settings, hydrated]);

  const setDarkMode = useCallback((darkMode: boolean) => {
    setSettings((prev) => ({ ...prev, darkMode }));
  }, []);

  const setAnimations = useCallback((animations: boolean) => {
    setSettings((prev) => ({ ...prev, animations }));
  }, []);

  const setCompactLayout = useCallback((compactLayout: boolean) => {
    setSettings((prev) => ({ ...prev, compactLayout }));
  }, []);

  const resetAppearance = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const value = useMemo(
    () => ({
      settings,
      setDarkMode,
      setAnimations,
      setCompactLayout,
      resetAppearance,
    }),
    [settings, setDarkMode, setAnimations, setCompactLayout, resetAppearance]
  );

  return (
    <AppearanceContext.Provider value={value}>
      {children}
      <Toaster
        position="top-right"
        theme={settings.darkMode ? "dark" : "light"}
        richColors
      />
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    throw new Error("useAppearance deve ser usado dentro de AppearanceProvider.");
  }
  return ctx;
}
