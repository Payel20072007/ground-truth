import sqlite3
import json
from datetime import datetime

DB_PATH = "ground_truth.db"


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def log_audit(site_id: str, action: str, details: str):
    conn = get_conn()
    conn.execute(
        "INSERT INTO audit_logs (site_id, action, details, timestamp) VALUES (?, ?, ?, ?)",
        (site_id, action, details, datetime.utcnow().isoformat() + "Z"),
    )
    conn.commit()
    conn.close()


def init_db():
    conn = get_conn()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sites (
            id TEXT PRIMARY KEY,
            name TEXT,
            region TEXT,
            truth_score INTEGER,
            priority TEXT,
            status TEXT,
            area_changed_ha REAL,
            out_of_permit_ha REAL,
            ndvi_drop REAL,
            detected_date TEXT,
            detected_geojson TEXT,
            permit_geojson TEXT,
            notes TEXT
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            site_id TEXT,
            action TEXT,
            details TEXT,
            timestamp TEXT
        )
    """)

    existing = cursor.execute("SELECT COUNT(*) FROM sites").fetchone()[0]
    if existing > 0:
        conn.commit()
        conn.close()
        return

    seed_sites = [
        (
            "GT-014", "Barbil North Ridge Sector", "Keonjhar, Odisha", 89, "high", "pending_review",
            14.2, 9.2, -0.42, "2026-10-18",
            json.dumps({"type": "Polygon", "coordinates": [[[85.382, 22.118], [85.394, 22.118], [85.394, 22.129], [85.382, 22.129], [85.382, 22.118]]]}),
            json.dumps({"type": "Polygon", "coordinates": [[[85.380, 22.116], [85.387, 22.116], [85.387, 22.126], [85.380, 22.126], [85.380, 22.116]]]}),
            "Active terraced pit expansion extending 9.2 ha east beyond lease boundary into reserve forest buffer."
        ),
        (
            "GT-019", "Raniganj East Seam Basin", "Paschim Bardhaman, WB", 82, "high", "under_review",
            18.6, 11.4, -0.38, "2026-10-16",
            json.dumps({"type": "Polygon", "coordinates": [[[87.115, 23.622], [87.129, 23.622], [87.129, 23.634], [87.115, 23.634], [87.115, 23.622]]]}),
            json.dumps({"type": "Polygon", "coordinates": [[[87.112, 23.620], [87.120, 23.620], [87.120, 23.632], [87.112, 23.632], [87.112, 23.620]]]}),
            "C-band SAR coherence anomaly persisted through monsoon cloud cover; haul road visible on optical pass."
        ),
        (
            "GT-021", "Joda West Laterite Corridor", "Keonjhar, Odisha", 78, "high", "pending_review",
            11.8, 7.5, -0.35, "2026-10-15",
            json.dumps({"type": "Polygon", "coordinates": [[[85.421, 22.025], [85.432, 22.025], [85.432, 22.035], [85.421, 22.035], [85.421, 22.025]]]}),
            json.dumps({"type": "Polygon", "coordinates": [[[85.419, 22.023], [85.425, 22.023], [85.425, 22.033], [85.419, 22.033], [85.419, 22.023]]]}),
            "Iron-oxide spectral index spike detected adjacent to seasonal stream."
        ),
        (
            "GT-027", "Jharia South Overburden Dump", "Dhanbad, Jharkhand", 68, "medium", "under_review",
            22.4, 4.1, -0.29, "2026-10-12",
            json.dumps({"type": "Polygon", "coordinates": [[[86.410, 23.740], [86.426, 23.740], [86.426, 23.754], [86.410, 23.754], [86.410, 23.740]]]}),
            json.dumps({"type": "Polygon", "coordinates": [[[86.408, 23.738], [86.424, 23.738], [86.424, 23.752], [86.408, 23.752], [86.408, 23.738]]]}),
            "Majority within authorized lease; minor northern overburden spill requires boundary verification."
        ),
        (
            "GT-033", "Bokaro Riverbank Sand Reach", "Bokaro, Jharkhand", 61, "medium", "pending_review",
            9.5, 5.8, -0.24, "2026-10-10",
            json.dumps({"type": "Polygon", "coordinates": [[[85.955, 23.782], [85.966, 23.782], [85.966, 23.791], [85.955, 23.791], [85.955, 23.782]]]}),
            json.dumps({"type": "Polygon", "coordinates": [[[85.953, 23.780], [85.959, 23.780], [85.959, 23.789], [85.953, 23.789], [85.953, 23.780]]]}),
            "Alluvial channel widening detected; cross-check against seasonal flood sandbar shift."
        ),
        (
            "GT-038", "Asansol North Colliery Belt", "Paschim Bardhaman, WB", 54, "medium", "reviewed",
            16.1, 2.3, -0.21, "2026-10-08",
            json.dumps({"type": "Polygon", "coordinates": [[[86.972, 23.685], [86.985, 23.685], [86.985, 23.696], [86.972, 23.696], [86.972, 23.685]]]}),
            json.dumps({"type": "Polygon", "coordinates": [[[86.970, 23.683], [86.984, 23.683], [86.984, 23.695], [86.970, 23.695], [86.970, 23.683]]]}),
            "Field team verified active reclamation grading along eastern perimeter."
        ),
        (
            "GT-042", "Talcher Central Pit Extension", "Angul, Odisha", 73, "medium", "pending_review",
            28.4, 8.9, -0.33, "2026-10-05",
            json.dumps({"type": "Polygon", "coordinates": [[[85.215, 20.945], [85.231, 20.945], [85.231, 20.959], [85.215, 20.959], [85.215, 20.945]]]}),
            json.dumps({"type": "Polygon", "coordinates": [[[85.212, 20.942], [85.226, 20.942], [85.226, 20.957], [85.212, 20.957], [85.212, 20.942]]]}),
            "High-volume excavation bench advancing southeast; scheduled for drone & inspector verification."
        ),
        (
            "GT-049", "Singhbhum Copper-Iron Outcrop", "West Singhbhum, Jharkhand", 39, "low", "reviewed",
            7.4, 0.4, -0.14, "2026-10-01",
            json.dumps({"type": "Polygon", "coordinates": [[[85.642, 22.312], [85.650, 22.312], [85.650, 22.320], [85.642, 22.320], [85.642, 22.312]]]}),
            json.dumps({"type": "Polygon", "coordinates": [[[85.640, 22.310], [85.652, 22.310], [85.652, 22.322], [85.640, 22.322], [85.640, 22.310]]]}),
            "94% contained within valid lease boundary; logged for routine quarterly monitoring."
        ),
    ]

    cursor.executemany("""
        INSERT INTO sites VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, seed_sites)

    for s in seed_sites:
        cursor.execute(
            "INSERT INTO audit_logs (site_id, action, details, timestamp) VALUES (?, ?, ?, ?)",
            (s[0], "INITIAL_DETECTION", f"Automated Sentinel-1/2 fusion flagged {s[6]} ha surface anomaly.", "2026-10-18T08:00:00Z"),
        )

    conn.commit()
    conn.close()