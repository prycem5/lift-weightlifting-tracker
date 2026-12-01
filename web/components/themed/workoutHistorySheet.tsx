"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, Dumbbell, X } from "lucide-react";
import { Workout, Set as LiftSet, Exercise } from "@/types/liftEntities";
import { readRequest } from "@/utils/api";
import { BottomSheet } from "./bottomSheet";

interface WorkoutDetailModalProps {
  workout: Workout | null;
  exercises: Exercise[];
  onClose: () => void;
}

interface DisplayGroup {
  exerciseId: string;
  exerciseName: string;
  sets: LiftSet[];
}

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m ${remainder}s`;
  return `${minutes}m ${remainder}s`;
};

const formatDate = (isoString: string) => {
  const date = new Date(isoString.replace(/^workout#/, ""));
  return Number.isNaN(date.getTime())
    ? "Completed workout"
    : date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
};

export const WorkoutDetailModal = ({
  workout,
  exercises,
  onClose,
}: WorkoutDetailModalProps) => {
  const [sets, setSets] = useState<LiftSet[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!workout) return;
    let isCurrent = true;

    const fetchSets = async () => {
      setIsLoading(true);
      setError(false);
      try {
        const cleanTimestamp = workout.timestamp.replace(/^workout#/, "");
        const data = await readRequest<LiftSet[]>(
          `set?workoutId=${encodeURIComponent(cleanTimestamp)}`
        );
        if (isCurrent) setSets(Array.isArray(data) ? data : []);
      } catch (fetchError) {
        console.error("Error loading workout sets:", fetchError);
        if (isCurrent) {
          setSets([]);
          setError(true);
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    void fetchSets();
    return () => {
      isCurrent = false;
    };
  }, [workout]);

  const groups = useMemo(() => {
    const exerciseMap = new Map(
      exercises.map((exercise) => [
        exercise.entityId || exercise.SK,
        exercise.name,
      ])
    );
    const groupMap = new Map<string, DisplayGroup>();
    const sortedSets = [...sets].sort((a, b) => a.setIndex - b.setIndex);

    for (const set of sortedSets) {
      let group = groupMap.get(set.exerciseId);
      if (!group) {
        group = {
          exerciseId: set.exerciseId,
          exerciseName:
            exerciseMap.get(set.exerciseId) ||
            set.exerciseId.replace(/^exercise#/, "Exercise "),
          sets: [],
        };
        groupMap.set(set.exerciseId, group);
      }
      group.sets.push(set);
    }

    return [...groupMap.values()];
  }, [exercises, sets]);

  const totalVolume = sets.reduce(
    (total, set) => total + (set.reps || 0) * (set.weight || 0),
    0
  );
  const dateLabel = workout ? formatDate(workout.timestamp) : "Workout details";

  return (
    <BottomSheet
      isOpen={Boolean(workout)}
      onClose={onClose}
      height="75dvh"
      label={`Workout details: ${dateLabel}`}
    >
      {workout && (
        <>
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border-subtle px-5 pb-4">
            <div data-sheet-drag-handle className="touch-none">
              <h2 className="text-xl font-bold tracking-tight text-primary">
                {dateLabel}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-secondary">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock size={14} aria-hidden="true" />
                  {formatDuration(workout.duration || 0)}
                </span>
                {!isLoading && !error && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Dumbbell size={14} aria-hidden="true" />
                    {totalVolume.toLocaleString()} lbs
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-elevated text-secondary transition-colors active:opacity-80 hover:text-primary"
              aria-label="Close workout details"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
            {isLoading ? (
              <div className="space-y-3" aria-label="Loading session sets">
                <div className="h-24 animate-pulse rounded-2xl bg-elevated" />
                <div className="h-24 animate-pulse rounded-2xl bg-elevated" />
              </div>
            ) : error ? (
              <p className="py-12 text-center text-sm text-danger" role="alert">
                Could not load this workout&apos;s sets.
              </p>
            ) : groups.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted">
                No sets recorded for this workout.
              </p>
            ) : (
              groups.map((group) => (
                <section
                  key={group.exerciseId}
                  className="space-y-2.5 rounded-2xl border border-border-subtle bg-elevated p-3.5"
                >
                  <h3 className="text-[17px] font-bold text-primary">
                    {group.exerciseName}
                  </h3>
                  <div className="space-y-1.5">
                    {group.sets.map((set, index) => (
                      <div
                        key={set.SK || index}
                        className="flex min-h-11 items-center justify-between rounded-xl bg-surface px-3 text-[13px] text-secondary"
                      >
                        <span className="tabular-nums text-muted">
                          Set {set.setIndex || index + 1}
                        </span>
                        <div className="flex items-center gap-4 tabular-nums">
                          <span>
                            <strong className="text-primary">{set.reps}</strong>{" "}
                            reps
                          </span>
                          <span>
                            <strong className="text-primary">
                              {set.weight}
                            </strong>{" "}
                            lbs
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        </>
      )}
    </BottomSheet>
  );
};
