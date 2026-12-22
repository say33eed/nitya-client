'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';

const key = 'nitya-theme';
const event = 'nitya-theme-change';
let temporary: 'light' | 'dark' | undefined;

function read(): 'light' | 'dark' {
  let value: string | null | undefined = temporary;
  try {
    value = temporary ?? localStorage.getItem(key);
  } catch {
    /* Storage unavailable. */
  }
  return value === 'light' || value === 'dark'
    ? value
    : matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
}

function subscribe(notify: () => void) {
  const media = matchMedia('(prefers-color-scheme: dark)');
  const update = () => {
    document.documentElement.dataset.theme = read();
    notify();
  };
  media.addEventListener('change', update);
  window.addEventListener('storage', update);
  window.addEventListener(event, update);
  return () => {
    media.removeEventListener('change', update);
    window.removeEventListener('storage', update);
    window.removeEventListener(event, update);
  };
}

export function ThemeControl() {
  const mode = useSyncExternalStore(subscribe, read, () => 'light');
  return (
    <button
      type="button"
      className="nav-icon theme-toggle"
      aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => {
        const next = read() === 'dark' ? 'light' : 'dark';
        try {
          localStorage.setItem(key, next);
          temporary = undefined;
        } catch {
          temporary = next;
        }
        document.documentElement.dataset.theme = next;
        window.dispatchEvent(new Event(event));
      }}
    >
      <Sun className="theme-sun" size={20} aria-hidden="true" />
      <Moon className="theme-moon" size={20} aria-hidden="true" />
    </button>
  );
}
