"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Sidebar } from "@/components/Sidebar";
import { KpiStrip, TopCommandBar } from "@/components/KpiStrip";
import {
  MatchingCandidatesCard,
  PriorityDonutWidget,
  PriorityScoreLegend,
} from "@/components/HudOverlays";
import { RegionalRiskComparison } from "@/components/SiteCharts";
import { InvestigationDrawer } from "@/components/InvestigationDrawer";
import { TimelineSensorDrawer } from "@/components/TimelineSensorDrawer";
import { UploadModal } from "@/components/UploadModal";
import {
  PriorityQueueView,
  SystemStatusView,
} from "@/components/CenterViews";
import {
  analyzeCustomPair,
  analyzePermit,
  chatWithCopilot,
  ConnectionMode,
  exportSiteReportPdf,
  getAuditLogs,
  getCrossSensorMatch,
  getSites,
  getSiteTimeline,
  getStats,
  updateSiteReview,
} from "@/lib/api";
import { computeStatsFromSites, MOCK_SITES } from "@/lib/mockData";
import {
  AuditLogEntry,
  CrossSensorMatchResponse,
  CustomPairAnalysisResponse,
  DashboardStats,
  DrawerTab,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
  GeoJsonPolygon,
  NavTab,
  PriorityLevel,
  ReviewStatus,
  SiteFeature,
  SiteFeatureCollection,
  SiteProperties,
  TimelineObservation,
} from "@/types/groundTruth";

const SatelliteMap = dynamic(() => import("@/components/SatelliteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] w-full items-center justify-center rounded-[8px] border border-[#2C2F38] bg-[#14161A] text-xs text-[#A1A6B3]">
      Loading geospatial canvas...
    </div>
  ),
});

export default function GroundTruthDashboardPage() {
  const [sitesCollection, setSitesCollection] =
    useState<SiteFeatureCollection>(MOCK_SITES);
  const [stats, setStats] = useState<DashboardStats>(() =>
    computeStatsFromSites(MOCK_SITES.features)
  );
  const [connectionMode, setConnectionMode] =
    useState<ConnectionMode>("fallback");
  const [initialLoading, setInitialLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavTab>("map");
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("intel");
  const [priorityFilter, setPriorityFilter] = useState<"all" | PriorityLevel>(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | ReviewStatus>("all");

  const [selectedSiteId, setSelectedSiteId] = useState<string | null>("GT-014");
  const [timelineObs, setTimelineObs] = useState<TimelineObservation[]>([]);
  const [activeLayerIdx, setActiveLayerIdx] = useState(2);
  const [matchData, setMatchData] = useState<CrossSensorMatchResponse | null>(
    null
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setInitialLoading(true);
    setDashboardError(null);
    try {
      const [sitesRes, statsRes] = await Promise.all([getSites(), getStats()]);
      setSitesCollection(sitesRes.data);
      setStats(statsRes.data);
      setConnectionMode(
        sitesRes.mode === "connected" || statsRes.mode === "connected"
          ? "connected"
          : "fallback"
      );
      if (sitesRes.data.features.length > 0) {
        setSelectedSiteId((prev) => {
          const exists = sitesRes.data.features.some(
            (f) => f.properties.id === prev
          );
          return exists ? prev : sitesRes.data.features[0].properties.id;
        });
      }
    } catch (err) {
      setDashboardError(
        err instanceof Error
          ? err.message
          : "Failed to load site telemetry."
      );
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredSites = useMemo(() => {
    return sitesCollection.features.filter((f) => {
      if (priorityFilter !== "all" && f.properties.priority !== priorityFilter) {
        return false;
      }
      if (statusFilter !== "all" && f.properties.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [sitesCollection.features, priorityFilter, statusFilter]);

  useEffect(() => {
    if (
      filteredSites.length > 0 &&
      !filteredSites.some((f) => f.properties.id === selectedSiteId)
    ) {
      setSelectedSiteId(filteredSites[0].properties.id);
    }
  }, [filteredSites, selectedSiteId]);

  const selectedFeature = useMemo(
    () =>
      sitesCollection.features.find(
        (f) => f.properties.id === selectedSiteId
      ) ?? null,
    [sitesCollection.features, selectedSiteId]
  );

  const loadSiteDetails = useCallback(async (site: SiteProperties) => {
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const [timelineRes, matchRes, logsRes] = await Promise.all([
        getSiteTimeline(site.id, site),
        getCrossSensorMatch(site.id, site),
        getAuditLogs(site.id),
      ]);
      setTimelineObs(timelineRes.data.observations);
      setActiveLayerIdx(Math.max(0, timelineRes.data.observations.length - 1));
      setMatchData(matchRes.data);
      setAuditLogs(logsRes.data.logs);
    } catch (err) {
      setDetailsError(
        err instanceof Error
          ? err.message
          : "Unable to load selected site details."
      );
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedFeature) return;
    loadSiteDetails(selectedFeature.properties);
  }, [selectedFeature, loadSiteDetails]);

  const avgTruthScore = useMemo(() => {
    if (filteredSites.length === 0) return 0;
    const total = filteredSites.reduce(
      (sum, f) => sum + f.properties.truth_score,
      0
    );
    return Math.round(total / filteredSites.length);
  }, [filteredSites]);

  const highPriorityCount = useMemo(
    () =>
      sitesCollection.features.filter((f) => f.properties.priority === "high")
        .length,
    [sitesCollection.features]
  );

  const handleNavSelect = (tab: NavTab) => {
    if (tab === "analyzer") {
      setUploadModalOpen(true);
      return;
    }
    setActiveNav(tab);
  };

  const handleRecalculatePermit = async (
    siteId: string,
    permitGeojson: GeoJsonFeatureCollection | GeoJsonFeature | GeoJsonPolygon
  ) => {
    const current = sitesCollection.features.find(
      (f) => f.properties.id === siteId
    )?.properties;
    const res = await analyzePermit(siteId, permitGeojson, current);

    setSitesCollection((prev) => {
      const updatedFeatures = prev.features.map((f) =>
        f.properties.id === siteId
          ? {
              ...f,
              properties: {
                ...f.properties,
                permit_geojson: permitGeojson,
                truth_score: res.data.truth_score,
                out_of_permit_ha: res.data.out_of_permit_ha,
                priority: res.data.priority,
              },
            }
          : f
      );
      setStats(computeStatsFromSites(updatedFeatures));
      return { ...prev, features: updatedFeatures };
    });

    if (res.mode === "connected") {
      const logsRes = await getAuditLogs(siteId);
      setAuditLogs(logsRes.data.logs);
    } else {
      setAuditLogs((prev) => [
        {
          id: `LOG-${Math.floor(1000 + Math.random() * 9000)}`,
          site_id: siteId,
          action: "PERMIT_OVERLAP_RECALCULATED",
          details: `Area outside sample permit boundary updated to ${res.data.out_of_permit_ha.toFixed(1)} ha; TruthScore ${res.data.truth_score}.`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
  };

  const handleSendChat = async (siteId: string, message: string) => {
    const res = await chatWithCopilot(siteId, message);
    return res.data;
  };

  const handleSaveReview = async (
    siteId: string,
    status: ReviewStatus,
    notes: string
  ) => {
    const res = await updateSiteReview(siteId, status, notes);
    setSitesCollection((prev) => {
      const updatedFeatures = prev.features.map((f) =>
        f.properties.id === siteId
          ? {
              ...f,
              properties: { ...f.properties, status, notes },
            }
          : f
      );
      setStats(computeStatsFromSites(updatedFeatures));
      return { ...prev, features: updatedFeatures };
    });

    if (res.mode === "connected") {
      const logsRes = await getAuditLogs(siteId);
      setAuditLogs(logsRes.data.logs);
    } else {
      setAuditLogs((prev) => [
        {
          id: `LOG-${Math.floor(1000 + Math.random() * 9000)}`,
          site_id: siteId,
          action: `REVIEW_STATUS_${status.toUpperCase()}`,
          details: notes
            ? `Saved review status (${status}): "${notes.slice(0, 120)}"`
            : `Updated investigation status to ${status}.`,
          timestamp: res.data.updated_at,
        },
        ...prev,
      ]);
    }
  };

  const handleAnalyzeCustomPair = async (formData: FormData) => {
    const res = await analyzeCustomPair(formData);
    return res.data;
  };

  const handleAddAnalyzedSite = (
    result: CustomPairAnalysisResponse,
    meta: { name: string; region: string }
  ) => {
    const offset = (sitesCollection.features.length % 5) * 0.18;
    const baseLng = 85.95 + offset;
    const baseLat = 22.65 + offset * 0.6;

    const newFeature: SiteFeature = {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [baseLng - 0.025, baseLat - 0.02],
            [baseLng + 0.032, baseLat - 0.018],
            [baseLng + 0.038, baseLat + 0.024],
            [baseLng - 0.018, baseLat + 0.028],
            [baseLng - 0.025, baseLat - 0.02],
          ],
        ],
      },
      properties: {
        id: result.site_id,
        name: meta.name,
        region: meta.region,
        truth_score: result.truth_score,
        priority: result.priority,
        status: "pending_review",
        area_changed_ha: result.area_changed_ha,
        out_of_permit_ha: Number((result.area_changed_ha * 0.42).toFixed(1)),
        ndvi_drop: result.ndvi_drop,
        detected_date: new Date().toISOString().slice(0, 10),
        permit_geojson: {
          type: "Polygon",
          coordinates: [
            [
              [baseLng - 0.032, baseLat - 0.024],
              [baseLng + 0.014, baseLat - 0.022],
              [baseLng + 0.016, baseLat + 0.02],
              [baseLng - 0.03, baseLat + 0.022],
              [baseLng - 0.032, baseLat - 0.024],
            ],
          ],
        },
        notes: "Generated via image pair analyzer.",
        mask_url: result.mask_url,
      },
    };

    setSitesCollection((prev) => {
      const exists = prev.features.some(
        (f) => f.properties.id === result.site_id
      );
      const updatedFeatures = exists
        ? prev.features.map((f) =>
            f.properties.id === result.site_id ? newFeature : f
          )
        : [newFeature, ...prev.features];
      setStats(computeStatsFromSites(updatedFeatures));
      return { ...prev, features: updatedFeatures };
    });

    setSelectedSiteId(result.site_id);
    setActiveNav("map");
    setDrawerTab("intel");
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#121316] text-[#F3F4F6] lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Left Navigation Rail */}
      <Sidebar
        activeNav={activeNav}
        onSelectNav={handleNavSelect}
        priorityFilter={priorityFilter}
        onChangePriorityFilter={setPriorityFilter}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        avgTruthScore={avgTruthScore}
        activeSiteCount={filteredSites.length}
        highPriorityCount={highPriorityCount}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col lg:overflow-hidden">
        <TopCommandBar
          connectionMode={connectionMode}
          onOpenUploadModal={() => setUploadModalOpen(true)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        />

        {activeNav === "map" ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-[340px_minmax(0,1fr)_420px] xl:grid-cols-[360px_minmax(0,1fr)_460px] lg:overflow-hidden">
            {/* Left Sidebar Stats & Priority Controls */}
            <div className="flex min-h-0 flex-col gap-3 lg:overflow-y-auto">
              <KpiStrip
                stats={stats}
                loading={initialLoading}
                error={dashboardError}
              />
              <PriorityDonutWidget
                sites={filteredSites}
                avgTruthScore={avgTruthScore}
                loading={initialLoading}
              />
              <PriorityScoreLegend />
              <MatchingCandidatesCard
                selectedSiteId={selectedSiteId}
                matchData={matchData}
                loading={detailsLoading}
                error={detailsError}
                onSelectSite={(id) => {
                  if (
                    sitesCollection.features.some(
                      (f) => f.properties.id === id
                    )
                  ) {
                    setSelectedSiteId(id);
                  }
                }}
              />
              <RegionalRiskComparison
                sites={filteredSites}
                selectedSiteId={selectedSiteId}
                onSelectSite={(id) => setSelectedSiteId(id)}
                loading={initialLoading}
              />
            </div>

            {/* Center Interactive Map & Dated Acquisition Timeline */}
            <main className="flex min-h-[460px] min-w-0 flex-col gap-3 lg:min-h-0">
              <div className="min-h-[380px] flex-1">
                <SatelliteMap
                  sites={filteredSites}
                  selectedSiteId={selectedSiteId}
                  onSelectSite={(id) => {
                    setSelectedSiteId(id);
                  }}
                  observations={timelineObs}
                  activeLayerIdx={activeLayerIdx}
                  onChangeLayerIdx={setActiveLayerIdx}
                  loading={initialLoading}
                />
              </div>
              <TimelineSensorDrawer
                observations={timelineObs}
                activeIndex={activeLayerIdx}
                onChangeIndex={setActiveLayerIdx}
                loading={detailsLoading}
                error={detailsError}
              />
            </main>

            {/* Right Selected-Site Panel */}
            <div className="min-h-[480px] min-w-0 lg:min-h-0">
              <InvestigationDrawer
                site={selectedFeature?.properties ?? null}
                activeTab={drawerTab}
                onChangeTab={setDrawerTab}
                matchData={matchData}
                auditLogs={auditLogs}
                loadingDetails={detailsLoading}
                detailsError={detailsError}
                onRecalculatePermit={handleRecalculatePermit}
                onSendChat={handleSendChat}
                onSaveReview={handleSaveReview}
                onExportPdf={(site) =>
                  exportSiteReportPdf(site, connectionMode, auditLogs)
                }
              />
            </div>
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_460px] lg:overflow-hidden">
            <div className="min-h-[380px] min-w-0">
              {activeNav === "queue" && (
                <PriorityQueueView
                  sites={filteredSites}
                  selectedSiteId={selectedSiteId}
                  onSelectAndFocusMap={(id) => {
                    setSelectedSiteId(id);
                    setActiveNav("map");
                  }}
                  onExportPdf={(site) =>
                    exportSiteReportPdf(site, connectionMode, auditLogs)
                  }
                />
              )}

              {activeNav === "status" && (
                <SystemStatusView
                  connectionMode={connectionMode}
                  onRetryConnection={loadDashboard}
                  siteCount={sitesCollection.features.length}
                />
              )}
            </div>

            <div className="min-h-[480px] min-w-0 lg:min-h-0">
              <InvestigationDrawer
                site={selectedFeature?.properties ?? null}
                activeTab={drawerTab}
                onChangeTab={setDrawerTab}
                matchData={matchData}
                auditLogs={auditLogs}
                loadingDetails={detailsLoading}
                detailsError={detailsError}
                onRecalculatePermit={handleRecalculatePermit}
                onSendChat={handleSendChat}
                onSaveReview={handleSaveReview}
                onExportPdf={(site) =>
                  exportSiteReportPdf(site, connectionMode, auditLogs)
                }
              />
            </div>
          </div>
        )}
      </div>

      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onAnalyzePair={handleAnalyzeCustomPair}
        onAddAnalyzedSite={handleAddAnalyzedSite}
      />
    </div>
  );
}
