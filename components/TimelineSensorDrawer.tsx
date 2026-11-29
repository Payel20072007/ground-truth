"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { TimelineObservation } from "@/types/groundTruth";

interface TimelineSensorDrawerProps {
  observations: TimelineObservation[];
  activeIndex: number;
  onChangeIndex: (idx: number) => void;
  loading?: boolean;
  error?: string | null;
}

function formatAcquisitionDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function TimelineSensorDrawer({
  observations,
  activeIndex,
  onChangeIndex,
  loading = false,
  error = null,
}: TimelineSensorDrawerProps) {
  const clampedIdx = Math.min(
    Math.max(0, activeIndex),
    Math.max(0, observations.length - 1)
  );
  const currentObs = observations[clampedIdx];

  return (
    <section
      className="gt-hud-panel w-full p-3"
      aria-label="Acquisition date timeline"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F4F6]">
          <Calendar className="h-4 w-4 text-[#22D3EE]" strokeWidth={1.75} />
          <span>Acquisition timeline</span>
        </div>
        {currentObs && !loading && (
          <span className="text-xs text-[#A1A6B3]">
            {currentObs.sensor} •{" "}
            {(Number.isFinite(currentObs.area_ha)
              ? currentObs.area_ha
              : 0
            ).toFixed(1)}{" "}
            ha changed
          </span>
        )}
      </div>

      {error ? (
        <div className="rounded-[8px] border border-[#EF4444]/40 bg-[#1E2027] p-2 text-xs text-[#EF4444]">
          {error}
        </div>
      ) : loading ? (
        <div className="h-10 rounded-[8px] bg-[#1E2027]" />
      ) : observations.length === 0 ? (
        <p className="text-xs text-[#A1A6B3]">
          No acquisition observations available for this site.
        </p>
      ) : (
        <div className="space-y-2">
          {/* Dated track with markers where imagery exists */}
          <div className="relative flex items-center justify-between px-2 pt-1">
            <div className="absolute right-4 left-4 top-1/2 h-0.5 -translate-y-1/2 bg-[#2C2F38]" />
            {observations.map((obs, idx) => {
              const active = idx === clampedIdx;
              return (
                <button
                  key={`${obs.date}-${idx}`}
                  type="button"
                  onClick={() => onChangeIndex(idx)}
                  title={`${obs.sensor} (${obs.date})`}
                  className={`relative z-10 flex items-center gap-2 rounded-[8px] border px-2.5 py-1 text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
                    active
                      ? "border-[#22D3EE] bg-[#1E2027] text-[#F3F4F6]"
                      : "border-[#2C2F38] bg-[#181A1F] text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-[2px] ${
                      active ? "bg-[#22D3EE]" : "bg-[#7C8291]"
                    }`}
                  />
                  <span className="font-mono">
                    {formatAcquisitionDate(obs.date)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
