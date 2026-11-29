"use client";

import React from "react";
import {
  Activity,
  ArrowUpRight,
  Cpu,
  Database,
  FileDown,
  MapPin,
  Radar,
  Server,
} from "lucide-react";
import { API_BASE, ConnectionMode } from "@/lib/api";
import { SiteFeature, SiteProperties } from "@/types/groundTruth";

export function PriorityQueueView({
  sites,
  selectedSiteId,
  onSelectAndFocusMap,
  onExportPdf,
}: {
  sites: SiteFeature[];
  selectedSiteId: string | null;
  onSelectAndFocusMap: (siteId: string) => void;
  onExportPdf: (site: SiteProperties) => void;
}) {
  const sorted = [...sites].sort(
    (a, b) => b.properties.truth_score - a.properties.truth_score
  );

  return (
    <div className="gt-hud-panel flex h-full min-h-[380px] flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2F38] bg-[#181A1F] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[#F3F4F6]">
            Priority queue
          </h2>
          <p className="text-xs text-[#A1A6B3]">
            Ranked by TruthScore, area outside sample permit boundary, and NDVI
            change
          </p>
        </div>
        <span className="rounded-[8px] border border-[#2C2F38] bg-[#1E2027] px-3 py-1 font-mono text-xs font-medium text-[#22D3EE]">
          {sorted.length} sites
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-6 text-xs text-[#A1A6B3]">
          No sites match the active filters.
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-4">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#2C2F38] text-xs font-medium text-[#A1A6B3]">
                <th className="pb-2 pr-3">Site</th>
                <th className="px-3 pb-2">TruthScore</th>
                <th className="px-3 pb-2">Changed / Outside boundary</th>
                <th className="px-3 pb-2">NDVI change</th>
                <th className="px-3 pb-2">Status</th>
                <th className="pb-2 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2C2F38]">
              {sorted.map((feature) => {
                const s = feature.properties;
                const selected = s.id === selectedSiteId;
                const priorityColor =
                  s.priority === "high"
                    ? "text-[#EF4444] border-[#EF4444]/50"
                    : s.priority === "medium"
                      ? "text-[#F59E0B] border-[#F59E0B]/50"
                      : "text-[#22C55E] border-[#22C55E]/50";

                const statusLabel =
                  s.status === "pending_review"
                    ? "Pending review"
                    : s.status === "under_review"
                      ? "Under review"
                      : "Reviewed";

                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectAndFocusMap(s.id)}
                    className={`cursor-pointer transition-colors duration-150 ${
                      selected ? "bg-[#1E2027]" : "hover:bg-[#252830]"
                    }`}
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="rounded-[8px] border border-[#2C2F38] bg-[#1E2027] px-2 py-1 font-mono text-xs font-semibold text-[#22D3EE]">
                          {s.id}
                        </span>
                        <div>
                          <p className="font-medium text-[#F3F4F6]">{s.name}</p>
                          <p className="text-xs text-[#A1A6B3]">{s.region}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-[8px] border bg-[#1E2027] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${priorityColor}`}
                      >
                        {s.truth_score}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-[#F3F4F6]">
                      {s.area_changed_ha.toFixed(1)} ha /{" "}
                      {s.out_of_permit_ha.toFixed(1)} ha
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-[#A1A6B3]">
                      {s.ndvi_drop.toFixed(2)}
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-[8px] border border-[#2C2F38] bg-[#1E2027] px-2 py-1 text-xs text-[#A1A6B3]">
                        {statusLabel}
                      </span>
                    </td>
                    <td
                      className="py-3 pl-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectAndFocusMap(s.id)}
                          className="inline-flex items-center gap-1 rounded-[8px] border border-[#22D3EE] bg-[#1E2027] px-2.5 py-1 text-xs font-medium text-[#22D3EE] transition-colors duration-150 hover:bg-[#252830] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                        >
                          <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportPdf(s)}
                          title="Export evidence PDF"
                          className="rounded-[8px] border border-[#2C2F38] bg-[#1E2027] p-1.5 text-[#A1A6B3] transition-colors duration-150 hover:border-[#22D3EE] hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                        >
                          <FileDown className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SystemStatusView({
  connectionMode,
  onRetryConnection,
  siteCount,
}: {
  connectionMode: ConnectionMode;
  onRetryConnection: () => void;
  siteCount: number;
}) {
  const isConnected = connectionMode === "connected";

  const services = [
    {
      name: "FastAPI geospatial service",
      endpoint: API_BASE,
      status: isConnected ? "Connected" : "Demo data",
      active: isConnected,
      icon: Server,
      detail: isConnected
        ? "REST and GeoJSON endpoints active"
        : "Using offline demonstration dataset",
    },
    {
      name: "Sentinel-1 SAR coherence pipeline",
      endpoint: "C-Band IW VV/VH",
      status: "Ready",
      active: true,
      icon: Radar,
      detail: "Backscatter change detection threshold +3.8 dB",
    },
    {
      name: "FAISS cross-sensor vector index",
      endpoint: "IndexFlatIP (512-d)",
      status: "Ready",
      active: true,
      icon: Cpu,
      detail: `${siteCount} indexed AOI footprints`,
    },
    {
      name: "Chain-of-custody audit store",
      endpoint: "Event log",
      status: "Synced",
      active: true,
      icon: Database,
      detail: "Timestamped review and permit overlap recalculation logs",
    },
  ];

  return (
    <div className="gt-hud-panel flex h-full min-h-[380px] flex-col overflow-auto p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#2C2F38] pb-4">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-[#22D3EE]" strokeWidth={1.75} />
          <div>
            <h2 className="text-sm font-semibold text-[#F3F4F6]">
              System status
            </h2>
            <p className="text-xs text-[#A1A6B3]">
              Backend endpoint: <span className="font-mono">{API_BASE}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRetryConnection}
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#22D3EE] bg-[#1E2027] px-3 py-2 text-xs font-medium text-[#22D3EE] transition-colors duration-150 hover:bg-[#252830] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
        >
          Check API connection
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {services.map((svc) => {
          const Icon = svc.icon;
          return (
            <div key={svc.name} className="gt-hud-subcard p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#2C2F38] bg-[#181A1F] text-[#22D3EE]">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#F3F4F6]">
                      {svc.name}
                    </h3>
                    <p className="font-mono text-xs text-[#A1A6B3]">
                      {svc.endpoint}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-[8px] border px-2 py-0.5 text-xs font-medium ${
                    svc.active
                      ? "border-[#22D3EE]/50 bg-[#181A1F] text-[#22D3EE]"
                      : "border-[#2C2F38] bg-[#181A1F] text-[#A1A6B3]"
                  }`}
                >
                  {svc.status}
                </span>
              </div>
              <p className="mt-3 text-xs text-[#A1A6B3]">{svc.detail}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
