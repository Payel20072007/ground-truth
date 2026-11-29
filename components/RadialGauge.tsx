"use client";

import React from "react";

interface RadialGaugeProps {
  value: number; // 0 to 100
  size?: number;
  strokeWidth?: number;
  label?: string;
  accent?: "auto" | "cyan" | "high" | "medium" | "low";
}

export function RadialGauge({
  value,
  size = 96,
  strokeWidth = 8,
  label,
  accent = "auto",
}: RadialGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const resolvedAccent =
    accent !== "auto"
      ? accent
      : clamped >= 75
        ? "high"
        : clamped >= 45
          ? "medium"
          : "low";

  const strokeColor = {
    high: "#EF4444",
    medium: "#F59E0B",
    low: "#22C55E",
    cyan: "#22D3EE",
  }[resolvedAccent];

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#2C2F38"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-200 ease-out"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-semibold tabular-nums text-[#F3F4F6]">
          {Math.round(clamped)}
        </span>
        {label && (
          <span className="text-xs text-[#A1A6B3]">{label}</span>
        )}
      </div>
    </div>
  );
}
