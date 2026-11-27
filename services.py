import os
import tempfile
import cv2
import pyproj
from dotenv import load_dotenv
from shapely.geometry import shape
from shapely.ops import transform
from fpdf import FPDF

load_dotenv()

_PROJECT_TO_METERS = pyproj.Transformer.from_crs("EPSG:4326", "EPSG:32645", always_xy=True).transform


def calculate_permit_overlap(detected_geojson: dict, permit_geojson: dict, ndvi_drop: float):
    """Projects polygons into UTM Zone 45N (EPSG:32645) and computes exact metric out-of-permit area."""
    detected_m = transform(_PROJECT_TO_METERS, shape(detected_geojson))
    permit_m = transform(_PROJECT_TO_METERS, shape(permit_geojson))

    total_sq_m = detected_m.area
    outside_m = detected_m.difference(permit_m)
    outside_ratio = (outside_m.area / total_sq_m) if total_sq_m > 0 else 1.0

    area_ha = round(total_sq_m / 10000.0, 2)
    out_of_permit_ha = round(outside_m.area / 10000.0, 2)

    score = int(min(100, max(0, (outside_ratio * 50) + (abs(ndvi_drop) * 75) + min(20, area_ha))))
    priority = "high" if score >= 75 else ("medium" if score >= 45 else "low")

    return {
        "truth_score": score,
        "out_of_permit_ha": out_of_permit_ha,
        "priority": priority
    }


def ask_copilot(site: dict, user_message: str) -> dict:
    api_key = os.getenv("GEMINI_API_KEY")
    context = (
        f"Site ID: {site['id']} ({site['name']}, {site['region']}). "
        f"TruthScore: {site['truth_score']}/100 ({site['priority']} priority). "
        f"Computer-vision detected disturbed area: {site['area_changed_ha']} ha; Out-of-permit area: {site['out_of_permit_ha']} ha. "
        f"NDVI vegetation drop: {site['ndvi_drop']}. Detected on: {site['detected_date']}. "
        f"Reviewer notes: {site['notes']}."
    )

    if api_key:
        try:
            from google import genai
            client = genai.Client(api_key=api_key)
            prompt = (
                "You are Ground Truth Copilot, a geospatial investigation assistant. "
                "Answer ONLY using the provided satellite & computer-vision evidence. Do not declare illegal mining as a legal certainty; "
                "state that physical inspection and human review are required.\n\n"
                f"EVIDENCE:\n{context}\n\nUSER QUESTION: {user_message}"
            )
            response = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
            return {"reply": response.text, "citations": [site["id"], "OpenCV Change Mask", "FAISS Cross-Sensor Match"]}
        except Exception:
            pass

    reply = (
        f"Based on OpenCV pixel-change analysis and UTM Zone 45N spatial intersection for **{site['id']} ({site['name']})**, "
        f"multi-date Sentinel-1 SAR and Sentinel-2 optical observations indicate **{site['area_changed_ha']} ha** "
        f"of surface disturbance (NDVI shift: {site['ndvi_drop']}), with **{site['out_of_permit_ha']} ha** extending "
        f"outside the supplied permit boundary. This produces a prioritization TruthScore of **{site['truth_score']}/100** "
        f"({site['priority'].upper()}). Note: Satellite indicators require field verification and human review."
    )
    return {"reply": reply, "citations": [site["id"], "EPSG:32645 Spatial Check", f"Detected: {site['detected_date']}"]}


def generate_site_pdf(site: dict) -> bytes:
    """Generates a fast visual evidence PDF embedding compressed Before, After, and Red Change Mask thumbnails."""
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 18)
    pdf.cell(0, 12, f"GROUND TRUTH | Investigation Evidence Dossier: {site['id']}", ln=True)

    pdf.set_font("Helvetica", "", 11)
    pdf.cell(0, 8, f"Site Name: {site['name']} | Region: {site['region']}", ln=True)
    pdf.cell(0, 8, f"Detection Date: {site['detected_date']} | Case Status: {site['status'].upper()}", ln=True)
    pdf.ln(4)

    pdf.set_font("Helvetica", "B", 13)
    pdf.cell(0, 10, "1. Prioritization & Spatial Permit Analysis (UTM Zone 45N)", ln=True)
    pdf.set_font("Helvetica", "", 11)
    pdf.cell(0, 7, f"- TruthScore: {site['truth_score']} / 100 ({site['priority'].upper()} Priority)", ln=True)
    pdf.cell(0, 7, f"- CV-Measured Disturbed Area: {site['area_changed_ha']} hectares", ln=True)
    pdf.cell(0, 7, f"- Out-of-Permit Encroachment: {site['out_of_permit_ha']} hectares", ln=True)
    pdf.cell(0, 7, f"- Vegetation Index (NDVI) Drop: {site['ndvi_drop']}", ln=True)
    pdf.ln(4)

    sid = site["id"]
    img_paths = [
        os.path.join("static", "imagery", f"{sid}_before.png"),
        os.path.join("static", "imagery", f"{sid}_after.png"),
        os.path.join("static", "imagery", f"{sid}_mask.png"),
    ]

    if all(os.path.exists(p) for p in img_paths):
        pdf.set_font("Helvetica", "B", 13)
        pdf.cell(0, 10, "2. Multi-Date Satellite & Pixel Change Detection Evidence", ln=True)
        y_pos = pdf.get_y()
        x_positions = [12, 76, 140]
        temp_files = []

        for p, x_pos in zip(img_paths, x_positions):
            img = cv2.imread(p)
            thumb = cv2.resize(img, (240, 240), interpolation=cv2.INTER_AREA)
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
            cv2.imwrite(tmp.name, thumb, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
            tmp.close()
            temp_files.append(tmp.name)
            pdf.image(tmp.name, x=x_pos, y=y_pos, w=58)

        for tf in temp_files:
            try:
                os.remove(tf)
            except OSError:
                pass

        pdf.set_y(y_pos + 61)
        pdf.set_font("Helvetica", "I", 9)
        pdf.cell(62, 6, "Baseline Optical (Before)", align="C")
        pdf.cell(64, 6, "Latest Optical (After)", align="C")
        pdf.cell(62, 6, "OpenCV Change Mask", align="C", ln=True)
        pdf.ln(4)

    pdf.set_font("Helvetica", "B", 13)
    pdf.cell(0, 10, "3. Investigator Notes", ln=True)
    pdf.set_font("Helvetica", "", 11)
    pdf.multi_cell(0, 7, site["notes"] or "No reviewer notes recorded yet.")
    pdf.ln(6)

    pdf.set_font("Helvetica", "I", 9)
    pdf.multi_cell(0, 5, "DISCLAIMER: Ground Truth is an investigation-support decision system. Satellite-detected land change does not by itself establish illegal activity. Human review and physical verification are required.")

    return bytes(pdf.output())