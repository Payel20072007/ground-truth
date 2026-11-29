/**
 * Generates crisp, self-contained SVG data-URI satellite imagery for offline / demo mode
 * so Sentinel-1 SAR radar, Sentinel-2 Optical, and OpenCV Change Masks render reliably
 * without external network dependencies.
 */

type ImageryMode = "optical_baseline" | "optical_current" | "sar" | "mask";

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createSyntheticSatelliteImage(
  siteId: string,
  mode: ImageryMode,
  label: string,
  seedOffset = 0
): string {
  const palette = {
    optical_baseline: {
      bg: "#0e221b",
      terrain1: "#163d2d",
      terrain2: "#1f513b",
      scar: "#3f4b3b",
      accent: "#34D399",
      grid: "#34D399",
      badge: "S2-L2A OPTICAL",
    },
    optical_current: {
      bg: "#121c22",
      terrain1: "#1b342b",
      terrain2: "#4d352d",
      scar: "#9a4d3f",
      accent: "#FB7185",
      grid: "#38BDF8",
      badge: "S2-L2A OPTICAL",
    },
    sar: {
      bg: "#090c18",
      terrain1: "#19203a",
      terrain2: "#2a355d",
      scar: "#cbd5e1",
      accent: "#38BDF8",
      grid: "#818CF8",
      badge: "S1-IW GRD SAR",
    },
    mask: {
      bg: "#090b16",
      terrain1: "#131731",
      terrain2: "#1d234a",
      scar: "#FB7185",
      accent: "#38BDF8",
      grid: "#818CF8",
      badge: "OPENCV DIFF MASK",
    },
  }[mode];

  const shiftX = (seedOffset * 17) % 40;
  const shiftY = (seedOffset * 11) % 30;

  const isSar = mode === "sar";
  const isMask = mode === "mask";

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" width="480" height="280">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg}" />
      <stop offset="100%" stop-color="#070914" />
    </linearGradient>
    <radialGradient id="scarGlow" cx="52%" cy="50%" r="44%">
      <stop offset="0%" stop-color="${palette.scar}" stop-opacity="${isMask ? "0.95" : "0.85"}" />
      <stop offset="65%" stop-color="${palette.accent}" stop-opacity="0.35" />
      <stop offset="100%" stop-color="${palette.bg}" stop-opacity="0" />
    </radialGradient>
    <pattern id="sarSpeckle" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="3" r="0.8" fill="#94a3b8" fill-opacity="0.22" />
      <circle cx="8" cy="9" r="0.9" fill="#e2e8f0" fill-opacity="0.18" />
      <circle cx="10" cy="2" r="0.6" fill="#38BDF8" fill-opacity="0.2" />
    </pattern>
    <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${palette.grid}" stroke-opacity="0.14" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="480" height="280" fill="url(#bgGrad)" />

  <!-- Topographic / Terrain Strata -->
  <path d="M0 190 Q 95 ${145 + shiftY}, 210 175 T 480 155 L 480 280 L 0 280 Z" fill="${palette.terrain1}" fill-opacity="0.65" />
  <path d="M0 110 Q 140 ${70 + shiftY}, 290 120 T 480 95 L 480 205 L 0 215 Z" fill="${palette.terrain2}" fill-opacity="0.38" />
  <path d="M${45 + shiftX} 45 L 185 35 L 260 95 L 145 140 L 35 110 Z" fill="${palette.terrain1}" fill-opacity="0.45" />

  ${isSar ? `<rect width="480" height="280" fill="url(#sarSpeckle)" />` : ""}

  <!-- River / Haul Road Vector -->
  <path d="M 18 255 C 120 215, 195 160, 275 130 C 345 104, 415 72, 472 34" fill="none" stroke="${isSar ? "#38BDF8" : "#64748b"}" stroke-width="${isSar ? "2.4" : "3"}" stroke-opacity="0.55" ${isMask ? 'stroke-dasharray="5 4"' : ""} />

  <!-- Detected Excavation / Backscatter Anomaly -->
  <ellipse cx="${238 + shiftX * 0.4}" cy="${142 + shiftY * 0.3}" rx="115" ry="72" fill="url(#scarGlow)" />

  ${
    mode !== "optical_baseline"
      ? `
  <polygon points="${175 + shiftX * 0.3},112 ${262 + shiftX * 0.4},88 ${312 + shiftX * 0.2},138 ${278 + shiftX * 0.2},192 ${186 + shiftX * 0.3},182"
    fill="${isMask ? "#FB7185" : palette.scar}"
    fill-opacity="${isMask ? "0.52" : isSar ? "0.42" : "0.55"}"
    stroke="${palette.accent}"
    stroke-width="2" />
  <polygon points="${205 + shiftX * 0.2},126 ${254 + shiftX * 0.3},112 ${282 + shiftX * 0.2},144 ${252 + shiftX * 0.2},172 ${208 + shiftX * 0.2},164"
    fill="${isMask ? "#F43F5E" : "#e2e8f0"}"
    fill-opacity="${isMask ? "0.7" : isSar ? "0.35" : "0.22"}"
    stroke="${isMask ? "#FDA4AF" : "#38BDF8"}"
    stroke-width="1.2"
    stroke-dasharray="4 3" />`
      : `
  <polygon points="180,118 258,98 302,144 268,186 190,174"
    fill="#1f513b"
    fill-opacity="0.5"
    stroke="#34D399"
    stroke-width="1.5"
    stroke-dasharray="6 4" />`
  }

  <!-- Permit Boundary Reference Overlay -->
  <polygon points="145,86 248,74 264,178 158,196"
    fill="none"
    stroke="#E2E8F0"
    stroke-width="1.6"
    stroke-dasharray="7 5"
    stroke-opacity="0.85" />

  <!-- Encroachment Hotspot Callout (when changed outside permit) -->
  ${
    mode !== "optical_baseline"
      ? `<circle cx="${292 + shiftX * 0.2}" cy="138" r="14" fill="none" stroke="#FB7185" stroke-width="1.5" stroke-opacity="0.9" />
         <circle cx="${292 + shiftX * 0.2}" cy="138" r="4" fill="#FB7185" />`
      : ""
  }

  <!-- Geospatial Reticle Grid -->
  <rect width="480" height="280" fill="url(#gridPattern)" />
  <line x1="240" y1="12" x2="240" y2="268" stroke="${palette.grid}" stroke-opacity="0.18" stroke-dasharray="3 6" />
  <line x1="12" y1="140" x2="468" y2="140" stroke="${palette.grid}" stroke-opacity="0.18" stroke-dasharray="3 6" />

  <!-- HUD Telemetry Badges -->
  <rect x="12" y="12" width="136" height="22" rx="6" fill="#0F1123" fill-opacity="0.86" stroke="#262B52" />
  <circle cx="24" cy="23" r="3.5" fill="${palette.accent}" />
  <text x="34" y="27" fill="#E2E8F0" font-family="monospace" font-size="10" font-weight="700">${palette.badge}</text>

  <rect x="366" y="12" width="102" height="22" rx="6" fill="#0F1123" fill-opacity="0.86" stroke="#262B52" />
  <text x="376" y="27" fill="${palette.accent}" font-family="monospace" font-size="10" font-weight="700">${siteId} // AOI</text>

  <rect x="12" y="246" width="236" height="22" rx="6" fill="#0F1123" fill-opacity="0.86" stroke="#262B52" />
  <text x="20" y="261" fill="#94A3B8" font-family="monospace" font-size="10">${label}</text>
</svg>`.trim();

  return svgToDataUri(svg);
}
