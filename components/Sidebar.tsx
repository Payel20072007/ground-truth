"use client";

import React, { useState } from "react";
import {
  Activity,
  ListChecks,
  Map as MapIcon,
  ScanSearch,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { NavTab, PriorityLevel, ReviewStatus } from "@/types/groundTruth";
import { RadialGauge } from "./RadialGauge";

interface SidebarProps {
  activeNav: NavTab;
  onSelectNav: (tab: NavTab) => void;
  priorityFilter: "all" | PriorityLevel;
  onChangePriorityFilter: (val: "all" | PriorityLevel) => void;
  statusFilter: "all" | ReviewStatus;
  onChangeStatusFilter: (val: "all" | ReviewStatus) => void;
  avgTruthScore: number;
  activeSiteCount: number;
  highPriorityCount: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: "map", label: "Command map", icon: MapIcon },
  { id: "queue", label: "Priority queue", icon: ListChecks },
  { id: "analyzer", label: "Image pair analyzer", icon: ScanSearch },
  { id: "status", label: "System status", icon: Activity },
];

const PRIORITY_OPTIONS: {
  value: "all" | PriorityLevel;
  label: string;
  dotColor?: string;
}[] = [
  { value: "all", label: "All" },
  { value: "high", label: "High", dotColor: "bg-[#EF4444]" },
  { value: "medium", label: "Medium", dotColor: "bg-[#F59E0B]" },
  { value: "low", label: "Low", dotColor: "bg-[#22C55E]" },
];

const STATUS_OPTIONS: { value: "all" | ReviewStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending_review", label: "Pending review" },
  { value: "under_review", label: "Under review" },
  { value: "reviewed", label: "Reviewed" },
];

function FilterControls({
  priorityFilter,
  onChangePriorityFilter,
  statusFilter,
  onChangeStatusFilter,
}: Pick<
  SidebarProps,
  | "priorityFilter"
  | "onChangePriorityFilter"
  | "statusFilter"
  | "onChangeStatusFilter"
>) {
  return (
    <div className="space-y-4">
      <div>
        <label className="mb-2 block text-xs font-medium text-[#A1A6B3]">
          Priority level
        </label>
        <div className="grid grid-cols-2 gap-2">
          {PRIORITY_OPTIONS.map((opt) => {
            const selected = priorityFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangePriorityFilter(opt.value)}
                className={`flex items-center justify-center gap-2 rounded-[8px] border px-2 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
                  selected
                    ? "border-[#22D3EE] bg-[#1E2027] text-[#F3F4F6]"
                    : "border-[#2C2F38] bg-[#181A1F] text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                }`}
              >
                {opt.dotColor && (
                  <span
                    className={`h-2 w-2 rounded-[2px] ${opt.dotColor}`}
                  />
                )}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-medium text-[#A1A6B3]">
          Review status
        </label>
        <div className="grid grid-cols-2 gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const selected = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeStatusFilter(opt.value)}
                className={`rounded-[8px] border px-2 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
                  selected
                    ? "border-[#22D3EE] bg-[#1E2027] text-[#F3F4F6]"
                    : "border-[#2C2F38] bg-[#181A1F] text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  const {
    activeNav,
    onSelectNav,
    priorityFilter,
    onChangePriorityFilter,
    statusFilter,
    onChangeStatusFilter,
    avgTruthScore,
    activeSiteCount,
    highPriorityCount,
    mobileOpen,
    onCloseMobile,
  } = props;

  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const hasActiveFilter = priorityFilter !== "all" || statusFilter !== "all";

  return (
    <>
      {/* Desktop Rail */}
      <aside className="relative z-[500] hidden h-full w-14 shrink-0 flex-col items-center justify-between border-r border-[#2C2F38] bg-[#181A1F] py-3 lg:flex">
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectNav("map")}
            title="Ground Truth — Command map"
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-[8px] border border-[#2C2F38] bg-[#1E2027] transition-colors duration-150 hover:border-[#22D3EE] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <img
              src="/ground-truth-logo.png"
              alt="Ground Truth"
              className="h-full w-full object-cover"
            />
          </button>

          <div className="h-px w-8 bg-[#2C2F38]" />

          <nav
            className="flex flex-col items-center gap-2"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  title={item.label}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-[8px] border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
                    isActive
                      ? "border-[#22D3EE] bg-[#1E2027] text-[#22D3EE]"
                      : "border-transparent text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                  {item.id === "queue" && highPriorityCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-[8px] bg-[#EF4444] px-1 text-xs font-semibold text-white">
                      {highPriorityCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="h-px w-8 bg-[#2C2F38]" />

          <button
            type="button"
            onClick={() => setFilterPopoverOpen((v) => !v)}
            title="Filter flagged sites"
            className={`relative flex h-9 w-9 items-center justify-center rounded-[8px] border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
              filterPopoverOpen || hasActiveFilter
                ? "border-[#22D3EE] bg-[#1E2027] text-[#22D3EE]"
                : "border-transparent text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
            {hasActiveFilter && (
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-[2px] bg-[#22D3EE]" />
            )}
          </button>
        </div>

        <div
          title={`Average priority score across ${activeSiteCount} sites: ${avgTruthScore}`}
          className="flex flex-col items-center gap-1"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#2C2F38] bg-[#1E2027] font-mono text-xs font-semibold text-[#F3F4F6]">
            {avgTruthScore}
          </div>
          <span className="text-xs text-[#A1A6B3]">Avg</span>
        </div>

        {filterPopoverOpen && (
          <div className="gt-hud-panel absolute top-44 left-16 z-[600] w-64 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F3F4F6]">
                Site filters
              </span>
              <div className="flex items-center gap-2">
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      onChangePriorityFilter("all");
                      onChangeStatusFilter("all");
                    }}
                    className="text-xs font-medium text-[#22D3EE] hover:underline focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFilterPopoverOpen(false)}
                  aria-label="Close filters"
                  className="rounded-[8px] p-1 text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
            <FilterControls
              priorityFilter={priorityFilter}
              onChangePriorityFilter={onChangePriorityFilter}
              statusFilter={statusFilter}
              onChangeStatusFilter={onChangeStatusFilter}
            />
          </div>
        )}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[1100] flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-[#2C2F38] bg-[#181A1F] p-4">
            <div>
              <div className="flex items-center justify-between border-b border-[#2C2F38] pb-3">
                <div className="flex items-center gap-2">
                  <img
                    src="/ground-truth-logo.png"
                    alt="Ground Truth"
                    className="h-8 w-8 rounded-[8px] border border-[#2C2F38] object-cover"
                  />
                  <div>
                    <h1 className="text-sm font-semibold text-[#F3F4F6]">
                      Ground Truth
                    </h1>
                    <p className="text-xs text-[#A1A6B3]">
                      GIS investigation tool
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close navigation menu"
                  className="rounded-[8px] p-1 text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <nav className="mt-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectNav(item.id);
                        onCloseMobile?.();
                      }}
                      className={`flex w-full items-center justify-between rounded-[8px] border px-3 py-2 text-xs font-medium transition-colors duration-150 ${
                        isActive
                          ? "border-[#22D3EE] bg-[#1E2027] text-[#22D3EE]"
                          : "border-transparent text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                        {item.label}
                      </span>
                      {item.id === "queue" && highPriorityCount > 0 && (
                        <span className="rounded-[8px] bg-[#EF4444]/15 px-2 py-0.5 text-xs font-semibold text-[#EF4444]">
                          {highPriorityCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 border-t border-[#2C2F38] pt-4">
                <FilterControls
                  priorityFilter={priorityFilter}
                  onChangePriorityFilter={onChangePriorityFilter}
                  statusFilter={statusFilter}
                  onChangeStatusFilter={onChangeStatusFilter}
                />
              </div>
            </div>

            <div className="gt-hud-subcard flex flex-col items-center p-3">
              <RadialGauge
                value={avgTruthScore}
                size={88}
                strokeWidth={7}
                label="Avg"
                accent="auto"
              />
              <p className="mt-2 text-xs font-medium text-[#A1A6B3]">
                Average score ({activeSiteCount} sites)
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
