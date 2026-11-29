export type PriorityLevel = "high" | "medium" | "low";
export type ReviewStatus = "pending_review" | "under_review" | "reviewed";
export type NavTab = "map" | "queue" | "analyzer" | "status";
export type DrawerTab = "intel" | "copilot" | "case" | "audit";

export interface GeoJsonPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface GeoJsonFeature<P = Record<string, unknown>> {
  type: "Feature";
  geometry: GeoJsonPolygon;
  properties: P;
}

export interface GeoJsonFeatureCollection<P = Record<string, unknown>> {
  type: "FeatureCollection";
  features: GeoJsonFeature<P>[];
}

export interface SiteProperties {
  id: string;
  name: string;
  region: string;
  truth_score: number;
  priority: PriorityLevel;
  status: ReviewStatus;
  area_changed_ha: number;
  out_of_permit_ha: number;
  ndvi_drop: number;
  detected_date: string;
  permit_geojson: GeoJsonFeatureCollection | GeoJsonFeature | GeoJsonPolygon;
  notes: string;
  mask_url: string;
}

export type SiteFeature = GeoJsonFeature<SiteProperties>;
export type SiteFeatureCollection = GeoJsonFeatureCollection<SiteProperties>;

export interface DashboardStats {
  total_sites: number;
  high_priority: number;
  total_area_ha: number;
  awaiting_review: number;
}

export interface MatchCandidate {
  site_id: string;
  similarity_score: number;
  optical_url: string;
}

export interface SensorImageMeta {
  url: string;
  date: string;
  sensor: string;
}

export interface CrossSensorMatchResponse {
  site_id: string;
  match_method: string;
  confidence: number;
  top_matches: MatchCandidate[];
  sar_image: SensorImageMeta;
  optical_image: SensorImageMeta;
}

export interface TimelineObservation {
  date: string;
  sensor: string;
  image_url: string;
  area_ha: number;
  ndvi_drop: number;
}

export interface TimelineResponse {
  site_id: string;
  observations: TimelineObservation[];
}

export interface AnalyzePermitResponse {
  truth_score: number;
  out_of_permit_ha: number;
  priority: PriorityLevel;
}

export interface ChatResponse {
  reply: string;
  citations: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: string[];
  timestamp: string;
  isError?: boolean;
}

export interface ReviewUpdateResponse {
  success: boolean;
  updated_at: string;
}

export interface AuditLogEntry {
  id: string;
  site_id: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface AuditLogsResponse {
  site_id: string;
  logs: AuditLogEntry[];
}

export interface CustomPairAnalysisResponse {
  site_id: string;
  area_changed_ha: number;
  ndvi_drop: number;
  truth_score: number;
  priority: PriorityLevel;
  mask_url: string;
}
