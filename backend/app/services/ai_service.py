import mediapipe as mp
import numpy as np

mp_face_mesh = mp.solutions.face_mesh
face_mesh = mp_face_mesh.FaceMesh(
    max_num_faces=1,
    refine_landmarks=True,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5,
)

# 6-point eye contour indices (MediaPipe 468 FaceMesh topology)
LEFT_EYE = [362, 385, 387, 263, 373, 380]
RIGHT_EYE = [33, 160, 158, 133, 153, 144]

EYE_AR_THRESH = 0.21


def calculate_ear(landmarks, indices, img_w, img_h):
    """Compute Eye Aspect Ratio (EAR) from 6-point periocular landmarks."""
    try:
        coords = np.array(
            [[landmarks[idx].x * img_w, landmarks[idx].y * img_h] for idx in indices]
        )
        v1 = np.linalg.norm(coords[1] - coords[5])
        v2 = np.linalg.norm(coords[2] - coords[4])
        h = np.linalg.norm(coords[0] - coords[3])
        if h <= 1e-6:
            return 0.0
        return float((v1 + v2) / (2.0 * h))
    except Exception:
        return 0.0


def extract_eye_points(landmarks, indices, img_w, img_h):
    """Return pixel coordinates [[x, y], ...] for periocular overlay rendering."""
    return [
        [round(landmarks[idx].x * img_w, 1), round(landmarks[idx].y * img_h, 1)]
        for idx in indices
    ]
