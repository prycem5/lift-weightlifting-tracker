"use client";

import { useCallback, useEffect, useState } from "react";
import { PRModal } from "./prModal";
import type { Exercise } from "@/types/liftEntities";
import type { ActiveSet, ActiveWorkout } from "@/utils/db";
import {
  deleteActiveSetsForExercise,
  saveActiveWorkout,
  saveActiveSet,
  updateActiveSet,
  clearActiveSession,
} from "@/utils/cache";
import { ConfirmModal } from "@/components/themed/confirmModal";
import { BottomSheet } from "@/components/themed/bottomSheet";
import { SearchBar } from "@/components/themed/searchBar";
import { ExerciseSetCard } from "@/components/themed/exerciseSetCard";
import { WorkoutTimer } from "@/components/themed/workoutTimer";
import type { RestoredWorkoutData } from "@/app/(pwa)/dashboard/page";
import { useAppData } from "@/context/AppDataContext";
import { submitWorkoutSession } from "@/utils/workoutSync";
import type { BrokenPR, WorkoutExerciseGroup } from "@/utils/workoutSync";

interface ActiveWorkoutSheetProps {
  restoredData?: RestoredWorkoutData | null;
  onWorkoutEnd: () => void;
}

interface WorkoutSummary {
  durationSeconds: number;
  volume: number;
  setCount: number;
}

export const ActiveWorkoutSheet = ({
  restoredData,
  onWorkoutEnd,
}: ActiveWorkoutSheetProps) => {
  const { prs, refreshAppData } = useAppData();
  const [workoutStart] = useState<Date>(() =>
    restoredData ? new Date(restoredData.workout.timestamp) : new Date()
  );
  const [isExpanded, setIsExpanded] = useState(() => !restoredData);
  const [confirmModal, setConfirmModal] = useState<"cancel" | "finish" | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [prSummaryList, setPrSummaryList] = useState<BrokenPR[]>([]);
  const [showPRModal, setShowPRModal] = useState(false);
  const [workoutSummary, setWorkoutSummary] = useState<WorkoutSummary>({
    durationSeconds: 0,
    volume: 0,
    setCount: 0,
  });
  const [removeTarget, setRemoveTarget] = useState<{
    exerciseId: string;
    exerciseName: string;
  } | null>(null);
  const [writeError, setWriteError] = useState<string | null>(null);

  const [exerciseGroups, setExerciseGroups] = useState<WorkoutExerciseGroup[]>(
    () => {
      if (!restoredData || restoredData.sets.length === 0) return [];
      const groups = new Map<string, WorkoutExerciseGroup>();
      for (const set of restoredData.sets) {
        let group = groups.get(set.exerciseId);
        if (!group) {
          group = {
            exerciseId: set.exerciseId,
            exerciseName: set.exerciseName,
            sets: [],
          };
          groups.set(set.exerciseId, group);
        }
        group.sets.push(set);
      }
      return [...groups.values()];
    }
  );

  useEffect(() => {
    if (restoredData) return;
    const initialWorkout: ActiveWorkout = {
      localId: "active-session",
      PK: "!",
      SK: "!",
      timestamp: workoutStart.toISOString(),
      duration: 0,
    };
    void saveActiveWorkout(initialWorkout).catch((error: unknown) => {
      console.error("Failed to persist active workout:", error);
      setWriteError("Your workout could not be saved locally.");
    });
  }, [restoredData, workoutStart]);

  const formatWorkoutDate = (date: Date): string =>
    `${date.getMonth() + 1}/${date.getDate()} Workout`;

  const onSelectExercise = async (exercise: Exercise) => {
    const exerciseId = exercise.entityId;
    const existing = exerciseGroups.find(
      (group) => group.exerciseId === exerciseId
    );
    const newSetData: Omit<ActiveSet, "localId"> = {
      PK: "!",
      SK: "!",
      exerciseId,
      exerciseName: exercise.name,
      reps: 0,
      weight: 0,
      setIndex: existing ? existing.sets.length + 1 : 1,
    };

    try {
      const localId = await saveActiveSet(newSetData);
      const createdSet: ActiveSet = {
        ...newSetData,
        localId: localId ?? Date.now(),
      };
      setExerciseGroups((previous) => {
        const match = previous.find((group) => group.exerciseId === exerciseId);
        if (match) {
          return previous.map((group) =>
            group.exerciseId === exerciseId
              ? { ...group, sets: [...group.sets, createdSet] }
              : group
          );
        }
        return [
          ...previous,
          { exerciseId, exerciseName: exercise.name, sets: [createdSet] },
        ];
      });
      setWriteError(null);
    } catch (error) {
      console.error("Failed to save exercise set:", error);
      setWriteError("This set could not be saved locally. Please try again.");
    }
  };

  const handleAddSetToGroup = useCallback(
    async (exerciseId: string, exerciseName: string) => {
      const existing = exerciseGroups.find(
        (group) => group.exerciseId === exerciseId
      );
      const newSetData: Omit<ActiveSet, "localId"> = {
        PK: "!",
        SK: "!",
        exerciseId,
        exerciseName,
        reps: 0,
        weight: 0,
        setIndex: existing ? existing.sets.length + 1 : 1,
      };

      try {
        const localId = await saveActiveSet(newSetData);
        const createdSet: ActiveSet = {
          ...newSetData,
          localId: localId ?? Date.now(),
        };
        setExerciseGroups((previous) =>
          previous.map((group) =>
            group.exerciseId === exerciseId
              ? { ...group, sets: [...group.sets, createdSet] }
              : group
          )
        );
        setWriteError(null);
      } catch (error) {
        console.error("Failed to save exercise set:", error);
        setWriteError("This set could not be saved locally. Please try again.");
      }
    },
    [exerciseGroups]
  );

  const removeExercise = async (exerciseId: string) => {
    try {
      await deleteActiveSetsForExercise(exerciseId);
      setExerciseGroups((previous) =>
        previous.filter((group) => group.exerciseId !== exerciseId)
      );
      setWriteError(null);
    } catch (error) {
      console.error("Failed to remove exercise sets:", error);
      setWriteError("This exercise could not be removed. Please try again.");
    }
  };

  const handleRemoveExercise = (
    exerciseId: string,
    exerciseName: string
  ) => {
    const group = exerciseGroups.find(
      (item) => item.exerciseId === exerciseId
    );
    if (!group) return;

    const hasEnteredValues = group.sets.some(
      (set) => set.reps !== 0 || set.weight !== 0
    );
    if (hasEnteredValues) {
      setRemoveTarget({ exerciseId, exerciseName });
      return;
    }
    void removeExercise(exerciseId);
  };

  const handleUpdateSetValue = useCallback(
    (
      exerciseId: string,
      setIndex: number,
      field: "reps" | "weight",
      value: number
    ) => {
      const targetSet = exerciseGroups
        .find((group) => group.exerciseId === exerciseId)
        ?.sets[setIndex];
      if (targetSet?.localId !== undefined) {
        void updateActiveSet(targetSet.localId, { [field]: value })
          .then(() => setWriteError(null))
          .catch((error: unknown) => {
            console.error("Failed to persist set update to Dexie:", error);
            setWriteError("A set update could not be saved locally.");
          });
      }

      setExerciseGroups((previous) => {
        const updatedGroups = previous.map((group) => {
          if (group.exerciseId !== exerciseId) return group;
          const nextSets = [...group.sets];
          const targetSet = nextSets[setIndex];
          if (targetSet) {
            nextSets[setIndex] = { ...targetSet, [field]: value };
          }
          return { ...group, sets: nextSets };
        });

        return updatedGroups;
      });
    },
    [exerciseGroups]
  );

  const handleConfirmCancel = async () => {
    setConfirmModal(null);
    try {
      await clearActiveSession();
      onWorkoutEnd();
    } catch (error) {
      console.error("Failed to clear active workout:", error);
      setWriteError("The workout could not be cleared. Please try again.");
    }
  };

  const handleConfirmFinish = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    const durationSeconds = Math.max(
      0,
      Math.floor((Date.now() - workoutStart.getTime()) / 1000)
    );
    const allSets = exerciseGroups.flatMap((group) => group.sets);
    const summary = {
      durationSeconds,
      volume: allSets.reduce(
        (total, set) => total + (set.reps || 0) * (set.weight || 0),
        0
      ),
      setCount: allSets.length,
    };

    try {
      const brokenPRs = await submitWorkoutSession({
        timestamp: workoutStart.toISOString(),
        duration: durationSeconds,
        exerciseGroups,
        prs,
      });
      setWorkoutSummary(summary);
      setConfirmModal(null);
      setPrSummaryList(brokenPRs);
      setIsExpanded(false);
      setShowPRModal(true);
      try {
        await refreshAppData();
      } catch (error) {
        console.error("Workout saved, but app data refresh failed:", error);
      }
    } catch (error) {
      console.error("Error finalizing workout:", error);
      alert("Failed to save workout to server. Your progress is kept locally.");
      setConfirmModal(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClosePRModal = () => {
    setShowPRModal(false);
    onWorkoutEnd();
  };

  return (
    <>
      {!isExpanded && (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="flex h-[60px] w-full items-center justify-between rounded-[14px] border border-border-subtle bg-elevated px-3 text-left active:opacity-80"
          aria-label="Resume workout"
        >
          <div>
            <span className="block text-xs text-muted">Workout in progress</span>
            <WorkoutTimer
              startTime={workoutStart}
              variant="compact"
              className="text-primary"
            />
          </div>
          <span className="text-[13px] font-semibold text-accent">Resume</span>
        </button>
      )}

      <BottomSheet
        isOpen={isExpanded}
        onClose={() => setIsExpanded(false)}
        height="85dvh"
        label="Active workout"
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <header
            data-sheet-drag-handle
            className="shrink-0 touch-none border-b border-border-subtle px-4 pb-3"
          >
            <p className="text-xs text-muted">{formatWorkoutDate(workoutStart)}</p>
            <WorkoutTimer
              startTime={workoutStart}
              variant="header"
              className="text-primary"
            />
          </header>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 pb-8">
            <SearchBar onSelectExercise={onSelectExercise} />
            <div className="space-y-3">
              {exerciseGroups.map((group) => (
                <ExerciseSetCard
                  key={group.exerciseId}
                  exerciseId={group.exerciseId}
                  exerciseName={group.exerciseName}
                  sets={group.sets}
                  onAddSet={handleAddSetToGroup}
                  onRemoveExercise={handleRemoveExercise}
                  onUpdateSetValue={handleUpdateSetValue}
                />
              ))}
            </div>
            {writeError && (
              <p className="text-sm text-danger" role="alert">
                {writeError}
              </p>
            )}
          </div>

          <footer className="flex shrink-0 gap-2 border-t border-border-subtle bg-surface px-4 pt-3 pb-[max(env(safe-area-inset-bottom),24px)]">
            <button
              type="button"
              onClick={() => setConfirmModal("cancel")}
              className="h-12 flex-1 rounded-xl bg-danger/12 text-[15px] font-semibold text-danger transition-opacity active:opacity-80"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setConfirmModal("finish")}
              className="h-12 flex-1 rounded-xl bg-accent text-[15px] font-bold text-accent-contrast transition-opacity active:opacity-80"
            >
              Finish
            </button>
          </footer>
        </div>
      </BottomSheet>

      <ConfirmModal
        isOpen={confirmModal === "cancel"}
        title="Cancel this workout?"
        description="Your progress won't be saved."
        confirmLabel="Cancel workout"
        cancelLabel="Keep going"
        variant="destructive"
        onConfirm={handleConfirmCancel}
        onClose={() => setConfirmModal(null)}
      />

      <ConfirmModal
        isOpen={confirmModal === "finish"}
        title="Finish this workout?"
        description="This will end and save your session."
        confirmLabel={isSubmitting ? "Saving..." : "Finish workout"}
        cancelLabel="Keep going"
        variant="default"
        onConfirm={() => void handleConfirmFinish()}
        onClose={() => {
          if (!isSubmitting) setConfirmModal(null);
        }}
      />

      <ConfirmModal
        isOpen={removeTarget !== null}
        title={`Remove ${removeTarget?.exerciseName ?? "exercise"}?`}
        description="This removes the exercise and its sets from this workout."
        confirmLabel="Remove exercise"
        cancelLabel="Keep exercise"
        variant="destructive"
        onConfirm={() => {
          if (removeTarget) void removeExercise(removeTarget.exerciseId);
          setRemoveTarget(null);
        }}
        onClose={() => setRemoveTarget(null)}
      />

      <PRModal
        isOpen={showPRModal}
        newPRs={prSummaryList}
        durationSeconds={workoutSummary.durationSeconds}
        volume={workoutSummary.volume}
        setCount={workoutSummary.setCount}
        onClose={handleClosePRModal}
      />
    </>
  );
};
