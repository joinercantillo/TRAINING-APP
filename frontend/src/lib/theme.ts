import { useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';
const KEY = 'fitbody_theme';
const LIGHT = '#f8fafc';
const DARK = '#020617';

export function getTheme(): Theme {
  return (localStorage.getItem(KEY) as Theme) ?? 'dark';
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('light', theme === 'light');
  localStorage.setItem(KEY, theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', theme === 'light' ? LIGHT : DARK);
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(getTheme);
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);
  return [theme, setTheme];
}
