"use client";

import { type ReactNode, useEffect, useState } from "react";
import { NPlatformView, NTheme, type NThemeMode, useNTheme } from 'nayan-ui/components';
import { siteThemes } from '@/design/palettes';

const STORAGE_KEY = "THEME";

function themeFromStorage(value: string | null): NThemeMode {
  try {
    const saved: unknown = JSON.parse(value ?? "null");
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

function SiteAppearance() {
  const { resolvedTheme } = useNTheme();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.classList.toggle("light", resolvedTheme === "light");
  }, [resolvedTheme]);

  return null;
}

export function useTheme() {
  const { resolvedTheme: theme, setTheme, toggleTheme } = useNTheme();
  return { theme, setTheme, toggleTheme };
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<NThemeMode>("system");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setTheme(themeFromStorage(localStorage.getItem(STORAGE_KEY)));
    } catch {
      // Use the browser preference when the saved value is unavailable.
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        setTheme(themeFromStorage(event.newValue));
      }
    };
    window.addEventListener("storage", onStorage);
    setReady(true);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function changeTheme(value: NThemeMode) {
    setTheme(value);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // The preference still applies for this session.
    }
  }

  return (
    <NTheme surface={false} safeArea={false} theme={theme} themes={siteThemes} onThemeChange={changeTheme}>
      {ready && <SiteAppearance />}
      <NPlatformView>{children}</NPlatformView>
    </NTheme>
  );
}
