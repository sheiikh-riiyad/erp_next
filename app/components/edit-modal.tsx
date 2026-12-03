"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { MouseEvent, ReactNode } from "react";

export default function EditModal({
  labelledBy,
  onDismiss,
  children,
}: {
  labelledBy: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onDismiss]);

  const closeOnBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onDismiss();
  };

  return createPortal(
    <div className="transaction-edit-backdrop" onMouseDown={closeOnBackdrop}>
      <section aria-labelledby={labelledBy} aria-modal="true" className="transaction-edit-dialog" role="dialog">
        {children}
      </section>
    </div>,
    document.body,
  );
}
