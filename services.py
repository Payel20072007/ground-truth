import os
import requests
from shapely.geometry import shape
from pyproj import Transformer
from shapely.ops import transform
from fpdf import FPDF
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from database import get_conn

_to_utm = Transformer.from_crs("EPSG:4326", "EPSG:32645", always_xy=True).transform


def calculate_permit_overlap(detected_geojson: dict, permit_geojson: dict, ndvi_drop: float) -> dict:
    det_poly = shape(detected_geojson)
    perm_poly = shape(permit_geojson)

    det_m = transform(_to_utm, det_poly)
    perm_m = transform(_to_utm, perm_poly)

    total_ha = round(det_m.area / 10000.0, 2)
    outside_m = det_m.difference(perm_m)
    out_ha = round(outside_m.area / 10000.0, 2)
    in_ha = round(max(0.0, total_ha - out_ha), 2)

    out_ratio = (out_ha / total_ha) if total_ha > 0 else 0.0
    score = int(min(100, max(15, round(out_ratio * 65 + abs(ndvi_drop) * 70 + min(20, out_ha * 1.5)))))
    priority = "high" if score >= 75 else ("medium" if score >= 45 else "low")

    return {
        "total_detected_ha": total_ha,
        "in_permit_ha": in_ha,
        "out_of_permit_ha": out_ha,
        "out_of_permit_pct": round(out_ratio * 100, 1),
        "truth_score": score,
        "priority": priority,
    }


def _local_geospatial_rag(site: dict, all_sites: list, message: str) -> str:
    site_id = site.get("id", "GT-014")
    name = site.get("name", "Target Sector")
    region = site.get("region", "Eastern Mineral Belt")
    area = site.get("area_changed_ha", 0)
    out_ha = site.get("out_of_permit_ha", 0)
    ndvi = site.get("ndvi_drop", -0.3)
    score = site.get("truth_score", 75)
    priority = str(site.get("priority", "high")).upper()
    det_date = site.get("detected_date", "2026-10-18")
    notes = site.get("notes", "")

    top_site = all_sites[0] if all_sites else site
    top3 = all_sites[:3]
    dispatch_text = "\n".join(
        f"{i+1}. **{r['id']} — {r['name']} ({r['region']})**: TruthScore **{r['truth_score']}/100** ({r['priority'].upper()}), "
        f"**{r['out_of_permit_ha']} ha** outside permit (total {r['area_changed_ha']} ha), Status: `{r['status']}`."
        for i, r in enumerate(top3)
    )

    kb = [
        (
            "where should we go investigate first priority dispatch worst site ranking inspect today",
            f"**Recommended Field Dispatch Order (Ranked by Local TruthScore & Permit Encroachment):**\n{dispatch_text}\n\n"
            f"Start immediately at **{top_site['id']} ({top_site['name']})** with DGPS boundary markers and the exported 3-image Evidence Dossier PDF."
        ),
        (
            "difference between low medium high risk zone truthscore threshold priority classification",
            "**Ground Truth Risk Tier Classification (TruthScore 0–100):**\n"
            "- **LOW Risk (`Score < 45`):** Minor spectral variation or excavation strictly inside authorized IBM lease boundaries (`out_of_permit_ha ≈ 0`). Routine monitoring only.\n"
            "- **MEDIUM Risk (`Score 45–74`):** Moderate vegetation loss (`NDVI drop -0.20 to -0.35`) or minor buffer-zone disturbance near lease edges. Scheduled drone/field verification.\n"
            "- **HIGH Risk (`Score ≥ 75`):** Severe canopy clearance (`NDVI drop < -0.35`) combined with significant out-of-permit excavation (`EPSG:32645` intersection). Immediate regulatory show-cause and field raid."
        ),
        (
            "definition of mining illegal mining surface open pit encroachment ibm parivesh forest law",
            "**Illegal / Unauthorized Surface Mining Definition:** Excavation of mineral deposits (coal, iron ore, laterite, sand) that either lacks a valid **Indian Bureau of Mines (IBM)** lease or extends beyond approved lease coordinates / into **MoEFCC PARIVESH** protected forest zones. "
            f"At **{site_id} ({name})**, UTM Zone 45N intersection confirms **{out_ha} ha** of active excavation outside the permit perimeter."
        ),
        (
            "how to use website platform features upload satellite pair timeline faiss sar optical pdf audit",
            "**Ground Truth Platform Workflow:**\n"
            "1. **Map & Priority Filter:** Click any polygon to inspect TruthScore, NDVI delta, and out-of-permit hectares.\n"
            "2. **Intel & Timeline:** Compare Sentinel-1 C-Band SAR radar (cloud-penetrating) with Sentinel-2 Optical imagery and scrub temporal changes.\n"
            "3. **Upload Satellite Pair:** Upload custom Before/After images to run live local OpenCV spectral differencing.\n"
            "4. **Case & PDF:** Update review status, log audit trails, and download the 3-image Investigation Dossier PDF."
        ),
        (
            "sar sentinel-1 radar optical sentinel-2 ndvi vegetation index cloud cover backscatter",
            f"**Multi-Sensor Fusion (Sentinel-1 SAR + Sentinel-2 Optical):** Sentinel-1 C-Band SAR uses active microwave pulses to detect stepped quarry benches and haul roads even through heavy monsoon clouds, while Sentinel-2 optical bands measure **NDVI vegetation loss** (`{ndvi}` at {site_id}) and exposed iron-oxide overburden."
        ),
        (
            "field inspection checklist action notice verify dgps evidence summary current site",
            f"**Field Verification Protocol for {site_id} ({name}, {region}):**\n"
            f"- **Severity:** TruthScore **{score}/100 ({priority})** | Total Disturbed: **{area} ha** | Out-of-Permit: **{out_ha} ha** | NDVI Drop: **{ndvi}**.\n"
            f"- **Action 1:** Verify boundary pillars via DGPS along the unauthorized **{out_ha} ha** encroachment sector.\n"
            f"- **Action 2:** Cross-check with local mining transit passes and attach the exported PDF Dossier ({det_date}). {notes}"
        ),
    ]

    docs = [item[0] for item in kb] + [message]
    vec = TfidfVectorizer(stop_words="english")
    tfidf = vec.fit_transform(docs)
    sims = cosine_similarity(tfidf[-1], tfidf[:-1]).flatten()
    best_idx = int(sims.argmax())

    if sims[best_idx] >= 0.12:
        return kb[best_idx][1]

    return (
        f"**Local Geospatial Analysis — {site_id} ({name}, {region}):**\n"
        f"On-premise OpenCV spectral differencing and UTM Zone 45N (`EPSG:32645`) intersection detected **{area} ha** of surface disturbance "
        f"(NDVI shift: **{ndvi}**) on {det_date}, with **{out_ha} ha** outside the authorized lease boundary (**TruthScore: {score}/100 — {priority}**). "
        f"Top regional priority remains **{top_site['id']} ({top_site['name']}, TruthScore {top_site['truth_score']}/100)**. {notes}"
    )


def ask_copilot(site: dict, message: str) -> dict:
    site_id = site.get("id", "GT-014")
    name = site.get("name", "Target Sector")
    region = site.get("region", "Eastern Mineral Belt")
    area = site.get("area_changed_ha", 0)
    out_ha = site.get("out_of_permit_ha", 0)
    ndvi = site.get("ndvi_drop", -0.3)
    score = site.get("truth_score", 75)
    priority = str(site.get("priority", "high")).upper()
    det_date = site.get("detected_date", "2026-10-18")
    notes = site.get("notes", "")

    conn = get_conn()
    all_sites = [
        dict(r)
        for r in conn.execute(
            "SELECT id, name, region, truth_score, priority, status, area_changed_ha, out_of_permit_ha FROM sites ORDER BY truth_score DESC"
        ).fetchall()
    ]
    conn.close()

    regional_summary = "\n".join(
        f"- {r['id']} ({r['name']}, {r['region']}): TruthScore {r['truth_score']}/100 [{r['priority'].upper()}], "
        f"Disturbed {r['area_changed_ha']} ha, Out-of-Permit {r['out_of_permit_ha']} ha, Status: {r['status']}"
        for r in all_sites
    )

    system_prompt = (
        "You are Ground Truth Local Analyst Copilot, an on-premise sovereign AI running locally via Ollama with zero external cloud calls.\n"
        "Risk Tiers: Low (<45 TruthScore, inside permit), Medium (45-74, moderate NDVI drop/buffer edge), High (>=75, severe NDVI drop + out-of-permit encroachment).\n"
        f"Selected Site: {site_id} ({name}, {region}) | TruthScore {score}/100 ({priority}) | Disturbed {area} ha | Out-of-Permit {out_ha} ha | NDVI {ndvi} | Date {det_date} | Notes: {notes}\n"
        f"All Monitored Sites (Ranked):\n{regional_summary}\n"
        "Answer the investigator's question directly, accurately, and concisely (under 180 words)."
    )

    ollama_url = "http://127.0.0.1:11434" + "/api/chat"
    try:
        resp = requests.post(
            ollama_url,
            json={
                "model": "qwen2.5:1.5b",
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": message},
                ],
                "stream": False,
                "options": {"temperature": 0.3, "num_predict": 260},
            },
            timeout=20,
        )
        if resp.status_code == 200:
            reply = resp.json()["message"]["content"].strip()
            return {
                "reply": reply,
                "source": "local-ollama-qwen2.5:1.5b",
                "citations": [site_id, "Local Ollama (qwen2.5:1.5b)", "100% Air-Gapped Sovereign AI"],
            }
    except Exception:
        pass

    reply = _local_geospatial_rag(site, all_sites, message)
    return {
        "reply": reply,
        "source": "local-geospatial-rag-v1",
        "citations": [site_id, "Local TF-IDF + UTM RAG", "100% Offline Sovereign Engine"],
    }


def generate_site_pdf(site: dict) -> bytes:
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, "GROUND TRUTH - GEOSPATIAL EVIDENCE DOSSIER", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, f"Site ID: {site['id']}  |  Name: {site['name']}  |  Region: {site['region']}", ln=True)
    pdf.cell(0, 6, f"Detected Date: {site['detected_date']}  |  Priority: {site['priority'].upper()}  |  TruthScore: {site['truth_score']}/100", ln=True)
    pdf.ln(4)

    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "1. Quantitative Change & Permit Intersection (UTM Zone 45N)", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, f"- Total Surface Disturbance: {site['area_changed_ha']} hectares", ln=True)
    pdf.cell(0, 6, f"- Out-of-Permit Encroachment: {site['out_of_permit_ha']} hectares", ln=True)
    pdf.cell(0, 6, f"- Vegetation Index (NDVI) Drop: {site['ndvi_drop']}", ln=True)
    pdf.ln(4)

    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "2. Multi-Temporal Satellite & OpenCV Change Evidence", ln=True)
    y_img = pdf.get_y() + 2
    site_id = site["id"]
    imgs = [
        (os.path.join("static", "imagery", f"{site_id}_before.png"), "Baseline Optical (Before)"),
        (os.path.join("static", "imagery", f"{site_id}_after.png"), "Latest Optical (After)"),
        (os.path.join("static", "imagery", f"{site_id}_mask.png"), "OpenCV Change Mask"),
    ]
    for idx, (img_path, label) in enumerate(imgs):
        x_pos = 10 + idx * 65
        if os.path.exists(img_path):
            pdf.image(img_path, x=x_pos, y=y_img, w=60, h=60)
        pdf.set_xy(x_pos, y_img + 61)
        pdf.set_font("Helvetica", "I", 8)
        pdf.cell(60, 5, label, align="C")

    pdf.set_y(y_img + 72)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "3. Analyst & Investigator Notes", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.multi_cell(0, 6, site.get("notes") or "No investigator notes recorded.")
    pdf.ln(6)
    pdf.set_font("Helvetica", "I", 8)
    pdf.multi_cell(0, 5, "DISCLAIMER: Ground Truth satellite detections are decision-support indicators requiring field verification before formal enforcement.")

    return bytes(pdf.output())