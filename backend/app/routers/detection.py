import time
from typing import Optional
import cv2
import numpy as np
from fastapi import APIRouter, File, Query, UploadFile

from app.database import db
from app.services.ai_service import (
    EYE_AR_THRESH,
    LEFT_EYE,
    RIGHT_EYE,
    calculate_ear,
    extract_eye_points,
    face_mesh,
)

router = APIRouter()

_threshold_cache = {"value": EYE_AR_THRESH, "expires_at": 0.0}


async def _get_effective_ear_threshold(override: Optional[float] = None) -> float:
    if override is not None and 0.08 <= override <= 0.45:
        return override
    now = time.monotonic()
    if now < _threshold_cache["expires_at"]:
        return _threshold_cache["value"]
    try:
        cfg = await db.config.find_one({"type": "ai_threshold"})
        val = float(cfg.get("ear_threshold", EYE_AR_THRESH)) if cfg else EYE_AR_THRESH
        _threshold_cache["value"] = val
        _threshold_cache["expires_at"] = now + 30.0
        return val
    except Exception:
        return EYE_AR_THRESH


@router.post("/api/detect")
async def detect_drowsiness(
    file: UploadFile = File(...),
    ear_threshold: Optional[float] = Query(default=None),
):
    try:
        image_bytes = await file.read()
        nparr = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if frame is None:
            return {"status": "error", "message": "Cannot decode image frame"}

        h, w, _ = frame.shape
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = face_mesh.process(rgb_frame)

        if not results.multi_face_landmarks:
            return {
                "status": "no_face",
                "ear": 0.0,
                "left_ear": 0.0,
                "right_ear": 0.0,
                "is_eye_closed": False,
                "face_box": None,
                "eye_landmarks": None,
            }

        thresh = await _get_effective_ear_threshold(ear_threshold)

        for face_landmarks in results.multi_face_landmarks:
            landmarks = face_landmarks.landmark
            left_ear = calculate_ear(landmarks, LEFT_EYE, w, h)
            right_ear = calculate_ear(landmarks, RIGHT_EYE, w, h)
            avg_ear = (left_ear + right_ear) / 2.0

            x_coords = [lm.x for lm in landmarks]
            y_coords = [lm.y for lm in landmarks]
            face_box = [
                int(min(x_coords) * w),
                int(min(y_coords) * h),
                int((max(x_coords) - min(x_coords)) * w),
                int((max(y_coords) - min(y_coords)) * h),
            ]

            return {
                "status": "success",
                "ear": float(round(avg_ear, 3)),
                "left_ear": float(round(left_ear, 3)),
                "right_ear": float(round(right_ear, 3)),
                "ear_threshold": float(round(thresh, 3)),
                "is_eye_closed": bool(avg_ear < thresh),
                "face_box": face_box,
                "eye_landmarks": {
                    "left": extract_eye_points(landmarks, LEFT_EYE, w, h),
                    "right": extract_eye_points(landmarks, RIGHT_EYE, w, h),
                },
            }

    except Exception as e:
        return {"status": "error", "message": str(e)}

    return {"status": "error"}
