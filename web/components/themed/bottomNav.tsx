"use client";

import { History, Home, Plus, User } from "lucide-react";
import { ActiveWorkoutSheet } from "@/components/themed/activeWorkoutSheet";
import type { RestoredWorkoutData } from "@/app/(pwa)/dashboard/page";

export type NavTab = "dashboard" | "history" | "profile";

interface BottomNavBarProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  isWorkoutActive: boolean;
  setIsWorkoutActive: (active: boolean) => void;
  restoredData: RestoredWorkoutData | null;
  onWorkoutEnd: () => void;
}

export const BottomNavBar = ({
  currentTab,
  onTabChange,
  isWorkoutActive,
  setIsWorkoutActive,
  restoredData,
  onWorkoutEnd,
}: BottomNavBarProps) => {
  const startsWorkout = !isWorkoutActive && currentTab === "dashboard";

  const handleCenterButtonClick = () => {
    if (startsWorkout) {
      setIsWorkoutActive(true);
    } else {
      onTabChange("dashboard");
    }
  };

  return (
    <div className="sticky bottom-0 z-30 w-full shrink-0">
      {isWorkoutActive && (
        <div className="mb-2 px-3">
          <ActiveWorkoutSheet
            restoredData={restoredData}
            onWorkoutEnd={onWorkoutEnd}
          />
        </div>
      )}

      <nav
        className="flex min-h-[88px] w-full items-center border-t border-border-subtle bg-app px-5 pt-2 pb-[max(env(safe-area-inset-bottom),28px)]"
        aria-label="Primary"
      >
        <button
          type="button"
          onClick={() => onTabChange("profile")}
          className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors active:opacity-80 ${
            currentTab === "profile" ? "text-accent" : "text-muted"
          }`}
          aria-current={currentTab === "profile" ? "page" : undefined}
          aria-label="Profile"
        >
          <User size={24} strokeWidth={2} aria-hidden="true" />
          <span>Profile</span>
        </button>

        <button
          type="button"
          onClick={handleCenterButtonClick}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-accent-contrast transition-transform active:scale-95 motion-reduce:transition-none"
          aria-label={startsWorkout ? "Start workout" : "Home"}
        >
          {startsWorkout ? (
            <Plus size={26} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Home size={26} strokeWidth={2} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("history")}
          className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors active:opacity-80 ${
            currentTab === "history" ? "text-accent" : "text-muted"
          }`}
          aria-current={currentTab === "history" ? "page" : undefined}
          aria-label="History"
        >
          <History size={24} strokeWidth={2} aria-hidden="true" />
          <span>History</span>
        </button>
      </nav>
    </div>
  );
};
