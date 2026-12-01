"use client";

import { BottomSheet } from "./bottomSheet";

interface PRSummary {
  exerciseName: string;
  weight: number;
  previousWeight?: number;
}

interface PRModalProps {
  isOpen: boolean;
  newPRs: PRSummary[];
  durationSeconds: number;
  volume: number;
  setCount: number;
  onClose: () => void;
}

const formatDuration = (totalSeconds: number) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => value.toString().padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(Math.floor(totalSeconds / 60))}:${pad(seconds)}`;
};

export const PRModal = ({
  isOpen,
  newPRs,
  durationSeconds,
  volume,
  setCount,
  onClose,
}: PRModalProps) => (
  <BottomSheet
    isOpen={isOpen}
    onClose={onClose}
    height="70dvh"
    label="Workout complete"
  >
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
      <header data-sheet-drag-handle className="touch-none">
        {newPRs.length > 0 && (
          <p className="mb-2 text-[13px] font-semibold tracking-wide text-pr">
            NEW PERSONAL RECORDS
          </p>
        )}
        <h2 className="text-[28px] font-bold tracking-tight text-primary">
          Workout complete
        </h2>
      </header>

      <div className="mt-6 grid grid-cols-3 gap-2">
        {[
          ["Time", formatDuration(durationSeconds)],
          ["Volume", `${Math.round(volume).toLocaleString()} lbs`],
          ["Sets", setCount.toString()],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-border-subtle bg-elevated p-3 text-center"
          >
            <p className="text-xs text-secondary">{label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-primary">
              {value}
            </p>
          </div>
        ))}
      </div>

      {newPRs.length > 0 && (
        <div className="mt-5 space-y-2">
          {newPRs.map((pr) => (
            <div
              key={pr.exerciseName}
              className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-3.5"
            >
              <span className="text-sm font-semibold text-primary">
                {pr.exerciseName}
              </span>
              <span className="text-right font-bold tabular-nums text-pr">
                {pr.weight} lbs
                {pr.previousWeight !== undefined && (
                  <span className="ml-1 block text-xs font-medium text-secondary">
                    +{(pr.weight - pr.previousWeight).toFixed(1)}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>

    <div className="shrink-0 border-t border-border-subtle px-5 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
      <button
        type="button"
        onClick={onClose}
        className="h-14 w-full rounded-[14px] bg-accent text-[15px] font-bold text-accent-contrast transition-opacity active:opacity-80"
      >
        Done
      </button>
    </div>
  </BottomSheet>
);
