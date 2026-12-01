"use client";

import { useEffect, useState } from "react";

interface WorkoutTimerProps {
  startTime: Date;
  variant: "compact" | "header";
  className?: string;
}

const getElapsedSeconds = (startTime: Date): number =>
  Math.max(0, Math.floor((Date.now() - startTime.getTime()) / 1000));

const formatElapsed = (totalSeconds: number): string => {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

export const WorkoutTimer = ({
  startTime,
  variant,
  className = "",
}: WorkoutTimerProps) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    getElapsedSeconds(startTime)
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds(getElapsedSeconds(startTime));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <p
      className={`${variant === "compact" ? "text-[17px] font-bold leading-tight" : "text-[22px] font-bold"} ${className} tabular-nums`}
    >
      {formatElapsed(elapsedSeconds)}
    </p>
  );
};
