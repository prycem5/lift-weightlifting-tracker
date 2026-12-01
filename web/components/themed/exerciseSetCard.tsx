"use client";

import { memo } from "react";
import { Plus, X } from "lucide-react";
import { ActiveSet } from "@/utils/db";

interface ExerciseSetCardProps {
  exerciseId: string;
  exerciseName: string;
  sets: ActiveSet[];
  onAddSet: (exerciseId: string, exerciseName: string) => void;
  onRemoveExercise: (exerciseId: string, exerciseName: string) => void;
  onUpdateSetValue: (
    exerciseId: string,
    setIndex: number,
    field: "reps" | "weight",
    value: number
  ) => void;
}

export const ExerciseSetCard = memo(
  function ExerciseSetCard({
    exerciseId,
    exerciseName,
    sets,
    onAddSet,
    onRemoveExercise,
    onUpdateSetValue,
  }: ExerciseSetCardProps) {
    return (
      <section className="space-y-3 rounded-2xl border border-border-subtle bg-elevated p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[17px] font-bold text-primary">{exerciseName}</h3>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onAddSet(exerciseId, exerciseName)}
              className="flex min-h-11 items-center gap-1.5 rounded-[10px] bg-surface px-3 text-[13px] font-semibold text-secondary transition-colors active:opacity-80 hover:bg-app"
              aria-label={`Add set to ${exerciseName}`}
            >
              <Plus size={16} aria-hidden="true" />
              <span>Set</span>
            </button>
            <button
              type="button"
              onClick={() => onRemoveExercise(exerciseId, exerciseName)}
              className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-surface text-danger transition-colors active:opacity-80 hover:bg-app"
              aria-label={`Remove ${exerciseName}`}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {sets.map((item, index) => (
            <div
              key={item.localId ?? index}
              className="flex items-center gap-2 text-[13px] text-secondary"
            >
              <span className="w-7 shrink-0 tabular-nums">#{index + 1}</span>
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <label htmlFor={`reps-${exerciseId}-${index}`}>Reps:</label>
                <input
                  id={`reps-${exerciseId}-${index}`}
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={item.reps || ""}
                  placeholder="0"
                  onChange={(event) =>
                    onUpdateSetValue(
                      exerciseId,
                      index,
                      "reps",
                      parseInt(event.target.value, 10) || 0
                    )
                  }
                  className="h-11 w-[68px] min-w-0 rounded-[10px] border border-border-subtle bg-surface px-2 text-center text-[17px] font-semibold tabular-nums text-primary focus:border-accent focus:outline-none"
                />
              </div>
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <label htmlFor={`weight-${exerciseId}-${index}`}>Weight:</label>
                <input
                  id={`weight-${exerciseId}-${index}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={item.weight || ""}
                  placeholder="0"
                  onChange={(event) =>
                    onUpdateSetValue(
                      exerciseId,
                      index,
                      "weight",
                      parseFloat(event.target.value) || 0
                    )
                  }
                  className="h-11 w-[68px] min-w-0 rounded-[10px] border border-border-subtle bg-surface px-2 text-center text-[17px] font-semibold tabular-nums text-primary focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }
);
