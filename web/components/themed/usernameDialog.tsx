"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

interface UsernameDialogProps {
  isOpen: boolean;
  username: string;
  onClose: () => void;
  onSave: (username: string) => Promise<void>;
}

export const UsernameDialog = ({
  isOpen,
  username,
  onClose,
  onSave,
}: UsernameDialogProps) => {
  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState(username);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  const isSavingRef = useRef(isSaving);
  const usernameRef = useRef(username);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    isSavingRef.current = isSaving;
  }, [isSaving]);

  useEffect(() => {
    usernameRef.current = username;
  }, [username]);

  useEffect(() => {
    if (isOpen) {
      const previousFocus = document.activeElement;
      const previousElement =
        previousFocus instanceof HTMLElement ? previousFocus : null;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const frame = requestAnimationFrame(() => {
        setValue(usernameRef.current);
        setError(null);
        setMounted(true);
        setVisible(true);
        inputRef.current?.focus();
      });

      const handleKeyDown = (event: KeyboardEvent) => {
        const dialogs = document.querySelectorAll<HTMLElement>(
          '[role="dialog"][aria-modal="true"]'
        );
        if (dialogs[dialogs.length - 1] !== dialogRef.current) return;

        if (event.key === "Escape" && !isSavingRef.current) {
          event.preventDefault();
          onCloseRef.current();
          return;
        }

        if (event.key !== "Tab" || !dialogRef.current) return;
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled)'
          )
        );
        if (focusable.length === 0) return;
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || trimmed === username || trimmed.length > 30 || isSaving) {
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSave(trimmed);
      onCloseRef.current();
    } catch {
      setError("Unable to save your username. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen && !mounted) return null;

  const canSave = value.trim().length > 0 && value.trim() !== username && !isSaving;

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-4 transition-opacity duration-200 motion-reduce:transition-none ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      role="presentation"
      onClick={() => {
        if (!isSaving) onCloseRef.current();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal={isOpen}
        aria-labelledby="username-dialog-title"
        aria-describedby="username-dialog-description"
        tabIndex={-1}
        className={`w-full max-w-sm rounded-2xl border border-border-subtle bg-surface p-5 transition-all duration-200 motion-reduce:transition-none ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-2 scale-95 opacity-0"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <h2
            id="username-dialog-title"
            className="text-base font-semibold text-primary"
          >
            Change username
          </h2>
          <p
            id="username-dialog-description"
            className="mt-1 text-sm text-secondary"
          >
            Choose how your name appears in LIFT.
          </p>

          <label
            htmlFor="username-input"
            className="mt-5 block text-sm font-medium text-secondary"
          >
            Username
          </label>
          <input
            ref={inputRef}
            id="username-input"
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            maxLength={30}
            className="mt-2 h-12 w-full rounded-xl border border-border-subtle bg-elevated px-3 text-base text-primary focus:border-accent focus:outline-none"
          />
          {error && (
            <p className="mt-2 text-[13px] text-danger" role="alert">
              {error}
            </p>
          )}

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => onCloseRef.current()}
              disabled={isSaving}
              className="min-h-12 flex-1 rounded-xl bg-elevated text-sm font-semibold text-secondary transition-colors active:opacity-80 hover:bg-app disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="min-h-12 flex-1 rounded-xl bg-accent text-sm font-semibold text-accent-contrast transition-opacity active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
