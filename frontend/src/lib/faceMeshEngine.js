import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

const WASM_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

export const LEFT_EYE_INDICES = [362, 385, 387, 263, 373, 380];
export const RIGHT_EYE_INDICES = [33, 160, 158, 133, 153, 144];

let landmarkerInstance = null;
let initPromise = null;

export async function getFaceLandmarker() {
  if (landmarkerInstance) return landmarkerInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(WASM_CDN);
    try {
      landmarkerInstance = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numFaces: 1,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    } catch {
      landmarkerInstance = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "CPU",
        },
        runningMode: "VIDEO",
        numFaces: 1,
      });
    }
    return landmarkerInstance;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function computeEyeAspectRatio(landmarks, indices, width, height) {
  const pts = indices.map((idx) => ({
    x: landmarks[idx].x * width,
    y: landmarks[idx].y * height,
  }));
  const v1 = dist2D(pts[1], pts[5]);
  const v2 = dist2D(pts[2], pts[4]);
  const h = dist2D(pts[0], pts[3]);
  if (h <= 1e-6) return { ear: 0, points: pts };
  return { ear: (v1 + v2) / (2.0 * h), points: pts };
}

export function detectVideoFrame(landmarker, videoEl, timestampMs, earThreshold = 0.21) {
  const w = videoEl.videoWidth;
  const h = videoEl.videoHeight;
  if (!w || !h) return null;

  const result = landmarker.detectForVideo(videoEl, timestampMs);
  if (!result.faceLandmarks || result.faceLandmarks.length === 0) {
    return {
      status: "no_face",
      ear: 0.0,
      is_eye_closed: false,
      face_box: null,
      eye_points: null,
    };
  }

  const lm = result.faceLandmarks[0];
  const left = computeEyeAspectRatio(lm, LEFT_EYE_INDICES, w, h);
  const right = computeEyeAspectRatio(lm, RIGHT_EYE_INDICES, w, h);
  const avgEar = (left.ear + right.ear) / 2.0;

  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (let i = 0; i < lm.length; i++) {
    if (lm[i].x < minX) minX = lm[i].x;
    if (lm[i].x > maxX) maxX = lm[i].x;
    if (lm[i].y < minY) minY = lm[i].y;
    if (lm[i].y > maxY) maxY = lm[i].y;
  }

  const face_box = [
    Math.round(minX * w),
    Math.round(minY * h),
    Math.round((maxX - minX) * w),
    Math.round((maxY - minY) * h),
  ];

  return {
    status: "success",
    ear: Number(avgEar.toFixed(3)),
    is_eye_closed: avgEar < earThreshold,
    face_box,
    eye_points: {
      left: left.points,
      right: right.points,
    },
  };
}
