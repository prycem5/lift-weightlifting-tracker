"use client";

/* NEW:
AppDataContext is created to prevent propdrilling with a consistent context object, which
can be used by all compentes by calling useAppData(). Each object can now access the exercise list
and user info without having to receive it from another object/parent.
*/

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { Exercise, User, PR, Workout, Set as LiftSet } from "@/types/liftEntities";
import { readRequest, updateRequest } from "@/utils/api";


interface WorkoutStats {
    weeklyCount: number;
    allTimeCount: number;
    lbsLifted: number;
}

interface AppDataContext {
    user: User | null;
    prs: PR[]
    exercises: Exercise[];
    workouts: Workout[];
    workoutStats: WorkoutStats
    isLoading: boolean;
    refreshAppData: () => Promise<void>;
    updateUserPreferences: (updates: Partial<Pick<User, "darkMode" | "metricSystem" | "username">>) => Promise<void>;
}

const context = createContext<AppDataContext | null>(null);

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [prs, setPrs] = useState<PR[]>([])
    const [workoutStats, setWorkoutStats] = useState<WorkoutStats>({ weeklyCount: 0, allTimeCount: 0, lbsLifted: 0 });
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const updateUserPreferences = useCallback( async (updates: Partial<Pick<User, "darkMode" | "metricSystem" | "username">>) => {
            const previousUser = user;
            setUser((prev) => (prev ? { ...prev, ...updates } : prev));

            try {
                await updateRequest("user", { attributes: updates });
            } catch (error) {
                setUser(previousUser); // reverts to previous setup upon failure to save.
                throw error;
            }
        },
        [user]
    );

    const loadAppData = useCallback(async () => {
        try {
            const [userData, prData, workoutData, exerciseData] = await Promise.all([
                readRequest<User>("user").catch(() => null),
                readRequest<PR[]>("pr").catch(() => []),
                readRequest<Workout[]>("workout").catch(() => []),
                readRequest<Exercise[]>("exercise").catch(() => []),
            ]);

            if (userData) setUser(userData);
            if (Array.isArray(prData)) setPrs(prData);
            if (Array.isArray(exerciseData)) setExercises(exerciseData);

            const loadedWorkouts = Array.isArray(workoutData) ? workoutData : [];
            setWorkouts(loadedWorkouts);
            const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
            const recentWorkouts = loadedWorkouts.filter((w) => {
                const cleanTime = (w.timestamp || w.SK || "").replace(/^workout#/, "");
                const ms = new Date(cleanTime).getTime();
                return !isNaN(ms) && ms >= oneWeekAgo;
            });

            const recentSetArrays = await Promise.all(
                recentWorkouts.map((w) => {
                    const cleanId = (w.timestamp || w.SK || "").replace(/^workout#/, "");
                    return readRequest<LiftSet[]>(`set?workoutId=${encodeURIComponent(cleanId)}`).catch(() => []);
                })
            );

            const lbsLifted = recentSetArrays
                .flat()
                .reduce((sum, s) => sum + (s.reps || 0) * (s.weight || 0), 0);

            setWorkoutStats({
                weeklyCount: recentWorkouts.length,
                allTimeCount: loadedWorkouts.length,
                lbsLifted,
            });

        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAppData();
    }, [loadAppData])

    useEffect(() => {
        const theme = user?.darkMode === false ? "light" : "dark";
        document.documentElement.dataset.theme = theme;
    }, [user?.darkMode]);

    return (<context.Provider value={{ user, prs, exercises, workouts, workoutStats, isLoading, refreshAppData: loadAppData, updateUserPreferences: updateUserPreferences }}>
        {children}
    </context.Provider>
    );
}

export const useAppData = () => {
    const ctx = useContext(context);
    if (!ctx) throw new Error("useAppData() used outside of AppDataProvider");
    return ctx;
}