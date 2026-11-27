import os
import cv2
import numpy as np
import faiss

IMAGERY_DIR = os.path.join("static", "imagery")


def _extract_embedding(image_path: str) -> np.ndarray:
    """Extracts a 128-D L2-normalized Sobel structural gradient embedding."""
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        vec = np.ones(128, dtype=np.float32)
        return vec / np.linalg.norm(vec)

    img = cv2.resize(img, (128, 128))
    gx = cv2.Sobel(img, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(img, cv2.CV_32F, 0, 1, ksize=3)
    mag, ang = cv2.cartToPolar(gx, gy, angleInDegrees=True)

    grid_size = 4
    cell_h, cell_w = 128 // grid_size, 128 // grid_size
    features = []
    for r in range(grid_size):
        for c in range(grid_size):
            cell_mag = mag[r * cell_h:(r + 1) * cell_h, c * cell_w:(c + 1) * cell_w]
            cell_ang = ang[r * cell_h:(r + 1) * cell_h, c * cell_w:(c + 1) * cell_w]
            hist, _ = np.histogram(cell_ang, bins=8, range=(0, 360), weights=cell_mag)
            features.extend(hist)

    vec = np.array(features, dtype=np.float32)
    norm = np.linalg.norm(vec)
    return vec / norm if norm > 0 else np.ones(128, dtype=np.float32) / np.sqrt(128)


class CrossSensorRetriever:
    def __init__(self):
        self.index = faiss.IndexFlatIP(128)
        self.site_ids = []

    def build_index(self):
        self.index.reset()
        self.site_ids = []
        vectors = []
        if not os.path.exists(IMAGERY_DIR):
            return
        for fname in sorted(os.listdir(IMAGERY_DIR)):
            if fname.endswith("_after.png"):
                site_id = fname.replace("_after.png", "")
                vec = _extract_embedding(os.path.join(IMAGERY_DIR, fname))
                vectors.append(vec)
                self.site_ids.append(site_id)
        if vectors:
            self.index.add(np.vstack(vectors))

    def query_sar(self, sar_image_path: str, top_k: int = 3):
        if len(self.site_ids) == 0:
            self.build_index()
        if len(self.site_ids) == 0:
            return []
        q_vec = _extract_embedding(sar_image_path).reshape(1, -1)
        k = min(top_k, len(self.site_ids))
        scores, indices = self.index.search(q_vec, k)
        results = []
        for score, idx in zip(scores[0], indices[0]):
            if idx != -1:
                results.append({
                    "site_id": self.site_ids[idx],
                    "similarity_score": round(float(score), 4)
                })
        return results


_retriever = CrossSensorRetriever()


def get_retriever() -> CrossSensorRetriever:
    return _retriever