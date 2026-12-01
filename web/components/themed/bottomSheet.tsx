"use client";

import {
  PointerEvent,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  height?: "auto" | `${number}dvh`;
  children: ReactNode;
  label?: string;
}

interface DragStart {
  y: number;
  time: number;
}

export const BottomSheet = ({
  isOpen,
  onClose,
  height = "auto",
  children,
  label = "Bottom sheet",
}: BottomSheetProps) => {
  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const dragStartRef = useRef<DragStart | null>(null);
  const draggedRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      const previousFocus = document.activeElement;
      previousFocusRef.current =
        previousFocus instanceof HTMLElement ? previousFocus : null;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const frame = requestAnimationFrame(() => {
        setMounted(true);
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
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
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
        previousFocusRef.current?.focus();
      };
    }

    const frame = requestAnimationFrame(() => setVisible(false));
    const timer = setTimeout(() => setMounted(false), 200);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [isOpen]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (
      !(event.target instanceof Element) ||
      !event.target.closest("[data-sheet-drag-handle]")
    ) {
      return;
    }
    dragStartRef.current = { y: event.clientY, time: performance.now() };
    draggedRef.current = false;
    setDragOffset(0);
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const offset = Math.max(0, event.clientY - start.y);
    if (offset > 3) draggedRef.current = true;
    setDragOffset(offset);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const offset = Math.max(0, event.clientY - start.y);
    const elapsed = Math.max(1, performance.now() - start.time);
    const velocity = offset / elapsed;
    dragStartRef.current = null;
    setIsDragging(false);

    if (offset > 80 || velocity > 0.5) {
      onCloseRef.current();
    } else {
      setDragOffset(0);
    }

    if (draggedRef.current) {
      window.setTimeout(() => {
        draggedRef.current = false;
      }, 500);
    }
  };

  const handlePointerCancel = () => {
    dragStartRef.current = null;
    draggedRef.current = false;
    setIsDragging(false);
    setDragOffset(0);
  };

  if (!isOpen && !mounted) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className={`absolute inset-0 bg-black/60 transition-opacity duration-200 motion-reduce:transition-none ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        role="presentation"
        onClick={() => onCloseRef.current()}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal={isOpen}
        aria-label={label}
        tabIndex={-1}
        className="fixed inset-x-0 bottom-0 z-10 flex max-h-[85dvh] flex-col overflow-hidden rounded-t-[24px] border-t border-border-subtle bg-surface outline-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          height: height === "auto" ? "auto" : height,
          opacity: visible ? 1 : 0,
          transform: visible
            ? `translateY(${dragOffset}px)`
            : "translateY(100%)",
          transition: isDragging
            ? "none"
            : "transform 200ms ease-out, opacity 200ms ease-out",
        }}
      >
        <div className="flex h-10 shrink-0 items-center justify-center">
          <button
            type="button"
            data-sheet-drag-handle
            className="flex h-10 w-16 touch-none items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            aria-label={`Drag down to close or collapse ${label}`}
            onClick={() => {
              if (!draggedRef.current) onCloseRef.current();
            }}
          >
            <span className="h-[5px] w-10 rounded-full bg-elevated" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};