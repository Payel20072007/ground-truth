"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ImageOverlay,
  MapContainer,
  Pane,
  Polygon,
  ScaleControl,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import { API_BASE } from "@/lib/api";
import {
  Eye,
  EyeOff,
  Map as MapIcon,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  GeoJsonFeature,
  GeoJsonFeatureCollection,
  GeoJsonPolygon,
  SiteFeature,
  TimelineObservation,
} from "@/types/groundTruth";

interface SatelliteMapProps {
  sites: SiteFeature[];
  selectedSiteId: string | null;
  onSelectSite: (siteId: string) => void;
  observations: TimelineObservation[];
  activeLayerIdx: number;
  onChangeLayerIdx: (idx: number) => void;
  loading?: boolean;
}

type TileProvider = "esri-dark" | "esri-satellite" | "osm";

const DEFAULT_CENTER: [number, number] = [22.8, 86.2];
const DEFAULT_ZOOM = 7;

const LAYER_OPTIONS = [
  { idx: 0, label: "Baseline optical" },
  { idx: 1, label: "Sentinel-1 SAR" },
  { idx: 2, label: "OpenCV mask" },
];

function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function toLatLngRings(coords: number[][][]): [number, number][][] {
  if (!Array.isArray(coords)) return [];
  return coords
    .filter((ring) => Array.isArray(ring))
    .map((ring) =>
      ring
        .filter(
          (pt) =>
            Array.isArray(pt) &&
            pt.length >= 2 &&
            Number.isFinite(pt[0]) &&
            Number.isFinite(pt[1])
        )
        .map(([lng, lat]) => [lat, lng] as [number, number])
    )
    .filter((ring) => ring.length > 0);
}

function scaleLatLngRings(
  rings: [number, number][][],
  scale: number
): [number, number][][] {
  if (scale >= 0.999) return rings;
  const outer = rings[0];
  if (!outer || outer.length === 0) return rings;
  let latSum = 0;
  let lngSum = 0;
  const count = outer.length > 1 ? outer.length - 1 : outer.length;
  for (let i = 0; i < count; i++) {
    latSum += outer[i][0];
    lngSum += outer[i][1];
  }
  const cLat = latSum / count;
  const cLng = lngSum / count;
  return rings.map((ring) =>
    ring.map(([lat, lng]) => [
      cLat + (lat - cLat) * scale,
      cLng + (lng - cLng) * scale,
    ])
  );
}

function getBoundsTuple(
  rings: [number, number][][]
): [[number, number], [number, number]] | null {
  const outer = rings[0];
  if (!outer || outer.length === 0) return null;
  const bounds = L.latLngBounds(outer);
  if (!bounds.isValid()) return null;
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  return [
    [sw.lat, sw.lng],
    [ne.lat, ne.lng],
  ];
}

function resolveRasterUrl(url?: string): string | null {
  if (!url) return null;
  if (url.startsWith("data:image/svg+xml")) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${API_BASE}${url.startsWith("/") ? url : `/${url}`}`;
}

function extractPermitRings(
  permit: GeoJsonFeatureCollection | GeoJsonFeature | GeoJsonPolygon | undefined
): [number, number][][][] {
  if (!permit) return [];
  if (permit.type === "Polygon" && Array.isArray(permit.coordinates)) {
    return [toLatLngRings(permit.coordinates)];
  }
  if (permit.type === "Feature" && permit.geometry?.coordinates) {
    return [toLatLngRings(permit.geometry.coordinates)];
  }
  if (permit.type === "FeatureCollection" && Array.isArray(permit.features)) {
    return permit.features
      .filter((f) => f?.geometry?.coordinates)
      .map((f) => toLatLngRings(f.geometry.coordinates));
  }
  return [];
}

function MapController({
  selectedSite,
  resetSignal,
  zoomDeltaSignal,
  focusSelectedSignal,
  onCursorMove,
}: {
  selectedSite: SiteFeature | null;
  resetSignal: number;
  zoomDeltaSignal: { seq: number; delta: number };
  focusSelectedSignal: number;
  onCursorMove: (coords: { lat: number; lng: number } | null) => void;
}) {
  const map = useMap();

  useMapEvents({
    mousemove(e) {
      onCursorMove({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
    mouseout() {
      onCursorMove(null);
    },
  });

  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  useEffect(() => {
    if (!selectedSite) return;
    const rings = toLatLngRings(selectedSite.geometry.coordinates);
    if (rings.length > 0 && rings[0].length > 0) {
      const bounds = L.latLngBounds(rings[0]);
      if (bounds.isValid()) {
        map.flyToBounds(bounds, {
          padding: [90, 90],
          maxZoom: 12,
          duration: 0.45,
        });
      }
    }
  }, [map, selectedSite, focusSelectedSignal]);

  useEffect(() => {
    if (resetSignal > 0) {
      map.flyTo(DEFAULT_CENTER, DEFAULT_ZOOM, { duration: 0.45 });
    }
  }, [map, resetSignal]);

  useEffect(() => {
    if (zoomDeltaSignal.seq > 0) {
      if (zoomDeltaSignal.delta > 0) {
        map.zoomIn();
      } else {
        map.zoomOut();
      }
    }
  }, [map, zoomDeltaSignal]);

  return null;
}

export default function SatelliteMap({
  sites,
  selectedSiteId,
  onSelectSite,
  observations,
  activeLayerIdx,
  onChangeLayerIdx,
  loading = false,
}: SatelliteMapProps) {
  const [resetSignal, setResetSignal] = useState(0);
  const [focusSelectedSignal, setFocusSelectedSignal] = useState(0);
  const [zoomDeltaSignal, setZoomDeltaSignal] = useState({ seq: 0, delta: 0 });
  const [showPermits, setShowPermits] = useState(true);
  const [provider, setProvider] = useState<TileProvider>("esri-dark");
  const [tileErrorNotice, setTileErrorNotice] = useState<string | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const tileErrorCountRef = useRef(0);
  const tileLoadedRef = useRef(false);

  const selectedSite = useMemo(
    () => sites.find((s) => s.properties.id === selectedSiteId) ?? null,
    [sites, selectedSiteId]
  );

  const activeObservation =
    observations[Math.min(activeLayerIdx, Math.max(0, observations.length - 1))];

  const dataSourceText = useMemo(() => {
    if (!activeObservation) {
      return "Sentinel-2, 18 Nov 2026";
    }
    const shortSensor = activeObservation.sensor.includes("Sentinel-1")
      ? "Sentinel-1 SAR"
      : activeObservation.sensor.includes("OpenCV")
        ? "Sentinel-2 & OpenCV"
        : "Sentinel-2";
    return `${shortSensor}, ${formatShortDate(activeObservation.date)}`;
  }, [activeObservation]);

  const handleCycleProvider = () => {
    setTileErrorNotice(null);
    tileErrorCountRef.current = 0;
    tileLoadedRef.current = false;
    setProvider((prev) =>
      prev === "esri-dark"
        ? "esri-satellite"
        : prev === "esri-satellite"
          ? "osm"
          : "esri-dark"
    );
  };

  const providerLabel =
    provider === "esri-dark"
      ? "Dark map"
      : provider === "esri-satellite"
        ? "Satellite"
        : "OSM map";

  const coordText = cursorCoords
    ? `${Math.abs(cursorCoords.lat).toFixed(4)}°${cursorCoords.lat >= 0 ? "N" : "S"}, ${Math.abs(cursorCoords.lng).toFixed(4)}°${cursorCoords.lng >= 0 ? "E" : "W"}`
    : "22.8000°N, 86.2000°E";

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-[8px] border border-[#2C2F38] bg-[#14161A]">
      {loading && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#14161A]/80 text-xs text-[#A1A6B3]">
          Loading map layers...
        </div>
      )}

      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
        scrollWheelZoom={true}
        className="z-0 h-full w-full"
      >
        {provider === "esri-dark" && (
          <>
            <TileLayer
              key="esri-dark-base"
              attribution="Esri, HERE, Garmin, OpenStreetMap contributors"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
              maxZoom={16}
              className="gt-esri-dark-tiles"
              eventHandlers={{
                tileload: () => {
                  tileLoadedRef.current = true;
                  tileErrorCountRef.current = 0;
                  setTileErrorNotice(null);
                },
                tileerror: () => {
                  tileErrorCountRef.current += 1;
                  if (!tileLoadedRef.current && tileErrorCountRef.current >= 3) {
                    setProvider("osm");
                    setTileErrorNotice(
                      "Primary basemap unavailable; using OpenStreetMap fallback."
                    );
                  }
                },
              }}
            />
            <TileLayer
              key="esri-dark-ref"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
              maxZoom={16}
              opacity={0.35}
              className="gt-esri-ref-tiles"
            />
          </>
        )}

        {provider === "esri-satellite" && (
          <TileLayer
            key="esri-world-imagery"
            attribution="Esri, Maxar, Earthstar Geographics"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={19}
            eventHandlers={{
              tileload: () => {
                tileLoadedRef.current = true;
                tileErrorCountRef.current = 0;
                setTileErrorNotice(null);
              },
              tileerror: () => {
                tileErrorCountRef.current += 1;
                if (!tileLoadedRef.current && tileErrorCountRef.current >= 3) {
                  setProvider("osm");
                  setTileErrorNotice(
                    "Satellite basemap unavailable; using OpenStreetMap fallback."
                  );
                }
              },
            }}
          />
        )}

        {provider === "osm" && (
          <TileLayer
            key="osm-dark"
            attribution="&copy; OpenStreetMap contributors"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
            className="gt-osm-dark-tiles"
            eventHandlers={{
              tileerror: () => {
                setTileErrorNotice(
                  "Map tiles could not be loaded. Check network connectivity."
                );
              },
            }}
          />
        )}

        <ScaleControl position="bottomleft" imperial={false} metric={true} />

        <MapController
          selectedSite={selectedSite}
          resetSignal={resetSignal}
          zoomDeltaSignal={zoomDeltaSignal}
          focusSelectedSignal={focusSelectedSignal}
          onCursorMove={setCursorCoords}
        />

        {/* Raster satellite / mask overlay for selected site when non-SVG image is available */}
        <Pane name="imagery-overlay-pane" style={{ zIndex: 350 }}>
          {selectedSite &&
            (() => {
              const rasterUrl =
                activeLayerIdx === 0
                  ? resolveRasterUrl(activeObservation?.image_url)
                  : activeLayerIdx >= 2
                    ? resolveRasterUrl(
                        activeObservation?.image_url ||
                          selectedSite.properties.mask_url
                      )
                    : null;
              if (!rasterUrl) return null;
              const bounds = getBoundsTuple(
                toLatLngRings(selectedSite.geometry.coordinates)
              );
              if (!bounds) return null;
              return (
                <ImageOverlay
                  key={`${selectedSite.properties.id}-overlay-${activeLayerIdx}`}
                  url={rasterUrl}
                  bounds={bounds}
                  opacity={activeLayerIdx === 0 ? 0.75 : 0.65}
                  pane="imagery-overlay-pane"
                />
              );
            })()}
        </Pane>

        {/* 1. Detected mining polygons (OpenCV mask) rendered first in red */}
        {sites.map((site) => {
          const { id, name, area_changed_ha, out_of_permit_ha } =
            site.properties;
          const isSelected = id === selectedSiteId;
          const basePositions = toLatLngRings(site.geometry.coordinates);

          // Temporal scaling for the selected site across the Acquisition timeline:
          // idx 0 (28 Sept 2026 baseline) -> hidden (0%)
          // idx 1 (29 Oct 2026 early SAR) -> ~55% area (linear scale sqrt(0.55))
          // idx 2+ (15 Nov 2026 OpenCV mask) -> 100% full encroachment
          if (isSelected && activeLayerIdx === 0) {
            return null;
          }

          const linearScale =
            isSelected && activeLayerIdx === 1 ? Math.sqrt(0.55) : 1;
          const positions = scaleLatLngRings(basePositions, linearScale);
          const safeArea = Number.isFinite(area_changed_ha)
            ? area_changed_ha
            : 0;
          const safeOutOfPermit = Number.isFinite(out_of_permit_ha)
            ? out_of_permit_ha
            : 0;
          const displayedArea =
            isSelected && activeObservation && Number.isFinite(activeObservation.area_ha)
              ? activeObservation.area_ha
              : isSelected && activeLayerIdx === 1
                ? Number((safeArea * 0.55).toFixed(1))
                : safeArea;
          const displayedOutOfPermit =
            isSelected && activeLayerIdx === 1
              ? Number((safeOutOfPermit * 0.55).toFixed(1))
              : safeOutOfPermit;

          return (
            <Polygon
              key={`${id}-${isSelected ? activeLayerIdx : "full"}`}
              positions={positions}
              pathOptions={{
                color: "#06b6d4",
                weight: isSelected ? 2.5 : 1.5,
                opacity: 1,
                fillColor: "#ef4444",
                fillOpacity: 0.35,
              }}
              eventHandlers={{
                click: () => onSelectSite(id),
              }}
            >
              <Tooltip sticky className="gt-map-tooltip">
                <div className="space-y-1">
                  <div className="font-medium text-[#F3F4F6]">{name}</div>
                  <div className="text-xs text-[#A1A6B3]">
                    {displayedArea.toFixed(1)} ha changed •{" "}
                    {displayedOutOfPermit.toFixed(1)} ha outside sample permit
                    boundary
                  </div>
                </div>
              </Tooltip>
            </Polygon>
          );
        })}

        {/* 2. Sample permit boundary rendered ON TOP with emerald green fill */}
        <Pane name="permit-boundary-pane" style={{ zIndex: 450 }}>
          {showPermits &&
            sites.map((site) => {
              const isSelected = site.properties.id === selectedSiteId;
              const permitPolygons = extractPermitRings(
                site.properties.permit_geojson
              );
              return permitPolygons.map((rings, idx) => (
                <Polygon
                  key={`${site.properties.id}-permit-${idx}`}
                  positions={rings}
                  pane="permit-boundary-pane"
                  pathOptions={{
                    color: "#10b981",
                    weight: isSelected ? 2.5 : 2,
                    dashArray: "6 4",
                    opacity: 1,
                    fillColor: "#10b981",
                    fillOpacity: 0.35,
                  }}
                  eventHandlers={{
                    click: () => onSelectSite(site.properties.id),
                  }}
                >
                  <Tooltip sticky className="gt-map-tooltip">
                    <span>Authorized Permit Zone ({site.properties.name})</span>
                  </Tooltip>
                </Polygon>
              ));
            })}
        </Pane>
      </MapContainer>

      {/* Top Map Controls: Layer Toggles + Basemap + Navigation */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-[400] flex flex-wrap items-start justify-between gap-2">
        {/* Layer toggles moved into map controls */}
        <div className="gt-hud-panel pointer-events-auto flex flex-wrap items-center gap-1 p-1">
          {LAYER_OPTIONS.map((layer) => {
            const active = activeLayerIdx === layer.idx;
            return (
              <button
                key={layer.idx}
                type="button"
                onClick={() => onChangeLayerIdx(layer.idx)}
                className={`rounded-[8px] px-2 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
                  active
                    ? "bg-[#22D3EE] text-[#121316]"
                    : "text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
                }`}
              >
                {layer.label}
              </button>
            );
          })}

          <div className="mx-1 h-4 w-px bg-[#2C2F38]" />

          <button
            type="button"
            onClick={() => setShowPermits((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
              showPermits
                ? "bg-[#1E2027] text-[#22D3EE]"
                : "text-[#A1A6B3] hover:bg-[#252830] hover:text-[#F3F4F6]"
            }`}
          >
            {showPermits ? (
              <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span>Sample permit boundary</span>
          </button>
        </div>

        {/* Zoom & Basemap Controls */}
        <div className="gt-hud-panel pointer-events-auto flex items-center gap-1 p-1">
          <button
            type="button"
            onClick={handleCycleProvider}
            title="Switch basemap"
            className="inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-xs font-medium text-[#A1A6B3] transition-colors duration-150 hover:bg-[#252830] hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#22D3EE]" strokeWidth={1.75} />
            <span>{providerLabel}</span>
          </button>

          <div className="h-4 w-px bg-[#2C2F38]" />

          <button
            type="button"
            onClick={() => setFocusSelectedSignal((n) => n + 1)}
            title="Zoom to selected site"
            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#A1A6B3] transition-colors duration-150 hover:bg-[#252830] hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            title="Reset map extent"
            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#A1A6B3] transition-colors duration-150 hover:bg-[#252830] hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() =>
              setZoomDeltaSignal((prev) => ({ seq: prev.seq + 1, delta: 1 }))
            }
            title="Zoom in"
            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#A1A6B3] transition-colors duration-150 hover:bg-[#252830] hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() =>
              setZoomDeltaSignal((prev) => ({ seq: prev.seq + 1, delta: -1 }))
            }
            title="Zoom out"
            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#A1A6B3] transition-colors duration-150 hover:bg-[#252830] hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Empty Filter State */}
      {!loading && sites.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
          <div className="gt-hud-panel px-4 py-3 text-xs text-[#A1A6B3]">
            No flagged sites match the active filters.
          </div>
        </div>
      )}

      {/* Tile Fallback / Error Notice */}
      {tileErrorNotice && (
        <div className="gt-hud-panel pointer-events-auto absolute top-14 left-3 z-[400] border-[#F59E0B] px-3 py-1.5 text-xs text-[#F59E0B]">
          {tileErrorNotice}
        </div>
      )}

      {/* Bottom Status Strip: Legend + Cursor Coordinates + Data Source Line */}
      <div className="pointer-events-none absolute right-3 bottom-10 left-3 z-[400] flex flex-wrap items-center justify-between gap-2 sm:bottom-3 sm:left-28">
        <div className="gt-hud-panel pointer-events-auto flex flex-wrap items-center gap-3 px-3 py-1.5 text-xs text-[#A1A6B3]">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[2px] border border-dashed border-[#10b981] bg-[#10b981]/35" />
            Authorized Permit Zone
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[2px] border border-[#06b6d4] bg-[#ef4444]/35" />
            Out-of-Permit Encroachment
          </span>
        </div>

        <div className="gt-hud-panel pointer-events-auto flex flex-wrap items-center gap-3 px-3 py-1.5 text-xs">
          <span className="font-mono text-[#F3F4F6]">{coordText}</span>
          <span className="h-3 w-px bg-[#2C2F38]" />
          <span className="text-[#A1A6B3]">{dataSourceText}</span>
        </div>
      </div>
    </div>
  );
}
