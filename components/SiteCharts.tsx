"use client";

import React, { useId, useState } from "react";
import { SiteFeature, SiteProperties } from "@/types/groundTruth";

interface PermitComplianceDonutProps {
  site: SiteProperties;
}

type DonutSegmentKey = "in_permit" | "out_of_permit";

export function PermitComplianceDonut({ site }: PermitComplianceDonutProps) {
  const [hoveredSegment, setHoveredSegment] = useState<DonutSegmentKey | null>(
    null
  );

  const totalChanged = Number.isFinite(site.area_changed_ha)
    ? Math.max(0, site.area_changed_ha)
    : 0;
  const rawOut = Number.isFinite(site.out_of_permit_ha)
    ? Math.max(0, site.out_of_permit_ha)
    : 0;

  const inPermitHa = Math.max(
    0,
    Number((totalChanged - rawOut).toFixed(2))
  );
  const outOfPermitHa = Number(rawOut.toFixed(2));
  const illegalPct =
    totalChanged > 0
      ? Math.min(100, Math.max(0, Math.round((outOfPermitHa / totalChanged) * 100)))
      : 0;
  const authorizedPct = totalChanged > 0 ? 100 - illegalPct : 0;

  const segmentSum = inPermitHa + outOfPermitHa;
  const size = 148;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const authorizedArc =
    segmentSum > 0
      ? Number(((inPermitHa / segmentSum) * circumference).toFixed(2))
      : 0;
  const encroachmentArc =
    segmentSum > 0
      ? Number(((outOfPermitHa / segmentSum) * circumference).toFixed(2))
      : 0;
  const roundedCircumference = Number(circumference.toFixed(2));

  const tooltipData =
    hoveredSegment === "in_permit"
      ? {
          label: "Authorized In-Permit",
          value: `${inPermitHa} ha (${authorizedPct}%)`,
          dotClass: "bg-emerald-500",
        }
      : hoveredSegment === "out_of_permit"
        ? {
            label: "Out-of-Permit Encroachment",
            value: `${outOfPermitHa} ha (${illegalPct}%)`,
            dotClass: "bg-red-500",
          }
        : null;

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-100">
          Permit compliance
        </span>
        <span className="font-mono text-xs text-slate-400">
          {totalChanged.toFixed(1)} ha total
        </span>
      </div>

      {totalChanged <= 0 ? (
        <div className="py-4 text-center text-xs text-slate-400">
          No surface disturbance recorded for this site.
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex items-center justify-center">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="h-36 w-36 -rotate-90 overflow-visible"
              role="img"
              aria-label={`Permit compliance donut: ${illegalPct}% out-of-permit encroachment`}
            >
              {/* Background track */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#1e293b"
                strokeWidth={strokeWidth}
              />

              {/* Authorized In-Permit segment (Emerald) */}
              {inPermitHa > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth={
                    hoveredSegment === "in_permit"
                      ? strokeWidth + 3
                      : strokeWidth
                  }
                  strokeDasharray={`${authorizedArc} ${roundedCircumference}`}
                  strokeDashoffset={0}
                  className="cursor-pointer transition-all duration-300 ease-out"
                  onMouseEnter={() => setHoveredSegment("in_permit")}
                  onMouseLeave={() => setHoveredSegment(null)}
                />
              )}

              {/* Out-of-Permit Encroachment segment (Red) */}
              {outOfPermitHa > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth={
                    hoveredSegment === "out_of_permit"
                      ? strokeWidth + 3
                      : strokeWidth
                  }
                  strokeDasharray={`${encroachmentArc} ${roundedCircumference}`}
                  strokeDashoffset={-authorizedArc}
                  className="cursor-pointer transition-all duration-300 ease-out"
                  onMouseEnter={() => setHoveredSegment("out_of_permit")}
                  onMouseLeave={() => setHoveredSegment(null)}
                />
              )}
            </svg>

            {/* Center readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-semibold tabular-nums text-slate-100">
                {illegalPct}%
              </span>
              <span className="text-xs text-slate-400">Illegal</span>
            </div>

            {/* Hover tooltip */}
            {tooltipData && (
              <div className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 shadow-lg">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-[2px] ${tooltipData.dotClass}`}
                  />
                  <span className="font-medium">{tooltipData.label}:</span>
                  <span className="font-mono">{tooltipData.value}</span>
                </div>
              </div>
            )}
          </div>

          {/* Clean legend with hectare values */}
          <div className="w-full space-y-1.5 border-t border-slate-800 pt-2.5 text-xs">
            <div
              className="flex items-center justify-between gap-2 rounded px-1 py-0.5 transition-colors hover:bg-slate-800/60"
              onMouseEnter={() => setHoveredSegment("in_permit")}
              onMouseLeave={() => setHoveredSegment(null)}
            >
              <span className="flex items-center gap-2 text-slate-300">
                <span className="h-2.5 w-2.5 shrink-0 rounded-[2px] bg-[#10b981]" />
                Authorized In-Permit
              </span>
              <span className="font-mono font-medium tabular-nums text-slate-100">
                {inPermitHa} ha
              </span>
            </div>

            <div
              className="flex items-center justify-between gap-2 rounded px-1 py-0.5 transition-colors hover:bg-slate-800/60"
              onMouseEnter={() => setHoveredSegment("out_of_permit")}
              onMouseLeave={() => setHoveredSegment(null)}
            >
              <span className="flex items-center gap-2 text-slate-300">
                <span className="h-2.5 w-2.5 shrink-0 rounded-[2px] bg-[#ef4444]" />
                Out-of-Permit Encroachment
              </span>
              <span className="font-mono font-medium tabular-nums text-slate-100">
                {outOfPermitHa} ha
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface RegionalRiskComparisonProps {
  sites: SiteFeature[];
  selectedSiteId: string | null;
  onSelectSite: (siteId: string) => void;
  loading?: boolean;
}

export function RegionalRiskComparison({
  sites,
  selectedSiteId,
  onSelectSite,
  loading = false,
}: RegionalRiskComparisonProps) {
  const topSites = [...sites]
    .sort((a, b) => b.properties.truth_score - a.properties.truth_score)
    .slice(0, 5);

  const maxArea = topSites.reduce((max, feature) => {
    const area = Number.isFinite(feature.properties.area_changed_ha)
      ? Math.max(0, feature.properties.area_changed_ha)
      : 0;
    return area > max ? area : max;
  }, 0);

  return (
    <section
      className="rounded-lg border border-slate-800 bg-slate-900/80 p-3"
      aria-label="Regional risk and encroachment comparison"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-slate-100">
          Regional risk comparison
        </h2>
        <span className="text-xs text-slate-400">
          Top {topSites.length} by score
        </span>
      </div>

      {loading ? (
        <div className="space-y-2">
          <div className="h-14 rounded-lg bg-slate-800/60" />
          <div className="h-14 rounded-lg bg-slate-800/60" />
          <div className="h-14 rounded-lg bg-slate-800/60" />
        </div>
      ) : topSites.length === 0 ? (
        <p className="py-3 text-center text-xs text-slate-400">
          No sites available for comparison.
        </p>
      ) : (
        <div className="space-y-2">
          {topSites.map((feature) => {
            const site = feature.properties;
            const isSelected = site.id === selectedSiteId;

            const totalArea = Number.isFinite(site.area_changed_ha)
              ? Math.max(0, site.area_changed_ha)
              : 0;
            const outOfPermitHa = Number.isFinite(site.out_of_permit_ha)
              ? Math.max(0, Number(site.out_of_permit_ha.toFixed(1)))
              : 0;
            const authorizedHa = Math.max(
              0,
              Number((totalArea - outOfPermitHa).toFixed(1))
            );
            const denominator = Math.max(authorizedHa + outOfPermitHa, totalArea);

            const totalBarPct =
              maxArea > 0 ? Math.min(100, (denominator / maxArea) * 100) : 0;
            const authorizedSharePct =
              denominator > 0 ? (authorizedHa / denominator) * 100 : 0;
            const outSharePct =
              denominator > 0 ? (outOfPermitHa / denominator) * 100 : 0;

            return (
              <button
                key={site.id}
                type="button"
                onClick={() => onSelectSite(site.id)}
                className={`w-full rounded-lg border p-2 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                  isSelected
                    ? "border-cyan-400 bg-slate-800/90"
                    : "border-slate-800 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-800/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="shrink-0 font-mono font-semibold text-cyan-400">
                      {site.id}
                    </span>
                    <span className="truncate font-medium text-slate-200">
                      {site.name}
                    </span>
                  </div>
                  <span className="shrink-0 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-slate-200">
                    {site.truth_score}/100
                  </span>
                </div>

                {/* Scaled horizontal stacked bar (pure SVG) */}
                <div className="mt-2 w-full">
                  <svg
                    viewBox="0 0 200 8"
                    preserveAspectRatio="none"
                    className="h-2 w-full overflow-hidden rounded-[4px] bg-slate-800"
                    aria-hidden="true"
                  >
                    {totalBarPct > 0 && (
                      <>
                        <rect
                          x={0}
                          y={0}
                          width={(totalBarPct * authorizedSharePct) / 50}
                          height={8}
                          fill="#10b981"
                          className="transition-all duration-300 ease-out"
                        />
                        <rect
                          x={(totalBarPct * authorizedSharePct) / 50}
                          y={0}
                          width={(totalBarPct * outSharePct) / 50}
                          height={8}
                          fill="#ef4444"
                          className="transition-all duration-300 ease-out"
                        />
                      </>
                    )}
                  </svg>
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="tabular-nums">
                    {authorizedHa} ha authorized
                  </span>
                  <span className="tabular-nums text-slate-300">
                    {outOfPermitHa} ha out-of-permit
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

interface NdviDeclineChartProps {
  site: SiteProperties;
}

interface NdviPoint {
  year: string;
  value: number;
}

function buildNdviTrajectory(ndviDrop: number): NdviPoint[] {
  const safeDrop = Number.isFinite(ndviDrop) ? Math.abs(ndviDrop) : 0;
  const baseline = 0.72;
  const clamp = (v: number) => Math.max(0.02, Math.min(0.8, Number(v.toFixed(2))));

  const y2022 = clamp(baseline - Math.min(0.02, safeDrop * 0.05));
  const y2023 = clamp(baseline - Math.min(0.06, safeDrop * 0.15));
  const y2024 = clamp(baseline - safeDrop * 0.615);
  const y2025 = clamp(baseline - safeDrop * 0.923);
  const y2026 = clamp(baseline - safeDrop);

  return [
    { year: "2021", value: baseline },
    { year: "2022", value: y2022 },
    { year: "2023", value: y2023 },
    { year: "2024", value: y2024 },
    { year: "2025", value: y2025 },
    { year: "2026", value: y2026 },
  ];
}

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function NdviDeclineChart({ site }: NdviDeclineChartProps) {
  const uid = useId().replace(/:/g, "");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const safeDrop = Number.isFinite(site.ndvi_drop) ? site.ndvi_drop : 0;
  const points = buildNdviTrajectory(safeDrop);

  const width = 360;
  const height = 168;
  const padLeft = 38;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yTicks = [0.8, 0.6, 0.4, 0.2, 0.0];
  const xStep = points.length > 1 ? plotW / (points.length - 1) : 0;
  const toY = (val: number) =>
    padTop + ((0.8 - Math.max(0, Math.min(0.8, val))) / 0.8) * plotH;

  const coords = points.map((pt, idx) => ({
    ...pt,
    x: padLeft + idx * xStep,
    y: toY(pt.value),
  }));

  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-100">
          NDVI vegetation decline
        </span>
        <span className="rounded border border-red-500/40 bg-red-500/10 px-2 py-0.5 font-mono text-xs font-medium text-red-400">
          Net NDVI Loss: {safeDrop.toFixed(2)}
        </span>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={`Multi-year NDVI vegetation decline chart from 2021 to 2026 showing net loss ${safeDrop.toFixed(2)}`}
        >
          <defs>
            <linearGradient
              id={`ndvi-stroke-${uid}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="45%" stopColor="#10b981" />
              <stop offset="72%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
            <linearGradient
              id={`ndvi-fill-${uid}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
              <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Horizontal Y-axis gridlines & labels */}
          {yTicks.map((tick) => {
            const y = toY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#1e293b"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 6}
                  y={y + 4}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize="11"
                  className="font-mono"
                >
                  {tick > 0 ? `+${tick.toFixed(1)}` : "0.0"}
                </text>
              </g>
            );
          })}

          {/* Area under curve */}
          {areaPath && (
            <path
              d={areaPath}
              fill={`url(#ndvi-fill-${uid})`}
              className="transition-all duration-300 ease-out"
            />
          )}

          {/* Smooth gradient trajectory line */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={`url(#ndvi-stroke-${uid})`}
              strokeWidth={2.5}
              strokeLinecap="round"
              className="transition-all duration-300 ease-out"
            />
          )}

          {/* Data markers, value labels & X-axis years */}
          {coords.map((pt, idx) => {
            const isHovered = hoveredIdx === idx;
            const pointColor =
              idx <= 2 ? "#10b981" : idx === 3 ? "#f59e0b" : "#ef4444";

            return (
              <g
                key={pt.year}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* Invisible hit target */}
                <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />

                {/* Value readout directly above point */}
                <text
                  x={pt.x}
                  y={pt.y - 9}
                  textAnchor="middle"
                  fill={isHovered ? "#f8fafc" : "#cbd5e1"}
                  fontSize="10.5"
                  fontWeight={isHovered ? 600 : 500}
                  className="font-mono"
                >
                  {`+${pt.value.toFixed(2)}`}
                </text>

                {/* Marker dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5.5 : 4}
                  fill="#0f172a"
                  stroke={pointColor}
                  strokeWidth={2.2}
                  className="transition-all duration-150"
                />

                {/* X-axis year label */}
                <text
                  x={pt.x}
                  y={height - 6}
                  textAnchor="middle"
                  fill={isHovered ? "#f8fafc" : "#94a3b8"}
                  fontSize="11"
                  className="font-mono"
                >
                  {pt.year}
                </text>
              </g>
            );
          })}
        </svg>

        {activePoint && (
          <div className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-100">
            {activePoint.year}: +{activePoint.value.toFixed(2)} NDVI
          </div>
        )}
      </div>
    </div>
  );
}
