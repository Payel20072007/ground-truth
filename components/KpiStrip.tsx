"use client";

import React from "react";
import { Menu, UploadCloud } from "lucide-react";
import { ConnectionMode } from "@/lib/api";
import { DashboardStats } from "@/types/groundTruth";

interface KpiStripProps {
  stats: DashboardStats;
  connectionMode: ConnectionMode;
  loading?: boolean;
  error?: string | null;
  onOpenUploadModal: () => void;
  onOpenMobileSidebar?: () => void;
}

export function TopCommandBar({
  connectionMode,
  onOpenUploadModal,
  onOpenMobileSidebar,
}: Pick<
  KpiStripProps,
  "connectionMode" | "onOpenUploadModal" | "onOpenMobileSidebar"
>) {
  const isConnected = connectionMode === "connected";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2F38] bg-[#181A1F] px-4 py-2">
      <div className="flex flex-wrap items-center gap-2">
        {onOpenMobileSidebar && (
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#2C2F38] bg-[#1E2027] text-[#F3F4F6] transition-colors duration-150 hover:bg-[#252830] focus-visible:outline-2 focus-visible:outline-[#22D3EE] lg:hidden"
          >
            <Menu className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}

        <div className="flex items-center gap-2">
          <img
            src="/ground-truth-logo.png"
            alt="Ground Truth"
            className="h-6 w-6 rounded-[8px] border border-[#2C2F38] object-cover"
          />
          <span className="text-sm font-semibold text-[#F3F4F6]">
            Ground Truth
          </span>
          <span className="hidden text-xs text-[#A1A6B3] sm:inline">
            • Eastern India mining belt
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-[8px] border px-2 py-1 text-xs font-medium ${
            isConnected
              ? "border-[#22D3EE]/50 bg-[#1E2027] text-[#22D3EE]"
              : "border-[#2C2F38] bg-[#1E2027] text-[#A1A6B3]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-[2px] ${
              isConnected ? "bg-[#22D3EE]" : "bg-[#A1A6B3]"
            }`}
          />
          {isConnected ? "API connected" : "Demo data"}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpenUploadModal}
        className="inline-flex items-center gap-2 rounded-[8px] border border-[#22D3EE] bg-[#1E2027] px-3 py-1.5 text-xs font-medium text-[#22D3EE] transition-colors duration-150 hover:bg-[#252830] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
      >
        <UploadCloud className="h-4 w-4" strokeWidth={1.75} />
        <span>Upload image pair</span>
      </button>
    </div>
  );
}

export function KpiStrip({
  stats,
  loading = false,
  error = null,
}: Pick<KpiStripProps, "stats" | "loading" | "error">) {
  const totalSites = Number.isFinite(stats?.total_sites)
    ? stats.total_sites
    : 0;
  const highPriority = Number.isFinite(stats?.high_priority)
    ? stats.high_priority
    : 0;
  const totalAreaHa = Number.isFinite(stats?.total_area_ha)
    ? stats.total_area_ha
    : 0;
  const awaitingReview = Number.isFinite(stats?.awaiting_review)
    ? stats.awaiting_review
    : 0;

  const items = [
    {
      label: "Total",
      value: totalSites.toString(),
      color: "text-[#F3F4F6]",
    },
    {
      label: "High risk",
      value: highPriority.toString(),
      color: "text-[#EF4444]",
    },
    {
      label: "Area (ha)",
      value: totalAreaHa.toFixed(1),
      color: "text-[#F3F4F6]",
    },
    {
      label: "Pending",
      value: awaitingReview.toString(),
      color: "text-[#F3F4F6]",
    },
  ];

  return (
    <section className="gt-hud-panel p-3" aria-label="Flagged sites summary">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-[#F3F4F6]">Flagged sites</h2>
        <span className="text-xs text-[#A1A6B3]">Sentinel-1 & Sentinel-2</span>
      </div>

      {error ? (
        <div className="rounded-[8px] border border-[#EF4444]/40 bg-[#1E2027] p-2 text-xs text-[#EF4444]">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {items.map((item) => (
            <div
              key={item.label}
              className="gt-hud-subcard flex flex-col justify-between px-2 py-2"
            >
              <span className="text-xs text-[#A1A6B3]">{item.label}</span>
              {loading ? (
                <div className="mt-1 h-6 w-10 rounded-[4px] bg-[#2C2F38]" />
              ) : (
                <span
                  className={`mt-1 text-lg font-semibold tabular-nums ${item.color}`}
                >
                  {item.value}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
