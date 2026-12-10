"use client";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { updateAppearance } from "@/app/actions/preferences";
import { type ColorPalette, type Theme } from "@/lib/appearance";

type ResolvedTheme = "light" | "dark";
type ThemeContextValue = {
  theme: Theme;
  palette: ColorPalette;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
  setPalette: (palette: ColorPalette) => void;
  pending: boolean;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);
const mediaQuery = "(prefers-color-scheme: dark)";
function subscribe(callback: () => void) {
  const media = window.matchMedia(mediaQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function systemSnapshot() {
  return window.matchMedia(mediaQuery).matches;
}
function serverSnapshot() {
  return true;
}

export function ThemeProvider({
  initialTheme,
  initialPalette,
  children,
}: {
  initialTheme: Theme;
  initialPalette: ColorPalette;
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState(initialTheme);
  const [palette, setPaletteState] = useState(initialPalette);
  const systemDark = useSyncExternalStore(
    subscribe,
    systemSnapshot,
    serverSnapshot,
  );
  const [pending, startTransition] = useTransition();
  const resolvedTheme: ResolvedTheme =
    theme === "system" ? (systemDark ? "dark" : "light") : theme;
  useLayoutEffect(() => {
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(resolvedTheme);
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);
  useLayoutEffect(() => {
    document.documentElement.dataset.palette = palette;
  }, [palette]);
  function setTheme(next: Theme) {
    setThemeState(next);
    localStorage.setItem("risknote-theme", next);
    startTransition(async () => {
      await updateAppearance(next);
    });
  }
  function setPalette(next: ColorPalette) {
    setPaletteState(next);
    localStorage.setItem("risknote-palette", next);
    startTransition(async () => {
      await updateAppearance(undefined, next);
    });
  }
  return (
    <ThemeContext.Provider
      value={{
        theme,
        palette,
        resolvedTheme,
        setTheme,
        setPalette,
        pending,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}
