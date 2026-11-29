"use client";

import React, { useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Code2,
  FileDown,
  History,
  RefreshCw,
  Send,
  ShieldAlert,
} from "lucide-react";
import {
  AuditLogEntry,
  ChatMessage,
  CrossSensorMatchResponse,
  DrawerTab,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
  GeoJsonPolygon,
  PriorityLevel,
  ReviewStatus,
  SiteProperties,
} from "@/types/groundTruth";
import { NdviDeclineChart, PermitComplianceDonut } from "./SiteCharts";

interface InvestigationDrawerProps {
  site: SiteProperties | null;
  activeTab: DrawerTab;
  onChangeTab: (tab: DrawerTab) => void;
  matchData: CrossSensorMatchResponse | null;
  auditLogs: AuditLogEntry[];
  loadingDetails?: boolean;
  detailsError?: string | null;
  onRecalculatePermit: (
    siteId: string,
    permitGeojson: GeoJsonFeatureCollection | GeoJsonFeature | GeoJsonPolygon
  ) => Promise<void>;
  onSendChat: (siteId: string, message: string) => Promise<{
    reply: string;
    citations: string[];
  }>;
  onSaveReview: (
    siteId: string,
    status: ReviewStatus,
    notes: string
  ) => Promise<void>;
  onExportPdf: (site: SiteProperties) => void;
}

const PRIORITY_BADGE: Record<
  PriorityLevel,
  { text: string; classes: string }
> = {
  high: {
    text: "High priority",
    classes: "border-[#EF4444]/50 bg-[#1E2027] text-[#EF4444]",
  },
  medium: {
    text: "Medium priority",
    classes: "border-[#F59E0B]/50 bg-[#1E2027] text-[#F59E0B]",
  },
  low: {
    text: "Low priority",
    classes: "border-[#22C55E]/50 bg-[#1E2027] text-[#22C55E]",
  },
};

const STATUS_BADGE: Record<ReviewStatus, string> = {
  pending_review: "Pending review",
  under_review: "Under review",
  reviewed: "Reviewed",
};

const QUICK_PROMPTS = [
  "Summarize change evidence",
  "Why is this site high priority?",
  "Draft field inspection checklist",
];

function ScaleBarCaption({ label }: { label: string }) {
  return (
    <div className="mt-1 flex items-center gap-2 text-xs text-[#A1A6B3]">
      <div className="flex items-center">
        <span className="h-2 w-px bg-[#A1A6B3]" />
        <span className="h-0.5 w-10 bg-[#A1A6B3]" />
        <span className="h-2 w-px bg-[#A1A6B3]" />
      </div>
      <span className="font-mono">{label}</span>
    </div>
  );
}

export function InvestigationDrawer({
  site,
  activeTab,
  onChangeTab,
  matchData,
  auditLogs,
  loadingDetails = false,
  detailsError = null,
  onRecalculatePermit,
  onSendChat,
  onSaveReview,
  onExportPdf,
}: InvestigationDrawerProps) {
  const [permitText, setPermitText] = useState("");
  const [showPermitEditor, setShowPermitEditor] = useState(false);
  const [permitError, setPermitError] = useState<string | null>(null);
  const [recalculating, setRecalculating] = useState(false);

  const [copilotOpen, setCopilotOpen] = useState(false);
  const [chatBySite, setChatBySite] = useState<Record<string, ChatMessage[]>>(
    {}
  );
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const [reviewStatus, setReviewStatus] =
    useState<ReviewStatus>("pending_review");
  const [reviewNotes, setReviewNotes] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSavedToast, setReviewSavedToast] = useState(false);

  useEffect(() => {
    if (!site) return;
    setReviewStatus(site.status);
    setReviewNotes(site.notes || "");
    setPermitText(JSON.stringify(site.permit_geojson, null, 2));
    setPermitError(null);
    setReviewError(null);
    setReviewSavedToast(false);
  }, [site]);

  if (!site) {
    return (
      <aside className="gt-hud-panel flex h-full flex-col items-center justify-center p-6 text-center">
        <ShieldAlert
          className="mb-3 h-8 w-8 text-[#A1A6B3]"
          strokeWidth={1.75}
        />
        <p className="text-sm font-semibold text-[#F3F4F6]">
          No site selected
        </p>
        <p className="mt-1 text-xs text-[#A1A6B3]">
          Select a flagged patch on the map or priority queue to inspect
          imagery and permit records.
        </p>
      </aside>
    );
  }

  const messages = chatBySite[site.id] || [
    {
      id: `welcome-${site.id}`,
      role: "assistant" as const,
      content:
        "Ask a question about the detected change area, sample permit overlap, or field inspection steps for this site.",
      timestamp: "Ready",
    },
  ];

  const handleRecalculate = async () => {
    setPermitError(null);
    let parsed: GeoJsonFeatureCollection | GeoJsonFeature | GeoJsonPolygon =
      site.permit_geojson;

    if (showPermitEditor && permitText.trim()) {
      try {
        parsed = JSON.parse(permitText);
      } catch {
        setPermitError("Invalid GeoJSON syntax in permit boundary.");
        return;
      }
    }

    setRecalculating(true);
    try {
      await onRecalculatePermit(site.id, parsed);
    } catch (err) {
      setPermitError(
        err instanceof Error
          ? err.message
          : "Failed to recalculate permit boundary overlap."
      );
    } finally {
      setRecalculating(false);
    }
  };

  const handleChatSubmit = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setChatBySite((prev) => ({
      ...prev,
      [site.id]: [...(prev[site.id] || messages), userMsg],
    }));
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await onSendChat(site.id, trimmed);
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: res.reply,
        citations: res.citations,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setChatBySite((prev) => ({
        ...prev,
        [site.id]: [...(prev[site.id] || []), botMsg],
      }));
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : "Network request to Copilot failed.";
      const errorBubble: ChatMessage = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content: `Error: ${errMsg}`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isError: true,
      };
      setChatBySite((prev) => ({
        ...prev,
        [site.id]: [...(prev[site.id] || []), errorBubble],
      }));
    } finally {
      setChatLoading(false);
    }
  };

  const handleSave = async () => {
    setSavingReview(true);
    setReviewError(null);
    setReviewSavedToast(false);
    try {
      await onSaveReview(site.id, reviewStatus, reviewNotes);
      setReviewSavedToast(true);
      setTimeout(() => setReviewSavedToast(false), 3000);
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "Unable to save review status."
      );
    } finally {
      setSavingReview(false);
    }
  };

  const nonCopilotTab: Exclude<DrawerTab, "copilot"> =
    activeTab === "copilot" ? "intel" : activeTab;

  const tabs: {
    id: Exclude<DrawerTab, "copilot">;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }[] = [
    { id: "intel", label: "Site metrics", icon: ShieldAlert },
    { id: "case", label: "Case & PDF", icon: ClipboardCheck },
    { id: "audit", label: "Audit log", icon: History },
  ];

  const priorityBadge = PRIORITY_BADGE[site.priority] ?? PRIORITY_BADGE.medium;
  const statusLabel = STATUS_BADGE[site.status] ?? "Pending review";
  const safeChangedArea = Number.isFinite(site.area_changed_ha)
    ? site.area_changed_ha
    : 0;
  const safeNdviDrop = Number.isFinite(site.ndvi_drop) ? site.ndvi_drop : 0;
  const safeOutOfPermit = Number.isFinite(site.out_of_permit_ha)
    ? site.out_of_permit_ha
    : 0;
  const safeTruthScore = Number.isFinite(site.truth_score)
    ? site.truth_score
    : 0;

  return (
    <aside className="gt-hud-panel flex h-full min-h-0 flex-col overflow-hidden text-[#F3F4F6]">
      {/* Selected site card — sole location showing site ID and TruthScore */}
      <div className="border-b border-[#2C2F38] bg-[#181A1F] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#A1A6B3]">
              Selected site
            </span>
            <span className="rounded-[8px] border border-[#2C2F38] bg-[#1E2027] px-2 py-0.5 font-mono text-xs font-semibold text-[#22D3EE]">
              {site.id}
            </span>
          </div>
          <span
            className={`rounded-[8px] border px-2 py-0.5 text-xs font-medium ${priorityBadge.classes}`}
          >
            {priorityBadge.text}
          </span>
        </div>

        <div className="mt-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[#F3F4F6]">
              {site.name}
            </h2>
            <p className="mt-1 text-xs text-[#A1A6B3]">
              {site.region} • Detected{" "}
              <span className="font-mono">{site.detected_date}</span>
            </p>
          </div>
          <div className="shrink-0 rounded-[8px] border border-[#2C2F38] bg-[#1E2027] px-2.5 py-1.5 text-right">
            <div className="text-xs text-[#A1A6B3]">TruthScore</div>
            <div className="font-mono text-sm font-semibold text-[#F3F4F6]">
              {safeTruthScore}/100
            </div>
          </div>
        </div>
      </div>

      {/* Main Scrollable Content: Matching views first, then tabs + collapsible Copilot */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* MAIN CONTENT: Larger side-by-side SAR and Optical views */}
        <section aria-label="Matching views">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#F3F4F6]">
              Matching views
            </h3>
            {matchData && Number.isFinite(matchData.confidence) && (
              <span className="text-xs text-[#A1A6B3]">
                FAISS {Math.round(matchData.confidence * 100)}%
              </span>
            )}
          </div>

          {detailsError ? (
            <div className="rounded-[8px] border border-[#EF4444]/40 bg-[#1E2027] p-3 text-xs text-[#EF4444]">
              {detailsError}
            </div>
          ) : loadingDetails ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="h-44 rounded-[8px] bg-[#1E2027]" />
              <div className="h-44 rounded-[8px] bg-[#1E2027]" />
            </div>
          ) : matchData?.sar_image?.url && matchData?.optical_image?.url ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <figure className="gt-hud-subcard overflow-hidden p-2">
                <div className="h-36 w-full overflow-hidden rounded-[8px] border border-[#2C2F38] bg-[#121316]">
                  <img
                    src={matchData.sar_image.url}
                    alt={`${matchData.sar_image.sensor || "Sentinel-1 SAR"} imagery`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="mt-2 space-y-0.5 px-1">
                  <div className="truncate text-xs font-medium text-[#F3F4F6]">
                    {matchData.sar_image.sensor || "Sentinel-1 SAR"}
                  </div>
                  <div className="font-mono text-xs text-[#A1A6B3]">
                    {matchData.sar_image.date || site.detected_date}
                  </div>
                  <ScaleBarCaption label="500 m" />
                </figcaption>
              </figure>

              <figure className="gt-hud-subcard overflow-hidden p-2">
                <div className="h-36 w-full overflow-hidden rounded-[8px] border border-[#2C2F38] bg-[#121316]">
                  <img
                    src={matchData.optical_image.url}
                    alt={`${matchData.optical_image.sensor || "Sentinel-2 Optical"} imagery`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="mt-2 space-y-0.5 px-1">
                  <div className="truncate text-xs font-medium text-[#F3F4F6]">
                    {matchData.optical_image.sensor || "Sentinel-2 Optical"}
                  </div>
                  <div className="font-mono text-xs text-[#A1A6B3]">
                    {matchData.optical_image.date || site.detected_date}
                  </div>
                  <ScaleBarCaption label="500 m" />
                </figcaption>
              </figure>
            </div>
          ) : (
            <div className="gt-hud-subcard p-4 text-center text-xs text-[#A1A6B3]">
              No matching sensor imagery available for this site.
            </div>
          )}
        </section>

        {/* Secondary Investigation Tabs */}
        <section className="gt-hud-subcard overflow-hidden">
          <div className="grid grid-cols-3 border-b border-[#2C2F38] bg-[#181A1F]">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = nonCopilotTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`flex items-center justify-center gap-2 border-b-2 px-2 py-2.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
                    active
                      ? "border-[#22D3EE] bg-[#1E2027] text-[#22D3EE]"
                      : "border-transparent text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-3">
            {nonCopilotTab === "intel" && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-[8px] border border-[#2C2F38] bg-[#181A1F] p-2.5">
                    <div className="text-xs text-[#A1A6B3]">Changed area</div>
                    <div className="mt-1 text-sm font-semibold tabular-nums text-[#F3F4F6]">
                      {safeChangedArea.toFixed(1)} ha
                    </div>
                  </div>

                  <div className="rounded-[8px] border border-[#2C2F38] bg-[#181A1F] p-2.5">
                    <div className="text-xs text-[#A1A6B3]">NDVI change</div>
                    <div className="mt-1 text-sm font-semibold tabular-nums text-[#F3F4F6]">
                      {safeNdviDrop.toFixed(2)}
                    </div>
                  </div>

                  <div className="rounded-[8px] border border-[#2C2F38] bg-[#181A1F] p-2.5">
                    <div className="text-xs text-[#A1A6B3]">Review status</div>
                    <div className="mt-1 text-xs font-medium text-[#22D3EE]">
                      {statusLabel}
                    </div>
                  </div>
                </div>

                <PermitComplianceDonut site={site} />

                <NdviDeclineChart site={site} />

                <div className="rounded-[8px] border border-[#2C2F38] bg-[#181A1F] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#A1A6B3]">
                      Outside sample permit boundary
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-[#F3F4F6]">
                      {safeOutOfPermit.toFixed(1)} ha
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#A1A6B3]">
                    Satellite-based land change indicators require verification.
                    TruthScore represents priority for further investigation, not
                    guilt or probability of illegality.
                  </p>
                </div>

                <div className="rounded-[8px] border border-[#2C2F38] bg-[#181A1F] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#F3F4F6]">
                      Sample permit boundary
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPermitEditor((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#22D3EE] hover:underline focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                    >
                      <Code2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {showPermitEditor ? "Hide GeoJSON" : "Edit GeoJSON"}
                    </button>
                  </div>

                  {showPermitEditor && (
                    <textarea
                      value={permitText}
                      onChange={(e) => setPermitText(e.target.value)}
                      rows={4}
                      spellCheck={false}
                      className="mt-2 w-full rounded-[8px] border border-[#2C2F38] bg-[#121316] p-2 font-mono text-xs text-[#F3F4F6] focus:border-[#22D3EE] focus:outline-none"
                    />
                  )}

                  {permitError && (
                    <p className="mt-2 text-xs text-[#EF4444]">
                      {permitError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleRecalculate}
                    disabled={recalculating}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#22D3EE] bg-[#1E2027] px-3 py-2 text-xs font-medium text-[#22D3EE] transition-colors duration-150 hover:bg-[#252830] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                    {recalculating
                      ? "Recalculating overlap..."
                      : "Recalculate permit overlap"}
                  </button>
                </div>
              </div>
            )}

            {nonCopilotTab === "case" && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#A1A6B3]">
                    Review status
                  </label>
                  <select
                    value={reviewStatus}
                    onChange={(e) =>
                      setReviewStatus(e.target.value as ReviewStatus)
                    }
                    className="w-full rounded-[8px] border border-[#2C2F38] bg-[#121316] px-3 py-2 text-xs text-[#F3F4F6] focus:border-[#22D3EE] focus:outline-none"
                  >
                    <option value="pending_review">Pending review</option>
                    <option value="under_review">Under review</option>
                    <option value="reviewed">Reviewed</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#A1A6B3]">
                    Investigator notes
                  </label>
                  <textarea
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    rows={4}
                    placeholder="Record field observations, lease notes, or verification steps..."
                    className="w-full rounded-[8px] border border-[#2C2F38] bg-[#121316] p-2.5 text-xs leading-relaxed text-[#F3F4F6] placeholder-[#7C8291] focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>

                {reviewError && (
                  <p className="text-xs text-[#EF4444]">{reviewError}</p>
                )}

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={savingReview}
                  className="flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#2C2F38] bg-[#181A1F] px-3 py-2 text-xs font-medium text-[#F3F4F6] transition-colors duration-150 hover:border-[#22D3EE] hover:bg-[#252830] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                >
                  <CheckCircle2
                    className="h-4 w-4 text-[#22D3EE]"
                    strokeWidth={1.75}
                  />
                  {savingReview ? "Saving..." : "Save review"}
                </button>

                {reviewSavedToast && (
                  <p className="text-center text-xs text-[#22D3EE]">
                    Review status saved.
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => onExportPdf(site)}
                  className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#22D3EE] px-3 py-2 text-xs font-semibold text-[#121316] transition-colors duration-150 hover:bg-[#06B6D4] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                >
                  <FileDown className="h-4 w-4" strokeWidth={1.75} />
                  Export evidence PDF
                </button>
              </div>
            )}

            {nonCopilotTab === "audit" && (
              <div className="space-y-2">
                {loadingDetails ? (
                  <div className="space-y-2">
                    <div className="h-14 rounded-[8px] bg-[#181A1F]" />
                    <div className="h-14 rounded-[8px] bg-[#181A1F]" />
                  </div>
                ) : auditLogs.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#A1A6B3]">
                    No audit events logged yet.
                  </p>
                ) : (
                  <div className="space-y-2 border-l border-[#2C2F38] pl-3">
                    {auditLogs.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-[8px] border border-[#2C2F38] bg-[#181A1F] p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#22D3EE]">
                            {entry.action}
                          </span>
                          <span className="font-mono text-xs text-[#7C8291]">
                            {entry.id}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#A1A6B3]">
                          {entry.details}
                        </p>
                        <p className="mt-1 font-mono text-xs text-[#7C8291]">
                          {new Date(entry.timestamp).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Collapsible Copilot Tab — Closed by Default */}
        <section className="gt-hud-subcard overflow-hidden">
          <button
            type="button"
            onClick={() => setCopilotOpen((v) => !v)}
            aria-expanded={copilotOpen}
            className="flex w-full items-center justify-between bg-[#181A1F] px-3 py-2.5 text-left transition-colors duration-150 hover:bg-[#252830] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3F4F6]">
              <Bot className="h-4 w-4 text-[#22D3EE]" strokeWidth={1.75} />
              Analyst copilot
            </span>
            {copilotOpen ? (
              <ChevronUp className="h-4 w-4 text-[#A1A6B3]" strokeWidth={1.75} />
            ) : (
              <ChevronDown
                className="h-4 w-4 text-[#A1A6B3]"
                strokeWidth={1.75}
              />
            )}
          </button>

          {copilotOpen && (
            <div className="space-y-3 border-t border-[#2C2F38] p-3">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleChatSubmit(chip)}
                    disabled={chatLoading}
                    className="rounded-[8px] border border-[#2C2F38] bg-[#181A1F] px-2.5 py-1 text-xs text-[#A1A6B3] transition-colors duration-150 hover:border-[#22D3EE] hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-[8px] border p-2.5 text-xs leading-relaxed ${
                      msg.isError
                        ? "border-[#EF4444]/50 bg-[#181A1F] text-[#EF4444]"
                        : msg.role === "user"
                          ? "ml-4 border-[#22D3EE]/50 bg-[#181A1F] text-[#F3F4F6]"
                          : "mr-2 border-[#2C2F38] bg-[#181A1F] text-[#F3F4F6]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-xs text-[#A1A6B3]">
                      <span
                        className={`font-medium ${
                          msg.isError ? "text-[#EF4444]" : "text-[#22D3EE]"
                        }`}
                      >
                        {msg.isError
                          ? "Copilot error"
                          : msg.role === "user"
                            ? "Investigator"
                            : "Analyst copilot"}
                      </span>
                      <span>{msg.timestamp}</span>
                    </div>
                    <p className="whitespace-pre-line">{msg.content}</p>
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {msg.citations.map((c, i) => (
                          <span
                            key={i}
                            className="rounded-[8px] border border-[#2C2F38] bg-[#121316] px-2 py-0.5 text-xs text-[#A1A6B3]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {chatLoading && (
                  <div className="rounded-[8px] border border-[#2C2F38] bg-[#181A1F] p-2.5 text-xs text-[#A1A6B3]">
                    Waiting for copilot response...
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleChatSubmit(chatInput);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask copilot about this site..."
                  className="flex-1 rounded-[8px] border border-[#2C2F38] bg-[#121316] px-3 py-2 text-xs text-[#F3F4F6] placeholder-[#7C8291] focus:border-[#22D3EE] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  aria-label="Send message"
                  className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#22D3EE] text-[#121316] transition-colors duration-150 hover:bg-[#06B6D4] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                >
                  <Send className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </form>

              <p className="text-center text-xs text-[#A1A6B3]">
                Satellite indicators require human review.
              </p>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}
