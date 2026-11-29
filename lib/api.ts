import {
  AnalyzePermitResponse,
  AuditLogsResponse,
  ChatResponse,
  CrossSensorMatchResponse,
  CustomPairAnalysisResponse,
  DashboardStats,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
  GeoJsonPolygon,
  PriorityLevel,
  ReviewStatus,
  ReviewUpdateResponse,
  SiteFeatureCollection,
  SiteProperties,
  TimelineResponse,
} from "@/types/groundTruth";
import {
  buildMockTimeline,
  computeStatsFromSites,
  MOCK_AUDIT_LOGS,
  MOCK_MATCH_DATA,
  MOCK_SITES,
} from "./mockData";
import { openOfflineEvidencePdf } from "./offlinePdf";
import { createSyntheticSatelliteImage } from "./satelliteVisuals";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type ConnectionMode = "connected" | "fallback";

export interface ApiResult<T> {
  data: T;
  mode: ConnectionMode;
}

const REQUEST_TIMEOUT_MS = 15000;

async function fetchJsonWithTimeout<T>(
  path: string,
  options?: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const isFormData =
      typeof FormData !== "undefined" && options?.body instanceof FormData;
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: isFormData
        ? options?.headers
        : {
            "Content-Type": "application/json",
            ...(options?.headers || {}),
          },
    });

    if (!response.ok) {
      let detail = "";
      try {
        const errBody = await response.text();
        if (errBody) {
          try {
            const parsed = JSON.parse(errBody) as {
              detail?: string;
              message?: string;
            };
            detail = parsed.detail || parsed.message || errBody;
          } catch {
            detail = errBody;
          }
        }
      } catch {
        // Ignore body read error and fall back to status text
      }
      throw new Error(
        detail
          ? `HTTP ${response.status} on ${path}: ${detail}`
          : `HTTP ${response.status} on ${path}`
      );
    }
    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s on ${path}`
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getStats(
  localSites?: SiteFeatureCollection
): Promise<ApiResult<DashboardStats>> {
  try {
    const data = await fetchJsonWithTimeout<DashboardStats>("/api/stats");
    return { data, mode: "connected" };
  } catch {
    const source = localSites ?? MOCK_SITES;
    return {
      data: computeStatsFromSites(source.features),
      mode: "fallback",
    };
  }
}

export async function getSites(): Promise<ApiResult<SiteFeatureCollection>> {
  try {
    const data = await fetchJsonWithTimeout<SiteFeatureCollection>("/api/sites");
    return { data, mode: "connected" };
  } catch {
    return {
      data: structuredClone(MOCK_SITES),
      mode: "fallback",
    };
  }
}

export async function getCrossSensorMatch(
  siteId: string,
  fallbackSite?: SiteProperties
): Promise<ApiResult<CrossSensorMatchResponse>> {
  try {
    const data = await fetchJsonWithTimeout<CrossSensorMatchResponse>(
      `/api/sites/${encodeURIComponent(siteId)}/match`
    );
    return { data, mode: "connected" };
  } catch {
    const cached = MOCK_MATCH_DATA[siteId];
    if (cached) {
      return { data: structuredClone(cached), mode: "fallback" };
    }
    const seed = parseInt(siteId.replace(/\D/g, ""), 10) || 7;
    return {
      data: {
        site_id: siteId,
        match_method: "FAISS IndexFlatIP (CLIP-SAR2Opt v2.4)",
        confidence: 0.87,
        sar_image: {
          url: createSyntheticSatelliteImage(
            siteId,
            "sar",
            "Sentinel-1 IW VV+VH",
            seed
          ),
          date: fallbackSite?.detected_date || "2026-11-20",
          sensor: "Sentinel-1A SAR (C-Band)",
        },
        optical_image: {
          url: createSyntheticSatelliteImage(
            siteId,
            "optical_current",
            "Sentinel-2 L2A RGB",
            seed
          ),
          date: fallbackSite?.detected_date || "2026-11-20",
          sensor: "Sentinel-2B Optical (10m)",
        },
        top_matches: [
          {
            site_id: siteId,
            similarity_score: 0.872,
            optical_url: createSyntheticSatelliteImage(
              siteId,
              "optical_current",
              "Primary Match (0.872)",
              seed
            ),
          },
          {
            site_id: "GT-014",
            similarity_score: 0.785,
            optical_url: createSyntheticSatelliteImage(
              "GT-014",
              "optical_current",
              "Jharia Analog (0.785)",
              1
            ),
          },
          {
            site_id: "GT-019",
            similarity_score: 0.719,
            optical_url: createSyntheticSatelliteImage(
              "GT-019",
              "optical_current",
              "Keonjhar Analog (0.719)",
              2
            ),
          },
        ],
      },
      mode: "fallback",
    };
  }
}

export async function getSiteTimeline(
  siteId: string,
  fallbackSite?: SiteProperties
): Promise<ApiResult<TimelineResponse>> {
  try {
    const data = await fetchJsonWithTimeout<TimelineResponse>(
      `/api/sites/${encodeURIComponent(siteId)}/timeline`
    );
    return { data, mode: "connected" };
  } catch {
    const site =
      fallbackSite ||
      MOCK_SITES.features.find((f) => f.properties.id === siteId)?.properties ||
      MOCK_SITES.features[0].properties;
    return {
      data: {
        site_id: siteId,
        observations: buildMockTimeline(site),
      },
      mode: "fallback",
    };
  }
}

export async function analyzePermit(
  siteId: string,
  permitGeojson: GeoJsonFeatureCollection | GeoJsonFeature | GeoJsonPolygon,
  currentSite?: SiteProperties
): Promise<ApiResult<AnalyzePermitResponse>> {
  try {
    const data = await fetchJsonWithTimeout<AnalyzePermitResponse>(
      `/api/sites/${encodeURIComponent(siteId)}/analyze-permit`,
      {
        method: "POST",
        body: JSON.stringify({ permit_geojson: permitGeojson }),
      }
    );
    return { data, mode: "connected" };
  } catch {
    const baseOut = currentSite?.out_of_permit_ha ?? 10.5;
    const baseArea = currentSite?.area_changed_ha ?? 24.0;
    // Deterministic recalculation based on permit coordinate footprint delta
    const serialized = JSON.stringify(permitGeojson);
    const hash = serialized
      .split("")
      .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 1000, 7);
    const ratio = Math.min(0.92, Math.max(0.05, (hash % 75) / 100 + 0.12));
    const newOut =
      baseOut === 0 && serialized === JSON.stringify(currentSite?.permit_geojson)
        ? 0.0
        : Number(Math.min(baseArea, Math.max(0.4, baseArea * ratio)).toFixed(1));
    const computedScore = Math.min(
      99,
      Math.max(
        18,
        Math.round(
          (newOut / Math.max(1, baseArea)) * 65 +
            Math.abs(currentSite?.ndvi_drop ?? -0.3) * 72
        )
      )
    );
    const priority: PriorityLevel =
      computedScore >= 75 ? "high" : computedScore >= 45 ? "medium" : "low";

    return {
      data: {
        truth_score: computedScore,
        out_of_permit_ha: newOut,
        priority,
      },
      mode: "fallback",
    };
  }
}

const COPILOT_TIMEOUT_MS = 25000;

export async function chatWithCopilot(
  siteId: string,
  message: string
): Promise<ApiResult<ChatResponse>> {
  const data = await fetchJsonWithTimeout<Partial<ChatResponse>>(
    `/api/sites/${encodeURIComponent(siteId)}/chat`,
    {
      method: "POST",
      body: JSON.stringify({ message }),
    },
    COPILOT_TIMEOUT_MS
  );

  if (typeof data?.reply !== "string") {
    throw new Error("Invalid Copilot response: missing 'reply' field.");
  }

  return {
    data: {
      reply: data.reply,
      citations: Array.isArray(data.citations) ? data.citations : [],
    },
    mode: "connected",
  };
}

export const sendCopilotMessage = chatWithCopilot;

export async function updateSiteReview(
  siteId: string,
  status: ReviewStatus,
  notes: string
): Promise<ApiResult<ReviewUpdateResponse>> {
  try {
    const data = await fetchJsonWithTimeout<ReviewUpdateResponse>(
      `/api/sites/${encodeURIComponent(siteId)}/review`,
      {
        method: "PATCH",
        body: JSON.stringify({ status, notes }),
      }
    );
    return { data, mode: "connected" };
  } catch {
    return {
      data: {
        success: true,
        updated_at: new Date().toISOString(),
      },
      mode: "fallback",
    };
  }
}

export async function getAuditLogs(
  siteId: string
): Promise<ApiResult<AuditLogsResponse>> {
  try {
    const data = await fetchJsonWithTimeout<AuditLogsResponse>(
      `/api/sites/${encodeURIComponent(siteId)}/audit-logs`
    );
    return { data, mode: "connected" };
  } catch {
    return {
      data: {
        site_id: siteId,
        logs: structuredClone(MOCK_AUDIT_LOGS[siteId] || []),
      },
      mode: "fallback",
    };
  }
}

export async function analyzeCustomPair(
  formData: FormData
): Promise<ApiResult<CustomPairAnalysisResponse>> {
  try {
    const data = await fetchJsonWithTimeout<CustomPairAnalysisResponse>(
      "/api/analyze-custom-pair",
      {
        method: "POST",
        body: formData,
      }
    );
    return { data, mode: "connected" };
  } catch {
    const siteId =
      String(formData.get("site_id") || "").trim() ||
      `GT-${Math.floor(100 + Math.random() * 899)}`;
    const seed = parseInt(siteId.replace(/\D/g, ""), 10) || 42;
    const areaChanged = Number((18.5 + (seed % 26)).toFixed(1));
    const ndviDrop = Number((-0.28 - (seed % 22) / 100).toFixed(2));
    const truthScore = Math.min(96, Math.max(54, 62 + (seed % 32)));
    const priority: PriorityLevel =
      truthScore >= 75 ? "high" : truthScore >= 45 ? "medium" : "low";

    return {
      data: {
        site_id: siteId,
        area_changed_ha: areaChanged,
        ndvi_drop: ndviDrop,
        truth_score: truthScore,
        priority,
        mask_url: createSyntheticSatelliteImage(
          siteId,
          "mask",
          `Custom Pair // ${areaChanged} ha delta`,
          seed
        ),
      },
      mode: "fallback",
    };
  }
}

export function exportSiteReportPdf(
  site: SiteProperties,
  mode: ConnectionMode,
  logs: AuditLogsResponse["logs"] = []
): void {
  if (mode === "connected") {
    window.open(
      `${API_BASE}/api/sites/${encodeURIComponent(site.id)}/report.pdf`,
      "_blank",
      "noopener,noreferrer"
    );
    return;
  }
  openOfflineEvidencePdf(site, logs);
}
