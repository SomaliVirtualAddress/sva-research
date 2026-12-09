'use client';

import { useEffect } from 'react';
import { useSettings } from '@/lib/settings';

/** Restores saved settings once in the browser and applies the chosen theme. */
export function ThemeSync() {
  const theme = useSettings((s) => s.theme);
  useEffect(() => {
    void useSettings.persist.rehydrate();
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
  }, [theme]);
  return null;
}
