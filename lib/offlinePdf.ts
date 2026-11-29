import { AuditLogEntry, SiteProperties } from "@/types/groundTruth";

/**
 * Generates a valid, self-contained single-page PDF dossier blob when running
 * in Demo Fallback Mode (offline without FastAPI backend).
 */
function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLines(text: string, maxChars = 76): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = (current + " " + word).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function openOfflineEvidencePdf(
  site: SiteProperties,
  logs: AuditLogEntry[]
): void {
  const lines: { text: string; size: number; bold?: boolean; gap?: number }[] = [
    {
      text: "GROUND TRUTH - GEOSPATIAL INVESTIGATION DOSSIER",
      size: 15,
      bold: true,
      gap: 22,
    },
    {
      text: `Site ID: ${site.id}   |   Region: ${site.region}   |   Detected: ${site.detected_date}`,
      size: 10,
      gap: 18,
    },
    {
      text: `Target Site: ${site.name}`,
      size: 12,
      bold: true,
      gap: 18,
    },
    {
      text: `TruthScore: ${site.truth_score}/100   |   Priority: ${site.priority.toUpperCase()}   |   Status: ${site.status.toUpperCase()}`,
      size: 10,
      gap: 16,
    },
    {
      text: `Total Changed Area: ${site.area_changed_ha.toFixed(1)} ha   |   Out-of-Permit: ${site.out_of_permit_ha.toFixed(1)} ha   |   NDVI Drop: ${site.ndvi_drop.toFixed(2)}`,
      size: 10,
      gap: 22,
    },
    {
      text: "INVESTIGATOR SUMMARY & EVIDENCE NOTES",
      size: 11,
      bold: true,
      gap: 16,
    },
  ];

  for (const noteLine of wrapLines(
    site.notes || "No investigator notes recorded."
  )) {
    lines.push({ text: noteLine, size: 10, gap: 14 });
  }

  lines.push({ text: "", size: 10, gap: 10 });
  lines.push({
    text: "CHAIN-OF-CUSTODY AUDIT LOGS",
    size: 11,
    bold: true,
    gap: 16,
  });

  for (const entry of logs.slice(0, 8)) {
    lines.push({
      text: `[${entry.timestamp}] ${entry.action}`,
      size: 9,
      bold: true,
      gap: 13,
    });
    for (const detailLine of wrapLines(entry.details, 82)) {
      lines.push({ text: `  ${detailLine}`, size: 9, gap: 12 });
    }
  }

  lines.push({ text: "", size: 9, gap: 14 });
  lines.push({
    text: "NOTICE: Generated in Demo Fallback Mode. Satellite indicators require human review.",
    size: 8,
    gap: 12,
  });

  let y = 752;
  const streamOps: string[] = [
    "0.06 0.07 0.14 rg",
    "0 725 612 70 re f",
    "0.22 0.74 0.97 RG",
    "1 w 46 716 m 566 716 l S",
  ];

  lines.forEach((line, idx) => {
    const fontKey = line.bold ? "/F2" : "/F1";
    const color =
      idx === 0 ? "0.95 0.97 1.0 rg" : idx < 2 ? "0.65 0.75 0.90 rg" : "0.12 0.14 0.22 rg";
    if (idx === 2) {
      y = 695;
    }
    if (y > 46) {
      streamOps.push(color);
      streamOps.push(
        `BT ${fontKey} ${line.size} Tf 48 ${y} Td (${escapePdfText(line.text)}) Tj ET`
      );
      y -= line.gap ?? 14;
    }
  });

  const stream = streamOps.join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj",
    `6 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + "\n";
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
