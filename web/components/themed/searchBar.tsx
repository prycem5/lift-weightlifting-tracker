"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";
import { Exercise } from "@/types/liftEntities";
import { useAppData } from "@/context/AppDataContext";

type SearchBarProps = {
  readonly onSelectExercise: (exercise: Exercise) => void;
};

export const SearchBar = ({ onSelectExercise }: SearchBarProps) => {
  const { exercises, isLoading } = useAppData();
  const [input, setInput] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const filtered = exercises.filter((exercise) =>
    exercise.name.toLowerCase().includes(input.trim().toLowerCase())
  );

  const handleSelectExercise = (exercise: Exercise) => {
    onSelectExercise(exercise);
    setInput("");
    setIsFocused(false);
  };

  return (
    <div className="relative w-full">
      <div className="relative flex w-full items-center">
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 text-secondary"
        />
        <input
          id="search-input"
          type="text"
          value={input}
          placeholder="Search exercises..."
          onChange={(event) => setInput(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-label="Search exercises"
          aria-expanded={isFocused}
          aria-controls={isFocused ? "exercise-search-results" : undefined}
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-border-subtle bg-elevated py-2.5 pl-10 pr-10 text-base text-primary placeholder:text-muted focus:border-accent focus:outline-none"
        />
        {input && (
          <button
            type="button"
            onClick={() => setInput("")}
            className="absolute right-2 flex h-10 w-10 items-center justify-center rounded-full text-secondary transition-colors active:opacity-80 hover:text-primary"
            aria-label="Clear search"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {isFocused && (
        <div className="relative z-20 mt-2 max-h-72 overflow-hidden rounded-2xl border border-border-subtle bg-surface">
          {isLoading ? (
            <div
              className="space-y-2 p-3"
              role="status"
              aria-label="Loading exercises"
              aria-live="polite"
            >
              <div className="h-11 animate-pulse rounded-xl bg-elevated" />
              <div className="h-11 animate-pulse rounded-xl bg-elevated" />
            </div>
          ) : input.trim() === "" ? (
            <p className="p-4 text-center text-sm text-muted">
              Type to search exercises.
            </p>
          ) : filtered.length > 0 ? (
            <ul
              id="exercise-search-results"
              role="listbox"
              className="divide-y divide-border-subtle overflow-y-auto"
            >
              {filtered.map((exercise) => (
                <li
                  key={exercise.entityId || exercise.SK || exercise.name}
                  role="option"
                  aria-selected="false"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectExercise(exercise)}
                    className="min-h-12 w-full px-3 text-left transition-colors active:bg-elevated hover:bg-elevated"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-primary">
                        {exercise.name}
                      </span>
                      {exercise.equipmentType && (
                        <span className="text-xs text-secondary">
                          {exercise.equipmentType}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[11px] uppercase tracking-wider text-muted">
                      {exercise.muscleGroup}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-center text-sm text-muted">
              No matching exercises found.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
