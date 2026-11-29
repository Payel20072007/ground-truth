"use client";

import React from "react";
import { Layers } from "lucide-react";
import { CrossSensorMatchResponse, SiteFeature } from "@/types/groundTruth";

export function PriorityDonutWidget({
  sites,
  avgTruthScore,
  loading = false,
}: {
  sites: SiteFeature[];
  avgTruthScore: number;
  loading?: boolean;
}) {
  const count = sites.length;
  const total = Math.max(1, count);
  const high = sites.filter((s) => s.properties.priority === "high").length;
  const med = sites.filter((s) => s.properties.priority === "medium").length;
  const low = sites.filter((s) => s.properties.priority === "low").length;

  const size = 96;
  const stroke = 10;
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;

  const highLen = (high / total) * circ;
  const medLen = (med / total) * circ;
  const lowLen = (low / total) * circ;

  return (
    <section className="gt-hud-panel p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-[#F3F4F6]">
          Priority distribution
        </h2>
        <span className="text-xs text-[#A1A6B3]">{count} sites</span>
      </div>

      {loading ? (
        <div className="h-24 rounded-[8px] bg-[#1E2027]" />
      ) : count === 0 ? (
        <div className="gt-hud-subcard p-4 text-center text-xs text-[#A1A6B3]">
          No sites match the selected filters.
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <div className="relative flex shrink-0 items-center justify-center">
            <svg width={size} height={size} className="-rotate-90">
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="#2C2F38"
                strokeWidth={stroke}
              />
              {high > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth={stroke}
                  strokeDasharray={`${highLen} ${circ}`}
                  strokeDashoffset={0}
                />
              )}
              {med > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={stroke}
                  strokeDasharray={`${medLen} ${circ}`}
                  strokeDashoffset={-highLen}
                />
              )}
              {low > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke="#22C55E"
                  strokeWidth={stroke}
                  strokeDasharray={`${lowLen} ${circ}`}
                  strokeDashoffset={-(highLen + medLen)}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-base font-semibold tabular-nums text-[#F3F4F6]">
                {avgTruthScore}
              </span>
              <span className="text-xs text-[#A1A6B3]">Avg</span>
            </div>
          </div>

          <div className="flex-1 space-y-2 text-xs">
            {[
              { label: "High priority", count: high, color: "bg-[#EF4444]" },
              { label: "Medium priority", count: med, color: "bg-[#F59E0B]" },
              { label: "Low priority", count: low, color: "bg-[#22C55E]" },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[#A1A6B3]">
                  <span className={`h-2 w-2 rounded-[2px] ${row.color}`} />
                  {row.label}
                </span>
                <span className="font-semibold tabular-nums text-[#F3F4F6]">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function PriorityScoreLegend() {
  return (
    <section className="gt-hud-panel p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-[#F3F4F6]">Priority score</h2>
        <span className="text-xs text-[#A1A6B3]">0–100 scale</span>
      </div>

      <div className="grid grid-cols-3 gap-1">
        <div className="h-2 rounded-[4px] bg-[#22C55E]" />
        <div className="h-2 rounded-[4px] bg-[#F59E0B]" />
        <div className="h-2 rounded-[4px] bg-[#EF4444]" />
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-[#A1A6B3]">
        <span>Low priority</span>
        <span>Moderate</span>
        <span>Suspected change</span>
      </div>
    </section>
  );
}

export function MatchingCandidatesCard({
  selectedSiteId,
  matchData,
  loading = false,
  error = null,
  onSelectSite,
}: {
  selectedSiteId: string | null;
  matchData: CrossSensorMatchResponse | null;
  loading?: boolean;
  error?: string | null;
  onSelectSite?: (siteId: string) => void;
}) {
  const candidates =
    (matchData?.top_matches ?? [])
      .filter((m) => m.site_id !== selectedSiteId)
      .slice(0, 3);

  return (
    <section className="gt-hud-panel p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3F4F6]">
          <Layers className="h-4 w-4 text-[#22D3EE]" strokeWidth={1.75} />
          Similar sites
        </span>
        {matchData && (
          <span className="text-xs text-[#A1A6B3]">
            FAISS {Math.round(matchData.confidence * 100)}%
          </span>
        )}
      </div>

      {error ? (
        <div className="rounded-[8px] border border-[#EF4444]/40 bg-[#1E2027] p-2 text-xs text-[#EF4444]">
          {error}
        </div>
      ) : loading ? (
        <div className="space-y-2">
          <div className="h-8 rounded-[8px] bg-[#1E2027]" />
          <div className="h-8 rounded-[8px] bg-[#1E2027]" />
        </div>
      ) : candidates.length === 0 ? (
        <p className="text-xs text-[#A1A6B3]">No similar candidate sites found.</p>
      ) : (
        <div className="space-y-2">
          {candidates.map((m, idx) => (
            <button
              key={`${m.site_id}-${idx}`}
              type="button"
              onClick={() => onSelectSite?.(m.site_id)}
              className="flex w-full items-center justify-between rounded-[8px] border border-[#2C2F38] bg-[#1E2027] px-3 py-2 text-xs transition-colors duration-150 hover:border-[#22D3EE] hover:bg-[#252830] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
            >
              <span className="font-mono font-medium text-[#F3F4F6]">
                {m.site_id}
              </span>
              <span className="tabular-nums text-[#22D3EE]">
                {(m.similarity_score * 100).toFixed(0)}% match
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
