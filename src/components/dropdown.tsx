'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export type DropdownOption<T extends string> = { value: T; label: string; icon?: ReactNode };

export function Dropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder = '',
  compact = false,
  disabled = false,
}: {
  label: string;
  value: T;
  options: readonly DropdownOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  compact?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const selected = options.find((option) => option.value === value);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  function openList() {
    setOpen(true);
    requestAnimationFrame(() =>
      (
        list.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ??
        list.current?.querySelector<HTMLButtonElement>('[role="option"]')
      )?.focus(),
    );
  }
  function select(next: T) {
    onChange(next);
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <div
      className={compact ? 'dropdown dropdown-compact' : 'dropdown'}
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        ref={trigger}
        disabled={disabled}
        className="dropdown-trigger"
        aria-label={label + ': ' + (selected?.label ?? placeholder)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            openList();
          }
        }}
      >
        {selected?.icon}
        <span>{selected?.label ?? placeholder}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <div
        hidden={!open || disabled}
        className="dropdown-menu"
        id={id}
        role="listbox"
        aria-label={label}
        ref={list}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false);
            trigger.current?.focus();
          }
          const items = [
            ...(list.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []),
          ];
          const index = items.findIndex((item) => item === document.activeElement);
          const next =
            event.key === 'ArrowDown'
              ? (index + 1) % items.length
              : event.key === 'ArrowUp'
                ? (index - 1 + items.length) % items.length
                : event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? items.length - 1
                    : -1;
          if (next >= 0) {
            event.preventDefault();
            items[next]?.focus();
          }
        }}
      >
        {options.map((option) => (
          <button
            type="button"
            role="option"
            aria-selected={option.value === value}
            key={option.value}
            className="dropdown-option"
            tabIndex={-1}
            onClick={() => select(option.value)}
          >
            {option.icon}
            <span>{option.label}</span>
            {option.value === value && <Check size={17} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}
