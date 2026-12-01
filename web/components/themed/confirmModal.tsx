"use client";

import { useEffect, useRef, useState } from "react";

type ConfirmModalProps = {
  isOpen: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  onConfirm: () => void;
  onClose: () => void;
};

export const ConfirmModal = ({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Go Back",
  variant = "default",
  onConfirm,
  onClose,
}: ConfirmModalProps) => {
  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      const previousFocus = document.activeElement;
      const previousElement =
        previousFocus instanceof HTMLElement ? previousFocus : null;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const frame = requestAnimationFrame(() => {
        setVisible(true);
        dialogRef.current?.focus();
      });

      const handleKeyDown = (event: KeyboardEvent) => {
        const dialogs = document.querySelectorAll<HTMLElement>(
          '[role="dialog"][aria-modal="true"]'
        );
        if (dialogs[dialogs.length - 1] !== dialogRef.current) return;

        if (event.key === "Escape") {
          event.preventDefault();
          onCloseRef.current();
          return;
        }
        if (event.key !== "Tab" || !dialogRef.current) return;
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            "button:not(:disabled)"
          )
        );
        if (focusable.length === 0) {
          event.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };

      document.addEventListener("keydown", handleKeyDown);
      return () => {
        cancelAnimationFrame(frame);
        document.body.style.overflow = previousOverflow;
        document.removeEventListener("keydown", handleKeyDown);
        previousElement?.focus();
      };
    }

    const frame = requestAnimationFrame(() => setVisible(false));
    const timer = setTimeout(() => setMounted(false), 200);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [isOpen]);

  if (!isOpen && !mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-4 transition-opacity duration-200 motion-reduce:transition-none ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      role="presentation"
      onClick={() => onCloseRef.current()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal={isOpen}
        aria-labelledby="confirm-modal-title"
        aria-describedby={description ? "confirm-modal-description" : undefined}
        tabIndex={-1}
        className={`w-full max-w-sm rounded-2xl border border-border-subtle bg-surface p-5 transition-all duration-200 motion-reduce:transition-none ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-2 scale-95 opacity-0"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="confirm-modal-title"
          className="text-base font-semibold text-primary"
        >
          {title}
        </h2>

        {description !== undefined && (
          <p
            id="confirm-modal-description"
            className="mt-1.5 text-sm leading-relaxed text-secondary"
          >
            {description}
          </p>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            className="min-h-12 flex-1 rounded-xl bg-elevated text-sm font-semibold text-secondary transition-colors active:opacity-80 hover:bg-app"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-12 flex-1 rounded-xl text-sm font-semibold transition-colors active:opacity-80 ${
              variant === "destructive"
                ? "bg-danger/12 text-danger"
                : "bg-accent text-accent-contrast"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
