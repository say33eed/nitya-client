'use client';
import { useEffect, useRef, type ReactNode } from 'react';
export function ConfirmationDialog({
  children,
  label,
  busy,
  onClose,
}: {
  children: ReactNode;
  label: string;
  busy: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="workspace-confirmation"
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
