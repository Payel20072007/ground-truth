# Ground Truth — Geospatial Intelligence & Permit Compliance

<p align="center">
  <b>Multi-Sensor Satellite Intelligence & Automated Encroachment Detection Platform</b>
</p>

<p align="center">
  <a href="https://github.com/Payel20072007/ground-truth"><b>Repository Link</b></a>
</p>

---

## 1. Project Overview & Problem Statement

**Ground Truth** is an advanced geospatial intelligence and permit compliance platform engineered to detect, quantify, and prioritize illegal mining encroachments across Eastern India. Leveraging multi-sensor satellite imagery—specifically **Sentinel-2 Optical** multispectral data and **Sentinel-1 C-Band Synthetic Aperture Radar (SAR)**—the system intersects active terrain changes directly against official, DGPS-verified Indian Bureau of Mines (IBM) and MoEFCC PARIVESH lease polygons.

### Key Capabilities
* **All-Weather Monitoring:** Combines optical vegetation/soil indices with cloud-penetrating SAR backscatter analysis.
* **Geospatial Precision:** Transforms coordinate references into metric projections to compute exact out-of-permit surface areas.
* **Risk Prioritization:** Evaluates multi-factor anomalies to assign an objective operational priority index (`TruthScore`).
* **Sovereign Intelligence:** Operates entirely on-premise with zero cloud LLM dependencies or data leakage risks.

---

## 2. Deep-Dive Backend Architecture (Module-by-Module Breakdown)

### `main.py` (FastAPI REST Server)
Serves as the high-performance asynchronous REST API gateway connecting the Next.js frontend to spatial processing pipelines.
* **Core Endpoints:**
  * `GET /api/sites`: Lists all monitored Areas of Interest (AOIs) with summary risk metrics.
  * `GET /api/sites/{id}`: Retrieves deep spatial data, coordinates, and metadata for a specific lease site.
  * `GET /api/sites/{id}/timeline`: Fetches chronological multi-sensor change detection logs.
  * `GET /api/sites/{id}/match`: Runs vector similarity indexing for cross-sensor SAR-optical fusion.
  * `POST /api/sites/{id}/recalculate`: Triggers real-time metric recalculation based on updated polygon geometry.
  * `GET /api/sites/{id}/dossier.pdf`: Compiles and streams a downloadable enforcement PDF report.
  * `POST /api/sites/analyze-upload`: Ingests and processes user-uploaded GeoTIFF/raster pairs.
  * `POST /api/copilot/chat`: Interfaces with the local RAG retriever and LLM for natural language analyst queries.
  * `GET /api/audit-logs`: Accesses immutable system and investigator action logs.
* **Middleware & Static Serving:** Configured with permissive CORS headers for local frontend integration and static asset serving pipelines (`/static/imagery`) for cached raster tiles.

### `vision_engine.py` (Computer Vision & SAR-Optical Fusion)
Implements pixel-level image processing using OpenCV (`cv2`) and NumPy.
* **Spectral & Index Differencing:** Computes normalized difference vegetation index drops (`NDVI Drop`) alongside bare-soil and iron-oxide mineral band shifts to identify stripping of vegetative cover.
* **Morphological Contour Extraction:** Applies adaptive thresholding and morphological operations to isolate fragmented, patchwork illegal excavations from legitimate terracing.
* **FAISS Vector Indexing:** Utilizes `faiss-cpu` for high-speed similarity vector searching across Sentinel-1 SAR backscatter matrices, enabling pattern-based matching during heavy cloud cover.

### `services.py` (Metric Geospatial Engine & Legal Dossier Generator)
Handles geometric calculations and compliance reporting.
* **Coordinate Transformation:** Uses `PyProj` to transform spatial coordinates from geodetic `WGS84 (EPSG:4326)` into metric `UTM Zone 45N (EPSG:32645)` for precise area measurements.
* **Polygon Encroachment Analysis:** Relies on `Shapely` geometric `.difference()` calculations to determine exact out-of-permit surface areas (`out_of_permit_ha`).
* **TruthScore Formula:** Computes an objective 0–100 risk score weighting total disturbed area, overlap severity, and vegetation delta.
* **PDF Dossier Generation:** Utilizes `ReportLab` to auto-generate structured, publication-grade legal enforcement dossiers complete with tabular metrics and audit metadata.

### `retrieval_engine.py` (100% Local Sovereign AI Analyst Copilot)
An air-gapped, on-premise intelligence architecture.
* **Geospatial RAG:** Combines a deterministic `scikit-learn` TF-IDF vectorizer with a local retrieval pipeline indexing historical inspection reports and regulatory guidelines.
* **Local Inference:** Connects directly to a local `Ollama` instance running `qwen2.5:1.5b`, ensuring total operational security with zero cloud LLM dependencies or external telemetry leakage.

### `database.py` (SQLite Persistence & Audit Trail)
Manages local state persistence and regulatory accountability.
* **Relational Schema:** Maintains structured tables for `sites`, `timeline_events`, and `audit_logs`.
* **Spatial Storage:** Serializes OGC GeoJSON boundary polygons for lightweight database storage.
* **Immutable Logging:** Records timestamped investigator actions to preserve an unbroken chain-of-custody audit trail.

---

## 3. Scientific & Statutory Validation

The analytical methodologies implemented within Ground Truth align with established remote sensing literature and Indian statutory frameworks:
* **Padmanaban et al. (2017, *ISPRS Int. J. Geo-Inf.*):** Utilized for optical spectral unmixing and NDVI thresholding models applied to surface mining detection.
* **Plank (2014, *Remote Sensing*):** Referenced for operational radar remote sensing workflows utilizing Sentinel-1 C-band SAR backscatter analysis.
* **Werner et al. (2019, *Extractive Industries & Society*):** Informed multi-sensor fusion practices for tracking informal and unregulated extraction footprints.
* **Statutory Compliance:** Built in accordance with India's **MCDR 2017 (Rule 34A)** digital boundary reporting mandates and the operational framework of the **ISRO-NRSC Mining Surveillance System (MSS)**.

---

## 4. End-to-End Setup Instructions & Team Credits

### Backend Setup
```bash
# 1. Clone repository & navigate to backend directory
git clone [https://github.com/Payel20072007/ground-truth.git](https://github.com/Payel20072007/ground-truth.git)
cd ground-truth

# 2. Create and activate Python virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Pull local Ollama model for the Sovereign Copilot
ollama pull qwen2.5:1.5b

# 5. Start the FastAPI backend server
uvicorn main:app --reload --port 8000
