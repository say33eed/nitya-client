'use client';

import { useSyncExternalStore } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { Dropdown } from './dropdown';

const key = 'nitya-theme';
const event = 'nitya-theme-change';
type Mode = 'light' | 'dark' | 'system';

function read(): Mode {
  try {
    const value = localStorage.getItem(key);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

function apply(mode: Mode) {
  document.documentElement.dataset.theme =
    mode === 'system'
      ? matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : mode;
}

function subscribe(notify: () => void) {
  const media = matchMedia('(prefers-color-scheme: dark)');
  const update = () => {
    apply(read());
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
  const mode = useSyncExternalStore(subscribe, read, (): Mode => 'system');
  return (
    <Dropdown<Mode>
      label="Color theme"
      compact
      value={mode}
      options={[
        { value: 'system', label: 'System', icon: <Monitor size={18} aria-hidden="true" /> },
        { value: 'light', label: 'Light', icon: <Sun size={18} aria-hidden="true" /> },
        { value: 'dark', label: 'Dark', icon: <Moon size={18} aria-hidden="true" /> },
      ]}
      onChange={(next) => {
        try {
          localStorage.setItem(key, next);
        } catch {
          return;
        }
        apply(next);
        window.dispatchEvent(new Event(event));
      }}
    />
  );
}
