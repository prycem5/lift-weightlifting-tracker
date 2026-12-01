import { PR, Workout } from "@/types/liftEntities";
import { ActiveSet } from "@/utils/db";
import { clearActiveSession } from "@/utils/cache";
import { createRequest, updateRequest } from "@/utils/api";

export interface WorkoutExerciseGroup {
  exerciseId: string;
  exerciseName: string;
  sets: ActiveSet[];
}

export interface BrokenPR {
  exerciseName: string;
  weight: number;
  previousWeight?: number;
}

interface SubmitWorkoutSessionOptions {
  timestamp: string;
  duration: number;
  exerciseGroups: WorkoutExerciseGroup[];
  prs: PR[];
}

export const submitWorkoutSession = async ({
  timestamp,
  duration,
  exerciseGroups,
  prs,
}: SubmitWorkoutSessionOptions): Promise<BrokenPR[]> => {
  const workoutResponse = await createRequest<Workout>("workout", {
    attributes: { timestamp, duration },
  });
  const workoutId = workoutResponse?.SK;
  if (!workoutId) {
    throw new Error("Failed to retrieve generated workoutId from response.");
  }

  const allSetsToSync = exerciseGroups.flatMap((group) =>
    group.sets.map((set, index) => ({
      exerciseId: group.exerciseId,
      reps: set.reps,
      weight: set.weight,
      setIndex: index + 1,
    }))
  );

  await Promise.all(
    allSetsToSync.map((set) =>
      createRequest("set", {
        workoutId,
        setIndex: set.setIndex,
        attributes: {
          exerciseId: set.exerciseId,
          reps: set.reps,
          weight: set.weight,
        },
      })
    )
  );

  const prMap = new Map(prs.map((pr) => [pr.exerciseId, pr]));
  const brokenPRs: BrokenPR[] = [];
  const prWrites: Promise<unknown>[] = [];

  for (const group of exerciseGroups) {
    const maxWeight = Math.max(...group.sets.map((set) => set.weight || 0), 0);
    if (maxWeight <= 0) continue;

    const currentPR = prMap.get(group.exerciseId);
    if (!currentPR) {
      prWrites.push(
        createRequest("pr", {
          exerciseId: group.exerciseId,
          attributes: { weight: maxWeight },
        })
      );
      brokenPRs.push({ exerciseName: group.exerciseName, weight: maxWeight });
    } else if (maxWeight > currentPR.weight) {
      const rawExerciseId = group.exerciseId.replace(/^exercise#/, "");
      prWrites.push(
        updateRequest(`pr/${rawExerciseId}`, {
          attributes: { weight: maxWeight },
        })
      );
      brokenPRs.push({
        exerciseName: group.exerciseName,
        weight: maxWeight,
        previousWeight: currentPR.weight,
      });
    }
  }

  await Promise.all(prWrites);
  await clearActiveSession();
  return brokenPRs;
};
