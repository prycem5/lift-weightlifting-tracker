"use client";

import { useEffect, useMemo, useState } from "react";
import { PwaGate } from "@/components/pwaGate";
import { signOut } from "aws-amplify/auth";
import { useRouter } from "next/navigation";
import { BottomNavBar } from "@/components/themed/bottomNav";
import type { NavTab } from "@/components/themed/bottomNav";
import { ConfirmModal } from "@/components/themed/confirmModal";
import { WorkoutDetailModal } from "@/components/themed/workoutHistorySheet";
import { UsernameDialog } from "@/components/themed/usernameDialog";
import { ActiveWorkout, ActiveSet } from "@/utils/db";
import { getActiveWorkout, getActiveSets, clearActiveSession } from "@/utils/cache";
import { Workout } from "@/types/liftEntities";
import { ChevronRight, LogOut } from "lucide-react";
import Image from "next/image";
import { useAppData } from "@/context/AppDataContext";

export interface RestoredWorkoutData {
  workout: ActiveWorkout;
  sets: ActiveSet[];
}

const getWorkoutTimestamp = (workout: Workout) =>
  (workout.timestamp || workout.SK || "").replace(/^workout#/, "");

const getWorkoutDate = (workout: Workout) =>
  new Date(getWorkoutTimestamp(workout));

const formatWorkoutDate = (workout: Workout) => {
  const date = getWorkoutDate(workout);
  return Number.isNaN(date.getTime())
    ? "Completed workout"
    : date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
};

const formatWorkoutMonth = (workout: Workout) => {
  const date = getWorkoutDate(workout);
  return Number.isNaN(date.getTime())
    ? "Earlier"
    : date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
};

const formatDuration = (totalSeconds: number) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}h ${minutes}m ${seconds}s`
    : `${minutes}m ${seconds}s`;
};

export default function Dashboard() {
  const router = useRouter();
  const {
    user,
    prs,
    exercises,
    workouts,
    workoutStats,
    isLoading,
    updateUserPreferences,
  } = useAppData();
  const [currentTab, setCurrentTab] = useState<NavTab>("dashboard");
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [restoredData, setRestoredData] = useState<RestoredWorkoutData | null>(
    null
  );
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  const [isUsernameDialogOpen, setIsUsernameDialogOpen] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  const displayName = user?.username || user?.email || (isLoading ? null : "Lifter");
  const isDarkMode = user?.darkMode ?? true;

  const sortedWorkouts = useMemo(
    () =>
      [...workouts]
        .filter((workout) => Boolean(workout.timestamp || workout.SK))
        .sort((left, right) =>
          getWorkoutTimestamp(right).localeCompare(getWorkoutTimestamp(left))
        ),
    [workouts]
  );

  const workoutsByMonth = useMemo(() => {
    const groups = new Map<string, Workout[]>();
    for (const workout of sortedWorkouts) {
      const month = formatWorkoutMonth(workout);
      groups.set(month, [...(groups.get(month) ?? []), workout]);
    }
    return [...groups.entries()];
  }, [sortedWorkouts]);

  useEffect(() => {
    const checkActiveSession = async () => {
      try {
        const cachedWorkout = await getActiveWorkout();
        if (!cachedWorkout) return;
        const cachedSets = await getActiveSets();
        setRestoredData({ workout: cachedWorkout, sets: cachedSets });
        setShowResumeModal(true);
      } catch (error) {
        console.error("Failed to restore active workout:", error);
      }
    };
    void checkActiveSession();
  }, []);

  const handleResumeWorkout = () => {
    setShowResumeModal(false);
    setIsWorkoutActive(true);
  };

  const handleDiscardWorkout = async () => {
    try {
      await clearActiveSession();
      setRestoredData(null);
      setShowResumeModal(false);
    } catch (error) {
      console.error("Failed to discard active workout:", error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      router.push("/login");
    } catch (error) {
      if (error instanceof Error) {
        console.error("Error signing out:", error.message);
      }
    }
  };

  const handleToggleDarkMode = async () => {
    setPreferenceError(null);
    try {
      await updateUserPreferences({ darkMode: !isDarkMode });
    } catch (error) {
      console.error("Failed to update dark mode preference:", error);
      setPreferenceError("Could not save your display preference. Please try again.");
    }
  };

  const renderWorkoutRow = (workout: Workout, compact = false) => (
    <button
      key={workout.SK || getWorkoutTimestamp(workout)}
      type="button"
      onClick={() => setSelectedWorkout(workout)}
      className={`flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left transition-colors active:bg-elevated hover:bg-elevated ${
        compact ? "py-3" : "py-3.5"
      }`}
    >
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold text-primary">
          {formatWorkoutDate(workout)}
        </span>
        <span className="mt-0.5 block text-[13px] text-secondary">
          {formatDuration(workout.duration || 0)}
        </span>
      </span>
      <ChevronRight
        size={18}
        className="shrink-0 text-muted"
        aria-hidden="true"
      />
    </button>
  );

  return (
    <>
      <PwaGate />
      <div className="flex h-dvh min-h-0 flex-col bg-app text-primary">
        <main
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6"
          style={{
            paddingTop: "max(20px, calc(env(safe-area-inset-top) + 8px))",
          }}
        >
          <div className="mx-auto w-full max-w-lg">
            {currentTab === "dashboard" && (
              <section className="space-y-7">
                <header>
                  <p className="text-[13px] text-secondary">
                    {new Date().toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <h1 className="mt-1 text-[32px] font-bold leading-tight tracking-[-0.02em] text-primary">
                    Hello, {displayName ?? "Lifter"}!
                  </h1>
                </header>

                {!isWorkoutActive && (
                  <button
                    type="button"
                    onClick={() => setIsWorkoutActive(true)}
                    className="flex min-h-[88px] w-full items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-4 text-left transition-colors active:bg-elevated hover:border-secondary"
                  >
                    <span>
                      <span className="block text-[15px] font-bold text-primary">
                        GET STARTED.
                      </span>
                      <span className="mt-1 block text-[13px] text-secondary">
                        Tap + below to start an empty workout.
                      </span>
                    </span>
                    <ChevronRight
                      size={20}
                      className="shrink-0 text-muted"
                      aria-hidden="true"
                    />
                  </button>
                )}

                <section>
                  <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                    This week
                  </h2>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      ["Workouts", workoutStats.weeklyCount, "text-primary"],
                      [
                        "Lbs lifted",
                        workoutStats.lbsLifted.toLocaleString(),
                        "text-primary",
                      ],
                      ["Total PRs", prs.length, "text-pr"],
                    ].map(([label, value, valueClass]) => (
                      <div
                        key={label}
                        className="min-w-0 rounded-2xl border border-border-subtle bg-surface p-3.5"
                      >
                        <p className="truncate text-xs text-secondary">{label}</p>
                        {isLoading ? (
                          <div className="mt-2 h-8 w-12 animate-pulse rounded-lg bg-elevated" />
                        ) : (
                          <p
                            className={`mt-2 text-[26px] font-bold leading-none tabular-nums ${valueClass}`}
                          >
                            {value}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                    Recent
                  </h2>
                  {isLoading ? (
                    <div className="divide-y divide-border-subtle overflow-hidden rounded-2xl border border-border-subtle bg-surface p-3">
                      {[0, 1, 2].map((row) => (
                        <div
                          key={row}
                          className="flex h-[60px] items-center justify-between px-1"
                          aria-hidden="true"
                        >
                          <div className="space-y-2">
                            <div className="h-4 w-28 animate-pulse rounded bg-elevated" />
                            <div className="h-3 w-16 animate-pulse rounded bg-elevated" />
                          </div>
                          <div className="h-5 w-5 animate-pulse rounded bg-elevated" />
                        </div>
                      ))}
                    </div>
                  ) : sortedWorkouts.length === 0 ? (
                    <div className="rounded-2xl border border-border-subtle bg-surface p-5 text-sm text-muted">
                      No workouts found.
                    </div>
                  ) : (
                    <div className="divide-y divide-border-subtle overflow-hidden rounded-2xl border border-border-subtle bg-surface">
                      {sortedWorkouts.slice(0, 3).map((workout) =>
                        renderWorkoutRow(workout, true)
                      )}
                    </div>
                  )}
                </section>
              </section>
            )}

            {currentTab === "history" && (
              <section className="space-y-5">
                <header>
                  <h1 className="text-[32px] font-bold leading-tight tracking-[-0.02em] text-primary">
                    History
                  </h1>
                  <p className="mt-1 text-sm text-secondary">
                    {workoutStats.allTimeCount} workouts · {prs.length} PRs
                  </p>
                </header>

                {isLoading ? (
                  <div className="space-y-4" aria-label="Loading workout history">
                    {[0, 1, 2].map((group) => (
                      <div key={group}>
                        <div className="mb-2 h-4 w-32 animate-pulse rounded bg-elevated" />
                        <div className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-3">
                          {[0, 1].map((row) => (
                            <div
                              key={row}
                              className="h-12 animate-pulse rounded-xl bg-elevated"
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : sortedWorkouts.length === 0 ? (
                  <div className="rounded-2xl border border-border-subtle bg-surface p-8 text-center text-sm text-muted">
                    No completed workouts found.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {workoutsByMonth.map(([month, monthWorkouts]) => (
                      <section key={month}>
                        <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                          {month}
                        </h2>
                        <div className="divide-y divide-border-subtle overflow-hidden rounded-2xl border border-border-subtle bg-surface">
                          {monthWorkouts.map((workout) =>
                            renderWorkoutRow(workout)
                          )}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </section>
            )}

            {currentTab === "profile" && (
              <section className="space-y-6">
                <header className="flex flex-col items-center text-center">
                  <div className="relative h-[88px] w-[88px] overflow-hidden rounded-full border-2 border-border-subtle">
                    <Image
                      src={isDarkMode ? "/pfp.jpg" : "/pfp_light.jpg"}
                      alt="Profile"
                      fill
                      className="object-cover"
                      sizes="88px"
                    />
                  </div>
                  <h1 className="mt-3 text-[17px] font-semibold text-primary">
                    {displayName ?? "Lifter"}
                  </h1>
                  <button
                    type="button"
                    onClick={() => setIsUsernameDialogOpen(true)}
                    className="mt-3 flex min-h-11 items-center justify-center rounded-xl border border-border-subtle bg-surface px-4 text-[15px] font-semibold text-primary transition-colors active:bg-elevated hover:bg-elevated"
                  >
                    Change username
                  </button>
                </header>

                <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                    Preferences
                  </h2>
                  <div className="flex min-h-11 items-center justify-between gap-3">
                    <span className="text-sm text-secondary">Dark mode</span>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Dark mode"
                      aria-checked={isDarkMode}
                      onClick={() => void handleToggleDarkMode()}
                      className={`relative inline-flex h-[26px] w-11 shrink-0 items-center rounded-full transition-colors active:opacity-80 ${
                        isDarkMode
                          ? "bg-accent"
                          : "border border-border-subtle bg-elevated"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                          isDarkMode
                            ? "translate-x-[22px] bg-accent-contrast"
                            : "translate-x-0.5 bg-muted"
                        }`}
                      />
                    </button>
                  </div>
                  <div className="flex min-h-11 items-center justify-between gap-3">
                    <span className="text-sm text-secondary">
                      Metric system (kg)
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Metric system"
                      aria-checked={false}
                      disabled
                      className="relative inline-flex h-[26px] w-11 shrink-0 cursor-not-allowed items-center rounded-full border border-border-subtle bg-elevated"
                    >
                      <span className="inline-block h-5 w-5 translate-x-0.5 rounded-full bg-muted" />
                    </button>
                  </div>
                  {preferenceError && (
                    <p className="text-[13px] text-danger" role="alert">
                      {preferenceError}
                    </p>
                  )}
                  <p className="text-[13px] text-muted">
                    * Metric system customization will arrive in v1.2.
                  </p>
                </section>

                <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                    Stats
                  </h2>
                  <div className="flex items-center justify-between border-b border-border-subtle pb-3 text-sm text-secondary">
                    <span>Total workouts</span>
                    <span className="font-bold tabular-nums text-primary">
                      {isLoading ? "—" : workoutStats.allTimeCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-secondary">
                    <span>Personal records</span>
                    <span className="font-bold tabular-nums text-pr">
                      {isLoading ? "—" : prs.length}
                    </span>
                  </div>
                </section>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-danger/12 text-[15px] font-semibold text-danger transition-opacity active:opacity-80"
                >
                  <LogOut size={18} aria-hidden="true" />
                  Sign out
                </button>
              </section>
            )}
          </div>
        </main>

        <BottomNavBar
          currentTab={currentTab}
          onTabChange={setCurrentTab}
          isWorkoutActive={isWorkoutActive}
          setIsWorkoutActive={setIsWorkoutActive}
          restoredData={restoredData}
          onWorkoutEnd={() => {
            setIsWorkoutActive(false);
            setRestoredData(null);
          }}
        />
      </div>

      <WorkoutDetailModal
        workout={selectedWorkout}
        exercises={exercises}
        onClose={() => setSelectedWorkout(null)}
      />

      <ConfirmModal
        isOpen={showResumeModal}
        title="Resume Active Workout?"
        description="An in-progress workout was found from a previous session. Would you like to resume it?"
        confirmLabel="Resume"
        cancelLabel="Discard"
        variant="default"
        onConfirm={handleResumeWorkout}
        onClose={() => void handleDiscardWorkout()}
      />

      <UsernameDialog
        isOpen={isUsernameDialogOpen}
        username={user?.username ?? ""}
        onClose={() => setIsUsernameDialogOpen(false)}
        onSave={(username) => updateUserPreferences({ username })}
      />
    </>
  );
}
