import React, { useRef, useState, useEffect, useCallback } from "react";
import api from "../api";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "../i18n/LanguageContext";
import { detectVideoFrame, getFaceLandmarker } from "../lib/faceMeshEngine";

function WebcamCapture({ user }) {
  const { t } = useLanguage();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simScenario, setSimScenario] = useState("microsleep");
  const [engineMode, setEngineMode] = useState("edge"); // 'edge' | 'cloud'

  const [sysConfig, setSysConfig] = useState({
    INTERVAL_MS: 100,
    EAR_THRESHOLD: 0.21,
    THRESH_LONG_BLINK: 0.4,
    THRESH_MICROSLEEP: 1.5,
    THRESH_DEEP_SLEEP: 3.0,
    THRESH_STARING: 8.0,
    THRESH_FREQ_COUNT: 5,
    COOLDOWN_MS: 60000,
    RECOVERY_TIME: 3.0,
    WARNING_DURATION: 1000,
    PATH_WARNING_SOUND: "/Orange_alarm.mp3",
    PATH_DANGER_SOUND: "/Red_alarm.mp3",
  });

  const [statusState, setStatusState] = useState({ mode: "waiting", sec: "0.0" });
  const [alertColor, setAlertColor] = useState("gray");
  const [liveEar, setLiveEar] = useState("0.00");
  const [liveStare, setLiveStare] = useState("0.0s");

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sessionDrowsyCount, setSessionDrowsyCount] = useState(0);
  const [showDangerModal, setShowDangerModal] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const warningAudioRef = useRef(null);
  const dangerAudioRef = useRef(null);
  const alertColorRef = useRef("gray");
  const showModalRef = useRef(false);
  const earHistoryRef = useRef([]);
  const lastVideoTimestampRef = useRef(-1);

  const logicState = useRef({
    consecutiveClosedMs: 0,
    consecutiveOpenMs: 0,
    drowsyEventCount: 0,
    lastDrowsyEventTime: Date.now(),
    lastBlinkTime: Date.now(),
    isPlayingDanger: false,
    isPlayingWarning: false,
    hasCountedDrowsyThisTime: false,
    lastTickTime: Date.now(),
  });

  const latestEarRef = useRef(0.0);
  const eventStartTimeRef = useRef(null);
  const isLoggingRef = useRef(false);
  const eventEarRef = useRef(0.0);
  const currentEventCauseRef = useRef("drowsy");

  useEffect(() => {
    alertColorRef.current = alertColor;
  }, [alertColor]);

  useEffect(() => {
    showModalRef.current = showDangerModal;
  }, [showDangerModal]);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await api.get("/admin/config");
        setSysConfig((prev) => ({
          ...prev,
          EAR_THRESHOLD: res.data.ear_threshold ?? 0.21,
          THRESH_MICROSLEEP: res.data.drowsy_time ?? 1.5,
          THRESH_DEEP_SLEEP: res.data.sleep_time ?? 3.0,
          THRESH_STARING: res.data.staring_time ?? 8.0,
        }));
      } catch {
        // fallback defaults already set
      }
    };
    fetchConfig();

    const params = new URLSearchParams(window.location.search);
    const simParam = params.get("sim");
    if (simParam && ["normal", "microsleep", "deep_sleep", "staring"].includes(simParam)) {
      setSimScenario(simParam);
      setStatusState({ mode: "safe", sec: "0.0" });
      setAlertColor("green");
      setIsSimulating(true);
    }
  }, []);

  const activeRunning = isStreaming || isSimulating;

  useEffect(() => {
    let interval;
    if (activeRunning) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeRunning]);

  const formatTime = (totalSeconds) => {
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, "0");
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, "0");
    const s = (totalSeconds % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const saveLog = useCallback(
    async (eventType, duration, ear) => {
      try {
        const username = user ? user.username : "demo_driver";
        await api.post("/logs", {
          user_id: username,
          event_type: eventType,
          ear_value: Number(ear.toFixed(3)),
          duration_ms: Math.round(duration),
        });
      } catch (err) {
        console.error("Failed to save fatigue log:", err);
      }
    },
    [user]
  );

  const handleSound = useCallback(
    (type) => {
      if (isMuted) return;
      if (type === "stop") {
        if (dangerAudioRef.current) {
          dangerAudioRef.current.pause();
          dangerAudioRef.current.currentTime = 0;
        }
        if (warningAudioRef.current) {
          warningAudioRef.current.pause();
          warningAudioRef.current.currentTime = 0;
        }
        logicState.current.isPlayingDanger = false;
        logicState.current.isPlayingWarning = false;
        return;
      }

      if (type === "danger") {
        if (warningAudioRef.current) {
          warningAudioRef.current.pause();
          warningAudioRef.current.currentTime = 0;
          logicState.current.isPlayingWarning = false;
        }
        if (!logicState.current.isPlayingDanger && dangerAudioRef.current) {
          logicState.current.isPlayingDanger = true;
          dangerAudioRef.current.currentTime = 0;
          dangerAudioRef.current.play().catch(() => {});
        }
      }

      if (type === "warning") {
        if (
          !logicState.current.isPlayingWarning &&
          !logicState.current.isPlayingDanger &&
          warningAudioRef.current
        ) {
          logicState.current.isPlayingWarning = true;
          warningAudioRef.current.currentTime = 0;
          warningAudioRef.current.play().catch(() => {});

          setTimeout(() => {
            if (!logicState.current.isPlayingDanger && warningAudioRef.current) {
              warningAudioRef.current.pause();
              warningAudioRef.current.currentTime = 0;
            }
            logicState.current.isPlayingWarning = false;
          }, sysConfig.WARNING_DURATION);
        }
      }
    },
    [isMuted, sysConfig.WARNING_DURATION]
  );

  const dismissDangerModal = useCallback(() => {
    showModalRef.current = false;
    setShowDangerModal(false);
    logicState.current.drowsyEventCount = 0;
    logicState.current.consecutiveClosedMs = 0;
    logicState.current.hasCountedDrowsyThisTime = false;
    handleSound("stop");
    setAlertColor("green");
    setStatusState({ mode: "safe", sec: "0.0" });
  }, [handleSound]);

  const resetSystem = useCallback(() => {
    handleSound("stop");
    const now = Date.now();
    logicState.current = {
      consecutiveClosedMs: 0,
      consecutiveOpenMs: 0,
      drowsyEventCount: 0,
      lastDrowsyEventTime: now,
      lastBlinkTime: now,
      isPlayingDanger: false,
      isPlayingWarning: false,
      hasCountedDrowsyThisTime: false,
      lastTickTime: now,
    };
    earHistoryRef.current = [];
    eventStartTimeRef.current = null;
    isLoggingRef.current = false;
    latestEarRef.current = 0.0;
    currentEventCauseRef.current = "drowsy";

    setElapsedSeconds(0);
    setSessionDrowsyCount(0);
    setShowDangerModal(false);
    setStatusState({ mode: "safe", sec: "0.0" });
    setAlertColor("green");
    setLiveEar("0.29");
    setLiveStare("0.0s");
  }, [handleSound]);

  const analyzeFatigue = useCallback(
    (data) => {
      const now = Date.now();
      const state = logicState.current;
      const dtMs = Math.min(400, Math.max(30, now - state.lastTickTime));
      state.lastTickTime = now;

      if (data.status === "no_face") {
        setStatusState({ mode: "no_face", sec: "0.0" });
        setAlertColor("gray");
        state.consecutiveClosedMs = 0;
        state.consecutiveOpenMs = 0;
        handleSound("stop");
        return;
      }

      latestEarRef.current = data.ear;
      earHistoryRef.current = [...earHistoryRef.current.slice(-59), data.ear];

      if (now - state.lastDrowsyEventTime > sysConfig.COOLDOWN_MS) {
        state.drowsyEventCount = 0;
      }

      let openDuration = 0;

      if (data.is_eye_closed) {
        state.consecutiveClosedMs += dtMs;
        state.consecutiveOpenMs = 0;
        state.lastBlinkTime = now;

        const closedSec = state.consecutiveClosedMs / 1000;
        if (closedSec >= sysConfig.THRESH_MICROSLEEP && !state.hasCountedDrowsyThisTime) {
          state.hasCountedDrowsyThisTime = true;
          state.drowsyEventCount += 1;
          state.lastDrowsyEventTime = now;

          setSessionDrowsyCount((prev) => {
            const nextCount = prev + 1;
            if (nextCount >= sysConfig.THRESH_FREQ_COUNT) {
              setShowDangerModal(true);
              handleSound("danger");
              return 0;
            }
            return nextCount;
          });
        }
      } else {
        state.consecutiveOpenMs += dtMs;
        openDuration = state.consecutiveOpenMs / 1000;

        if (openDuration >= sysConfig.RECOVERY_TIME) {
          state.drowsyEventCount = 0;
          if (showModalRef.current) {
            setShowDangerModal(false);
          }
        }
        state.consecutiveClosedMs = 0;
        state.hasCountedDrowsyThisTime = false;
      }

      const currentClosedSeconds = state.consecutiveClosedMs / 1000;
      const stareSeconds = (now - state.lastBlinkTime) / 1000;

      setLiveEar(data.ear.toFixed(2));
      setLiveStare(`${stareSeconds.toFixed(1)}s`);

      if (showModalRef.current) {
        setAlertColor("red");
        const remaining = Math.max(0, sysConfig.RECOVERY_TIME - openDuration).toFixed(1);
        setStatusState({ mode: "wake_countdown", sec: remaining });
        return;
      }

      if (
        currentClosedSeconds >= sysConfig.THRESH_DEEP_SLEEP ||
        stareSeconds >= sysConfig.THRESH_STARING ||
        state.drowsyEventCount >= sysConfig.THRESH_FREQ_COUNT
      ) {
        if (stareSeconds >= sysConfig.THRESH_STARING) {
          currentEventCauseRef.current = "staring";
        } else if (currentClosedSeconds >= sysConfig.THRESH_DEEP_SLEEP) {
          currentEventCauseRef.current = "deep_sleep";
        } else {
          currentEventCauseRef.current = "drowsy";
        }
        setAlertColor("red");
        setStatusState({ mode: "danger", sec: currentClosedSeconds.toFixed(1) });
        handleSound("danger");
      } else if (currentClosedSeconds >= sysConfig.THRESH_MICROSLEEP) {
        currentEventCauseRef.current = "drowsy";
        setAlertColor("orange");
        setStatusState({ mode: "microsleep", sec: currentClosedSeconds.toFixed(1) });
        handleSound("warning");
      } else if (currentClosedSeconds >= sysConfig.THRESH_LONG_BLINK) {
        setAlertColor("yellow");
        setStatusState({ mode: "long_blink", sec: currentClosedSeconds.toFixed(1) });
        handleSound("stop");
      } else {
        setAlertColor("green");
        setStatusState({ mode: "safe", sec: "0.0" });
        handleSound("stop");
      }
    },
    [handleSound, sysConfig]
  );

  const getActiveHexColor = useCallback(() => {
    const c = alertColorRef.current;
    if (c === "red" || showModalRef.current) return "#e11d48";
    if (c === "orange") return "#f97316";
    if (c === "yellow") return "#fbbf24";
    if (c === "gray") return "#94a3b8";
    return "#10b981";
  }, []);

  const drawLiveOverlay = useCallback(
    (box, ear, eyePoints) => {
      if (!canvasRef.current || !videoRef.current) return;
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const ctx = canvas.getContext("2d");

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (!box) return;
      const color = getActiveHexColor();
      const canvasWidth = canvas.width;
      const flippedX = canvasWidth - box[0] - box[2];

      // Bounding Box
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(flippedX, box[1], box[2], box[3]);

      // Top EAR pill
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(flippedX, Math.max(4, box[1] - 32), 124, 30, [8, 8, 0, 0]);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`EAR: ${ear.toFixed(2)}`, flippedX + 10, Math.max(24, box[1] - 12));

      // Periocular 6-point eye contours
      if (eyePoints) {
        [eyePoints.left, eyePoints.right].forEach((pts) => {
          if (!pts || pts.length === 0) return;
          ctx.beginPath();
          pts.forEach((pt, i) => {
            const mx = canvasWidth - pt.x;
            const my = pt.y;
            if (i === 0) ctx.moveTo(mx, my);
            else ctx.lineTo(mx, my);
          });
          ctx.closePath();
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      }
    },
    [getActiveHexColor]
  );

  // Live Webcam Detection Loop (In-Browser MediaPipe FaceLandmarker with Cloud API fallback)
  useEffect(() => {
    if (!isStreaming) return;
    let cancelled = false;
    let timerId;

    const runDetectionLoop = async () => {
      let landmarker = null;
      try {
        setStatusState({ mode: "loading_model", sec: "0.0" });
        landmarker = await getFaceLandmarker();
        if (!cancelled) {
          setEngineMode("edge");
          setStatusState({ mode: "safe", sec: "0.0" });
        }
      } catch {
        if (!cancelled) setEngineMode("cloud");
      }

      const tick = async () => {
        if (cancelled || !videoRef.current) return;
        const video = videoRef.current;
        if (video.readyState >= 2 && video.videoWidth > 0) {
          if (landmarker) {
            const ts = Math.max(performance.now(), lastVideoTimestampRef.current + 1);
            lastVideoTimestampRef.current = ts;
            const data = detectVideoFrame(landmarker, video, ts, sysConfig.EAR_THRESHOLD);
            if (data) {
              drawLiveOverlay(data.face_box, data.ear, data.eye_points);
              analyzeFatigue(data);
            }
          } else {
            // Fallback to FastAPI backend
            const tempCanvas = document.createElement("canvas");
            tempCanvas.width = video.videoWidth;
            tempCanvas.height = video.videoHeight;
            tempCanvas.getContext("2d").drawImage(video, 0, 0);
            tempCanvas.toBlob(async (blob) => {
              if (!blob || cancelled) return;
              const formData = new FormData();
              formData.append("file", blob, "frame.jpg");
              try {
                const res = await api.post(
                  `/detect?ear_threshold=${sysConfig.EAR_THRESHOLD}`,
                  formData
                );
                drawLiveOverlay(res.data.face_box, res.data.ear || 0, null);
                analyzeFatigue(res.data);
              } catch {
                // ignore transient network errors
              }
            }, "image/jpeg");
          }
        }
        if (!cancelled) {
          timerId = setTimeout(tick, sysConfig.INTERVAL_MS);
        }
      };

      tick();
    };

    runDetectionLoop();
    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [isStreaming, sysConfig.EAR_THRESHOLD, sysConfig.INTERVAL_MS, analyzeFatigue, drawLiveOverlay]);

  // Built-in Synthetic Biometric Simulation Loop (for webcam-free testing on Vercel)
  useEffect(() => {
    if (!isSimulating) return;

    const startTime = Date.now();
    const interval = setInterval(() => {
      const tSec = (Date.now() - startTime) / 1000;
      let ear = 0.29;

      if (simScenario === "normal") {
        // Natural quick 180ms blink every 3.6 seconds
        const cycle = tSec % 3.6;
        ear = cycle < 0.18 ? 0.14 : 0.29 + Math.sin(tSec * 2.5) * 0.015;
      } else if (simScenario === "microsleep") {
        // 1.8s eye closure followed by 2.6s open recovery
        const cycle = tSec % 4.4;
        ear = cycle > 1.0 && cycle < 2.85 ? 0.13 : 0.29 + Math.sin(tSec * 2) * 0.01;
      } else if (simScenario === "deep_sleep") {
        // 3.6s deep eye closure followed by 3.5s wake recovery
        const cycle = tSec % 7.2;
        ear = cycle > 1.0 && cycle < 4.6 ? 0.11 : 0.29;
      } else if (simScenario === "staring") {
        // Continuous unblinking stare (EAR stays ~0.31 > threshold)
        ear = 0.31 + Math.sin(tSec * 1.3) * 0.008;
      }

      const roundedEar = Number(ear.toFixed(3));
      const isClosed = roundedEar < sysConfig.EAR_THRESHOLD;

      analyzeFatigue({
        status: "success",
        ear: roundedEar,
        is_eye_closed: isClosed,
      });

      // Draw synthetic biometric FaceMesh canvas
      if (canvasRef.current) {
        const canvas = canvasRef.current;
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext("2d");

        // Dark slate biometric HUD backdrop
        const grad = ctx.createLinearGradient(0, 0, 0, 480);
        grad.addColorStop(0, "#0f172a");
        grad.addColorStop(1, "#1e293b");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 640, 480);

        // Subtle telemetry grid
        ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
        ctx.lineWidth = 1;
        for (let gx = 0; gx < 640; gx += 32) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, 480);
          ctx.stroke();
        }
        for (let gy = 0; gy < 480; gy += 32) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(640, gy);
          ctx.stroke();
        }

        const accent = getActiveHexColor();
        const cx = 320;
        const cy = 205;

        // Bounding Box
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(cx - 115, cy - 130, 230, 265);

        // Label tag
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(cx - 115, cy - 160, 145, 30, [8, 8, 0, 0]);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(`EAR: ${roundedEar.toFixed(2)}`, cx - 103, cy - 140);

        // Stylized FaceMesh oval contour
        ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 92, 116, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Animated Left & Right 6-point periocular contours
        const openRatio = Math.max(0.08, Math.min(1, (roundedEar - 0.09) / 0.22));
        const eyeHalfH = 13 * openRatio;
        [-42, 42].forEach((offsetX) => {
          const ex = cx + offsetX;
          const ey = cy - 18;
          const pts = [
            [ex - 24, ey],
            [ex - 10, ey - eyeHalfH],
            [ex + 10, ey - eyeHalfH],
            [ex + 24, ey],
            [ex + 10, ey + eyeHalfH],
            [ex - 10, ey + eyeHalfH],
          ];
          ctx.beginPath();
          pts.forEach(([px, py], idx) => {
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();
          ctx.fillStyle = isClosed ? "rgba(244, 63, 94, 0.25)" : "rgba(56, 189, 248, 0.18)";
          ctx.fill();
          ctx.strokeStyle = isClosed ? "#fb7185" : "#38bdf8";
          ctx.lineWidth = 2.2;
          ctx.stroke();

          if (!isClosed) {
            ctx.beginPath();
            ctx.arc(ex, ey, Math.max(3, eyeHalfH * 0.55), 0, Math.PI * 2);
            ctx.fillStyle = "#38bdf8";
            ctx.fill();
          }
        });

        // Bottom Live EAR Waveform Strip
        const chartX = 36;
        const chartY = 385;
        const chartW = 568;
        const chartH = 68;
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(chartX, chartY, chartW, chartH, 10);
        ctx.fill();
        ctx.stroke();

        // Threshold dashed line
        const threshY =
          chartY + chartH - ((sysConfig.EAR_THRESHOLD - 0.05) / 0.35) * chartH;
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
        ctx.beginPath();
        ctx.moveTo(chartX + 8, threshY);
        ctx.lineTo(chartX + chartW - 8, threshY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Plot EAR trace
        const hist = earHistoryRef.current;
        if (hist.length > 1) {
          ctx.beginPath();
          hist.forEach((val, idx) => {
            const px = chartX + 10 + (idx / 59) * (chartW - 20);
            const clamped = Math.max(0.05, Math.min(0.4, val));
            const py = chartY + chartH - ((clamped - 0.05) / 0.35) * chartH;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isSimulating, simScenario, sysConfig.EAR_THRESHOLD, analyzeFatigue, getActiveHexColor]);

  // Incident Logging Hook
  useEffect(() => {
    if (alertColor === "red" || alertColor === "orange") {
      if (!eventStartTimeRef.current) {
        eventStartTimeRef.current = Date.now();
        isLoggingRef.current = true;
        eventEarRef.current = latestEarRef.current;
      }
    } else if (alertColor === "green") {
      if (isLoggingRef.current && eventStartTimeRef.current) {
        const duration = Date.now() - eventStartTimeRef.current;
        saveLog(currentEventCauseRef.current, duration, eventEarRef.current);
        eventStartTimeRef.current = null;
        isLoggingRef.current = false;
      }
    }
  }, [alertColor, saveLog]);

  const stopWebcamTracks = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((tr) => tr.stop());
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopWebcamTracks();
      handleSound("stop");
    };
  }, [handleSound]);

  const toggleCamera = () => {
    if (isSimulating) {
      setIsSimulating(false);
    }
    if (!isStreaming) {
      resetSystem();
      setIsStreaming(true);
      navigator.mediaDevices
        .getUserMedia({ video: { width: 640, height: 480 } })
        .then((stream) => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        })
        .catch(() => {
          setIsStreaming(false);
          setAlertColor("gray");
          setStatusState({ mode: "camera_error", sec: "0.0" });
        });
    } else {
      setIsStreaming(false);
      stopWebcamTracks();
      setStatusState({ mode: "waiting", sec: "0.0" });
      setAlertColor("gray");
      handleSound("stop");
    }
  };

  const toggleSimulation = () => {
    if (isStreaming) {
      setIsStreaming(false);
      stopWebcamTracks();
    }
    if (!isSimulating) {
      resetSystem();
      setIsSimulating(true);
    } else {
      setIsSimulating(false);
      setStatusState({ mode: "waiting", sec: "0.0" });
      setAlertColor("gray");
      handleSound("stop");
    }
  };

  const renderStatusText = () => {
    const c = t.cameraPage;
    switch (statusState.mode) {
      case "loading_model":
        return c.loadingModel;
      case "no_face":
        return c.noFace;
      case "camera_error":
        return c.cameraError;
      case "safe":
        return c.safeDriving;
      case "long_blink":
        return `${c.drowsyBlink} (${statusState.sec}s)`;
      case "microsleep":
        return `${c.microsleepWarn} (${statusState.sec}s)`;
      case "danger":
        return c.dangerStop;
      case "wake_countdown":
        return c.wakePrompt.replace("{sec}", statusState.sec);
      case "waiting":
      default:
        return c.waiting;
    }
  };

  const getStatusConfig = () => {
    switch (alertColor) {
      case "red":
        return {
          color: "text-rose-600",
          bg: "bg-rose-50",
          border: "border-rose-500",
          glow: "shadow-[0_0_20px_rgba(225,29,72,0.2)]",
          animation: "animate-[pulse_0.6s_ease-in-out_infinite]",
        };
      case "orange":
      case "yellow":
        return {
          color: "text-amber-600",
          bg: "bg-amber-50",
          border: "border-amber-400",
          glow: "shadow-[0_0_20px_rgba(251,191,36,0.2)]",
          animation: "animate-pulse",
        };
      case "green":
        return {
          color: "text-emerald-600",
          bg: "bg-emerald-50",
          border: "border-emerald-500/60",
          glow: "shadow-[0_0_15px_rgba(16,185,129,0.12)]",
          animation: "",
        };
      default:
        return {
          color: "text-slate-600",
          bg: "bg-slate-100",
          border: "border-slate-200",
          glow: "",
          animation: "",
        };
    }
  };

  const statusCfg = getStatusConfig();

  return (
    <div className="w-full flex flex-col items-center font-sans relative">
      {/* Engine Badge */}
      <div className="mb-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
        <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
        {engineMode === "edge" ? t.cameraPage.engineEdge : t.cameraPage.engineCloud}
      </div>

      {/* Hands-Free Critical Modal */}
      <AnimatePresence>
        {showDangerModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm px-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border-4 border-rose-500 flex flex-col items-center text-center"
            >
              <button
                type="button"
                onClick={dismissDangerModal}
                aria-label={t.cameraPage.closeModalAria}
                title={t.cameraPage.closeModalAria}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>

              <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-5 shadow-inner animate-pulse">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-10 h-10">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3Z" />
                </svg>
              </div>
              <h2 className="text-2xl font-black text-rose-600 mb-2 uppercase tracking-wide">
                {t.cameraPage.modalTitle}
              </h2>
              <p className="text-slate-600 font-medium mb-6 text-sm leading-relaxed">
                {t.cameraPage.modalDesc1}{" "}
                <strong className="text-slate-900">
                  {t.cameraPage.modalDescStrong.replace("{count}", sysConfig.THRESH_FREQ_COUNT)}
                </strong>
                <br />
                {t.cameraPage.modalDesc2}
                <br />
                <strong className="text-rose-600">{t.cameraPage.modalAction}</strong>
              </p>

              <div className="w-full bg-rose-50 border border-rose-200 rounded-xl py-4 px-3 flex flex-col items-center justify-center">
                <p className="text-rose-700 font-bold text-sm flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 animate-bounce">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  </svg>
                  {t.cameraPage.handsFreeTitle}
                </p>
                <span className="text-xs text-rose-500 font-medium mt-1">
                  {t.cameraPage.handsFreeSub}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-6xl flex flex-col lg:flex-row gap-8">
        <audio ref={warningAudioRef} src={sysConfig.PATH_WARNING_SOUND} preload="auto" />
        <audio ref={dangerAudioRef} src={sysConfig.PATH_DANGER_SOUND} preload="auto" loop />

        {/* Left: Video / Biometric Canvas */}
        <div className="flex-1 flex flex-col gap-4">
          <div
            className={`py-3.5 px-6 rounded-2xl border ${statusCfg.bg} ${statusCfg.border} ${statusCfg.glow} ${statusCfg.animation} flex items-center justify-center transition-colors duration-200 shadow-sm`}
          >
            <h2 className={`text-xl md:text-2xl font-bold tracking-wide ${statusCfg.color}`}>
              {renderStatusText()}
            </h2>
          </div>

          <div
            className={`relative w-full aspect-[4/3] rounded-3xl bg-slate-900/5 border-2 overflow-hidden transition-all duration-300 shadow-sm flex items-center justify-center ${
              activeRunning ? statusCfg.border : "border-slate-200"
            }`}
          >
            {activeRunning && (
              <div className="absolute top-4 left-4 font-mono text-[11px] font-semibold text-slate-700 bg-white/95 px-3 py-1.5 rounded-lg backdrop-blur-sm z-10 uppercase border border-slate-200 shadow-sm">
                {isSimulating ? t.cameraPage.hudSim : t.cameraPage.hudLive}
              </div>
            )}

            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`absolute inset-0 w-full h-full object-cover -scale-x-100 ${
                !isStreaming ? "hidden" : ""
              }`}
            />
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none z-0 ${
                !activeRunning ? "hidden" : ""
              }`}
            />

            {!activeRunning && (
              <div className="flex flex-col items-center justify-center p-6 text-center">
                <div className="w-20 h-20 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm mb-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-blue-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-slate-500 max-w-sm">
                  {t.cameraPage.hint}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Controls & Live Session Telemetry */}
        <div className="w-full lg:w-[370px] flex flex-col gap-5 text-left">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center mb-5">
              {t.cameraPage.controlsTitle}
            </h3>

            <div className="space-y-3">
              {/* Live Webcam Button */}
              <button
                onClick={toggleCamera}
                className={`w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer ${
                  isStreaming
                    ? "bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200"
                    : "bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-600/20"
                }`}
              >
                {isStreaming ? t.cameraPage.stopDetection : t.cameraPage.startWebcam}
              </button>

              {/* Simulated Biometric Feed Button */}
              <button
                onClick={toggleSimulation}
                className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 border cursor-pointer ${
                  isSimulating
                    ? "bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100"
                    : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                }`}
              >
                {isSimulating ? t.cameraPage.stopSim : t.cameraPage.startSim}
              </button>

              {isSimulating && (
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">
                    {t.cameraPage.simScenarioLabel}
                  </label>
                  <select
                    value={simScenario}
                    onChange={(e) => setSimScenario(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 focus:border-blue-500 outline-none"
                  >
                    <option value="normal">{t.cameraPage.simNormal}</option>
                    <option value="microsleep">{t.cameraPage.simMicrosleep}</option>
                    <option value="deep_sleep">{t.cameraPage.simDeepSleep}</option>
                    <option value="staring">{t.cameraPage.simStaring}</option>
                  </select>
                </div>
              )}

              {/* Audio Mute Toggle */}
              <button
                onClick={() => setIsMuted(!isMuted)}
                className={`w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 border cursor-pointer ${
                  isMuted
                    ? "bg-slate-100 text-slate-500 border-slate-200"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {isMuted ? t.cameraPage.muteBtn : t.cameraPage.unmuteBtn}
              </button>
            </div>
          </div>

          {/* Session Telemetry Panel */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 flex-1 shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-5">
              {t.cameraPage.sessionData}
            </h3>
            <div className="space-y-3">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center text-sm">
                <span className="text-slate-600 font-medium">{t.cameraPage.driveDuration}</span>
                <span className="text-slate-900 font-mono font-bold">
                  {activeRunning ? formatTime(elapsedSeconds) : "00:00:00"}
                </span>
              </div>

              <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-200/70 flex justify-between items-center text-sm">
                <span className="text-amber-800 font-bold">{t.cameraPage.cumDrowsy}</span>
                <span className="text-amber-900 font-mono font-black bg-white px-2.5 py-1 rounded-lg border border-amber-200">
                  {activeRunning ? sessionDrowsyCount : "0"} / {sysConfig.THRESH_FREQ_COUNT}
                </span>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center text-sm">
                <span className="text-slate-600 font-medium">{t.cameraPage.currentEar}</span>
                <span
                  className={`font-mono font-bold ${
                    parseFloat(liveEar) < sysConfig.EAR_THRESHOLD
                      ? "text-rose-600"
                      : "text-emerald-600"
                  }`}
                >
                  {activeRunning ? liveEar : "-.--"}
                </span>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center text-sm">
                <span className="text-slate-600 font-medium">{t.cameraPage.stareTime}</span>
                <span
                  className={`font-mono font-bold ${
                    parseFloat(liveStare) >= sysConfig.THRESH_STARING
                      ? "text-purple-600"
                      : "text-emerald-600"
                  }`}
                >
                  {activeRunning ? liveStare : "0.0s"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WebcamCapture;
