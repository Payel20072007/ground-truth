import {
  AuditLogEntry,
  CrossSensorMatchResponse,
  DashboardStats,
  SiteFeatureCollection,
  SiteProperties,
  TimelineObservation,
} from "@/types/groundTruth";
import { createSyntheticSatelliteImage } from "./satelliteVisuals";

export const MOCK_SITES: SiteFeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [86.385, 23.725],
            [86.448, 23.722],
            [86.462, 23.768],
            [86.415, 23.784],
            [86.378, 23.758],
            [86.385, 23.725],
          ],
        ],
      },
      properties: {
        id: "GT-014",
        name: "Jharia East Expansion Zone",
        region: "Dhanbad, Jharkhand",
        truth_score: 94,
        priority: "high",
        status: "pending_review",
        area_changed_ha: 42.8,
        out_of_permit_ha: 18.6,
        ndvi_drop: -0.46,
        detected_date: "2026-11-18",
        permit_geojson: {
          type: "Polygon",
          coordinates: [
            [
              [86.376, 23.721],
              [86.428, 23.719],
              [86.432, 23.764],
              [86.374, 23.762],
              [86.376, 23.721],
            ],
          ],
        },
        notes:
          "Sentinel-1 VV/VH backscatter spike (+4.8 dB) confirms active overburden stripping 420m east of Lease #JH-884.",
        mask_url: createSyntheticSatelliteImage(
          "GT-014",
          "mask",
          "OpenCV Diff // 42.8 ha anomaly",
          1
        ),
      },
    },
    {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [85.398, 21.942],
            [85.456, 21.938],
            [85.468, 21.984],
            [85.412, 21.992],
            [85.392, 21.964],
            [85.398, 21.942],
          ],
        ],
      },
      properties: {
        id: "GT-019",
        name: "Keonjhar Ridge B-Sector",
        region: "Kendujhar, Odisha",
        truth_score: 89,
        priority: "high",
        status: "under_review",
        area_changed_ha: 31.4,
        out_of_permit_ha: 11.2,
        ndvi_drop: -0.39,
        detected_date: "2026-11-15",
        permit_geojson: {
          type: "Polygon",
          coordinates: [
            [
              [85.388, 21.936],
              [85.442, 21.934],
              [85.446, 21.976],
              [85.386, 21.978],
              [85.388, 21.936],
            ],
          ],
        },
        notes:
          "Haul road extension breaches northern buffer strip; dense Sal canopy loss corroborated by Sentinel-2 NDVI delta.",
        mask_url: createSyntheticSatelliteImage(
          "GT-019",
          "mask",
          "OpenCV Diff // 31.4 ha anomaly",
          2
        ),
      },
    },
    {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [85.758, 22.322],
            [85.804, 22.318],
            [85.816, 22.356],
            [85.774, 22.364],
            [85.752, 22.342],
            [85.758, 22.322],
          ],
        ],
      },
      properties: {
        id: "GT-021",
        name: "Singhbhum Forest Corridor",
        region: "West Singhbhum, Jharkhand",
        truth_score: 67,
        priority: "medium",
        status: "pending_review",
        area_changed_ha: 14.9,
        out_of_permit_ha: 3.8,
        ndvi_drop: -0.24,
        detected_date: "2026-11-12",
        permit_geojson: {
          type: "Polygon",
          coordinates: [
            [
              [85.75, 22.318],
              [85.806, 22.316],
              [85.808, 22.35],
              [85.748, 22.352],
              [85.75, 22.318],
            ],
          ],
        },
        notes:
          "Moderate clearing along southwest ridge; partial cloud cover on early November optical pass mitigated by SAR coherence.",
        mask_url: createSyntheticSatelliteImage(
          "GT-021",
          "mask",
          "OpenCV Diff // 14.9 ha anomaly",
          3
        ),
      },
    },
    {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [87.102, 23.578],
            [87.142, 23.574],
            [87.148, 23.608],
            [87.114, 23.614],
            [87.096, 23.595],
            [87.102, 23.578],
          ],
        ],
      },
      properties: {
        id: "GT-033",
        name: "Raniganj South Tailings Basin",
        region: "Paschim Bardhaman, WB",
        truth_score: 28,
        priority: "low",
        status: "reviewed",
        area_changed_ha: 6.2,
        out_of_permit_ha: 0.0,
        ndvi_drop: -0.09,
        detected_date: "2026-11-09",
        permit_geojson: {
          type: "Polygon",
          coordinates: [
            [
              [87.088, 23.568],
              [87.158, 23.566],
              [87.162, 23.624],
              [87.086, 23.626],
              [87.088, 23.568],
            ],
          ],
        },
        notes:
          "Verified scheduled tailings pond embankment maintenance completely inside approved Lease #WB-412 perimeter.",
        mask_url: createSyntheticSatelliteImage(
          "GT-033",
          "mask",
          "OpenCV Diff // 6.2 ha internal",
          4
        ),
      },
    },
  ],
};

export function computeStatsFromSites(
  features: { properties: SiteProperties }[]
): DashboardStats {
  return {
    total_sites: features.length,
    high_priority: features.filter((f) => f.properties.priority === "high")
      .length,
    total_area_ha: Number(
      features
        .reduce((sum, f) => sum + f.properties.area_changed_ha, 0)
        .toFixed(1)
    ),
    awaiting_review: features.filter(
      (f) => f.properties.status !== "reviewed"
    ).length,
  };
}

export const MOCK_MATCH_DATA: Record<string, CrossSensorMatchResponse> = {
  "GT-014": {
    site_id: "GT-014",
    match_method: "FAISS IndexFlatIP (CLIP-SAR2Opt v2.4)",
    confidence: 0.93,
    sar_image: {
      url: createSyntheticSatelliteImage(
        "GT-014",
        "sar",
        "2026-11-16 // Sentinel-1 IW VV+VH",
        1
      ),
      date: "2026-11-16",
      sensor: "Sentinel-1A SAR (C-Band)",
    },
    optical_image: {
      url: createSyntheticSatelliteImage(
        "GT-014",
        "optical_current",
        "2026-11-18 // Sentinel-2 L2A RGB",
        1
      ),
      date: "2026-11-18",
      sensor: "Sentinel-2B Optical (10m)",
    },
    top_matches: [
      {
        site_id: "GT-014",
        similarity_score: 0.934,
        optical_url: createSyntheticSatelliteImage(
          "GT-014",
          "optical_current",
          "Primary Optical Match (0.934)",
          1
        ),
      },
      {
        site_id: "GT-019",
        similarity_score: 0.812,
        optical_url: createSyntheticSatelliteImage(
          "GT-019",
          "optical_current",
          "Ridge Pit Signature (0.812)",
          2
        ),
      },
      {
        site_id: "GT-021",
        similarity_score: 0.746,
        optical_url: createSyntheticSatelliteImage(
          "GT-021",
          "optical_current",
          "Clearing Scar Analog (0.746)",
          3
        ),
      },
    ],
  },
  "GT-019": {
    site_id: "GT-019",
    match_method: "FAISS IndexFlatIP (CLIP-SAR2Opt v2.4)",
    confidence: 0.89,
    sar_image: {
      url: createSyntheticSatelliteImage(
        "GT-019",
        "sar",
        "2026-11-13 // Sentinel-1 IW VV+VH",
        2
      ),
      date: "2026-11-13",
      sensor: "Sentinel-1A SAR (C-Band)",
    },
    optical_image: {
      url: createSyntheticSatelliteImage(
        "GT-019",
        "optical_current",
        "2026-11-15 // Sentinel-2 L2A RGB",
        2
      ),
      date: "2026-11-15",
      sensor: "Sentinel-2A Optical (10m)",
    },
    top_matches: [
      {
        site_id: "GT-019",
        similarity_score: 0.891,
        optical_url: createSyntheticSatelliteImage(
          "GT-019",
          "optical_current",
          "Primary Optical Match (0.891)",
          2
        ),
      },
      {
        site_id: "GT-014",
        similarity_score: 0.824,
        optical_url: createSyntheticSatelliteImage(
          "GT-014",
          "optical_current",
          "Bench Excavation Match (0.824)",
          1
        ),
      },
      {
        site_id: "GT-021",
        similarity_score: 0.718,
        optical_url: createSyntheticSatelliteImage(
          "GT-021",
          "optical_current",
          "Haul Track Analog (0.718)",
          3
        ),
      },
    ],
  },
  "GT-021": {
    site_id: "GT-021",
    match_method: "FAISS IndexFlatIP (CLIP-SAR2Opt v2.4)",
    confidence: 0.84,
    sar_image: {
      url: createSyntheticSatelliteImage(
        "GT-021",
        "sar",
        "2026-11-10 // Sentinel-1 IW VV+VH",
        3
      ),
      date: "2026-11-10",
      sensor: "Sentinel-1B SAR (C-Band)",
    },
    optical_image: {
      url: createSyntheticSatelliteImage(
        "GT-021",
        "optical_current",
        "2026-11-12 // Sentinel-2 L2A RGB",
        3
      ),
      date: "2026-11-12",
      sensor: "Sentinel-2B Optical (10m)",
    },
    top_matches: [
      {
        site_id: "GT-021",
        similarity_score: 0.842,
        optical_url: createSyntheticSatelliteImage(
          "GT-021",
          "optical_current",
          "Primary Optical Match (0.842)",
          3
        ),
      },
      {
        site_id: "GT-019",
        similarity_score: 0.761,
        optical_url: createSyntheticSatelliteImage(
          "GT-019",
          "optical_current",
          "Canopy Break Analog (0.761)",
          2
        ),
      },
      {
        site_id: "GT-033",
        similarity_score: 0.654,
        optical_url: createSyntheticSatelliteImage(
          "GT-033",
          "optical_current",
          "Graded Soil Analog (0.654)",
          4
        ),
      },
    ],
  },
  "GT-033": {
    site_id: "GT-033",
    match_method: "FAISS IndexFlatIP (CLIP-SAR2Opt v2.4)",
    confidence: 0.91,
    sar_image: {
      url: createSyntheticSatelliteImage(
        "GT-033",
        "sar",
        "2026-11-07 // Sentinel-1 IW VV+VH",
        4
      ),
      date: "2026-11-07",
      sensor: "Sentinel-1A SAR (C-Band)",
    },
    optical_image: {
      url: createSyntheticSatelliteImage(
        "GT-033",
        "optical_current",
        "2026-11-09 // Sentinel-2 L2A RGB",
        4
      ),
      date: "2026-11-09",
      sensor: "Sentinel-2A Optical (10m)",
    },
    top_matches: [
      {
        site_id: "GT-033",
        similarity_score: 0.912,
        optical_url: createSyntheticSatelliteImage(
          "GT-033",
          "optical_current",
          "Primary Optical Match (0.912)",
          4
        ),
      },
      {
        site_id: "GT-021",
        similarity_score: 0.688,
        optical_url: createSyntheticSatelliteImage(
          "GT-021",
          "optical_current",
          "Basin Berm Analog (0.688)",
          3
        ),
      },
      {
        site_id: "GT-014",
        similarity_score: 0.605,
        optical_url: createSyntheticSatelliteImage(
          "GT-014",
          "optical_current",
          "Overburden Analog (0.605)",
          1
        ),
      },
    ],
  },
};

export function buildMockTimeline(
  site: SiteProperties
): TimelineObservation[] {
  const seed = parseInt(site.id.replace(/\D/g, ""), 10) || 1;
  return [
    {
      date: "2026-09-28",
      sensor: "Baseline Optical (Sentinel-2 L2A)",
      image_url: createSyntheticSatelliteImage(
        site.id,
        "optical_baseline",
        "2026-09-28 // Baseline Canopy",
        seed
      ),
      area_ha: 0.0,
      ndvi_drop: 0.0,
    },
    {
      date: "2026-10-29",
      sensor: "Sentinel-1 SAR Alert (VV/VH Coherence)",
      image_url: createSyntheticSatelliteImage(
        site.id,
        "sar",
        "2026-10-29 // SAR Backscatter Spike",
        seed
      ),
      area_ha: Number((site.area_changed_ha * 0.58).toFixed(1)),
      ndvi_drop: Number((site.ndvi_drop * 0.52).toFixed(2)),
    },
    {
      date: site.detected_date,
      sensor: "OpenCV Change Mask + Optical Fusion",
      image_url:
        site.mask_url ||
        createSyntheticSatelliteImage(
          site.id,
          "mask",
          `${site.detected_date} // OpenCV Mask`,
          seed
        ),
      area_ha: site.area_changed_ha,
      ndvi_drop: site.ndvi_drop,
    },
  ];
}

export const MOCK_AUDIT_LOGS: Record<string, AuditLogEntry[]> = {
  "GT-014": [
    {
      id: "LOG-1404",
      site_id: "GT-014",
      action: "OPENCV_DIFF_MASK_GENERATED",
      details:
        "Computed 42.8 ha surface disturbance; 18.6 ha intersects outside Lease #JH-884 boundary.",
      timestamp: "2026-11-18T10:42:18Z",
    },
    {
      id: "LOG-1403",
      site_id: "GT-014",
      action: "FAISS_CROSS_SENSOR_MATCH",
      details:
        "Matched Sentinel-1 SAR pass (16 Nov) to Sentinel-2 optical tile at 0.934 cosine confidence.",
      timestamp: "2026-11-18T10:41:05Z",
    },
    {
      id: "LOG-1402",
      site_id: "GT-014",
      action: "SAR_COHERENCE_ANOMALY",
      details:
        "Sentinel-1A IW VV/VH backscatter variance exceeded +4.2 dB threshold during cloud-occluded window.",
      timestamp: "2026-11-16T05:19:44Z",
    },
    {
      id: "LOG-1401",
      site_id: "GT-014",
      action: "BASELINE_INGESTED",
      details:
        "Archived cloud-free Sentinel-2 L2A baseline tile (NDVI mean 0.68) with SHA-256 chain hash.",
      timestamp: "2026-09-28T06:12:00Z",
    },
  ],
  "GT-019": [
    {
      id: "LOG-1903",
      site_id: "GT-019",
      action: "STATUS_SET_UNDER_REVIEW",
      details:
        "Assigned to Odisha Regional Mining Compliance Desk for field verification.",
      timestamp: "2026-11-16T14:10:22Z",
    },
    {
      id: "LOG-1902",
      site_id: "GT-019",
      action: "PERMIT_ENCROACHMENT_FLAGGED",
      details:
        "11.2 ha detected beyond northern lease buffer; TruthScore elevated to 89.",
      timestamp: "2026-11-15T11:04:50Z",
    },
    {
      id: "LOG-1901",
      site_id: "GT-019",
      action: "FAISS_CROSS_SENSOR_MATCH",
      details:
        "Cross-sensor SAR-Optical alignment locked at 0.891 similarity.",
      timestamp: "2026-11-15T11:02:11Z",
    },
  ],
  "GT-021": [
    {
      id: "LOG-2102",
      site_id: "GT-021",
      action: "NDVI_VEGETATION_DROP",
      details:
        "Mean NDVI declined by -0.24 across 14.9 ha corridor; 3.8 ha outside permit polygon.",
      timestamp: "2026-11-12T09:33:14Z",
    },
    {
      id: "LOG-2101",
      site_id: "GT-021",
      action: "SAR_COHERENCE_ANOMALY",
      details:
        "Sentinel-1B detected canopy roughness shift prior to optical clearing confirmation.",
      timestamp: "2026-11-10T04:55:09Z",
    },
  ],
  "GT-033": [
    {
      id: "LOG-3302",
      site_id: "GT-033",
      action: "REVIEW_COMPLETED_COMPLIANT",
      details:
        "Inspector confirmed authorized embankment grading within Lease #WB-412 (0.0 ha out-of-permit).",
      timestamp: "2026-11-10T16:28:40Z",
    },
    {
      id: "LOG-3301",
      site_id: "GT-033",
      action: "OPENCV_DIFF_MASK_GENERATED",
      details:
        "6.2 ha localized disturbance detected; TruthScore 28 (Low Priority).",
      timestamp: "2026-11-09T08:15:31Z",
    },
  ],
};
