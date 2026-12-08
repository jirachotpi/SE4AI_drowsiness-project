<div align="center">

# Real-Time AI Driver Drowsiness & Fatigue Detection Platform

**Hybrid Edge-Browser & Cloud Computer Vision System with MediaPipe 478-Point FaceMesh, Eye Aspect Ratio (EAR) Kinematics, FastAPI, MongoDB & React 19**

[![English](https://img.shields.io/badge/README-English-blue?style=for-the-badge)](README.md)
[![ภาษาไทย](https://img.shields.io/badge/README-ภาษาไทย-orange?style=for-the-badge)](README.th.md)
[![Live Interactive Demo](https://img.shields.io/badge/Live_Interactive_Demo-Vercel-10b981?style=for-the-badge&logo=vercel)](https://ai-drowsiness-project.vercel.app/)
[![Portfolio](https://img.shields.io/badge/More_Projects-%40jirachotpi-181717?style=for-the-badge&logo=github)](https://github.com/jirachotpi)

![Python](https://img.shields.io/badge/Python_3.11-3776AB?logo=python&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe_FaceMesh-0097A7?logo=google&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?logo=opencv&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-47A248?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

<br />
<br />

<img src="docs/assets/web_camera_ai.png" alt="Real-Time Facial & Eye Fatigue Analyzer" width="94%" />
<p><em>Real-time periocular tracking & synthetic biometric telemetry HUD: bilateral Eye Aspect Ratio (EAR) waveform, consecutive microsleep counter, and multi-tier audio alerts.</em></p>

</div>

---

## Overview

An end-to-end **real-time driver drowsiness, microsleep, and highway-hypnosis detection web platform** developed for **Software Engineering for AI (SE4AI)** and engineered for dual-mode deployment:

1. **In-Browser Edge AI (`@mediapipe/tasks-vision` WebGL / WebAssembly):** Runs **478-landmark MediaPipe FaceLandmarker** directly inside the client browser with zero network round-trip latency and full on-device video privacy, plus a built-in **Synthetic Biometric Feed Simulator** for instant evaluation without a physical webcam.
2. **Cloud Vision & Telemetry API (`FastAPI` + `OpenCV` + `Motor / MongoDB`):** Provides server-side `FaceMesh` inference fallback (`POST /api/detect`), **JWT (`HS256` + `bcrypt`) Role-Based Access Control** (`Driver` & `Fleet Admin`), configurable AI sensitivity thresholds, and persistent fleet safety analytics.
3. **Interactive Recruiter Demo Mode:** 1-click **Driver Demo** and **Fleet Admin Console Demo** on [Vercel](https://ai-drowsiness-project.vercel.app/) with bilingual **English / Thai (`EN / TH`)** switching and seeded multi-driver telemetry.

> **Live Interactive Demo:** [**https://ai-drowsiness-project.vercel.app/**](https://ai-drowsiness-project.vercel.app/)  
> **More AI & Computer Vision Projects:** [**@jirachotpi on GitHub**](https://github.com/jirachotpi)

---

## Computer Vision & Temporal Fatigue Formulation

### 1. Bilateral Eye Aspect Ratio (EAR)

From MediaPipe's periocular 6-point landmarks — Left Eye `[362, 385, 387, 263, 373, 380]` and Right Eye `[33, 160, 158, 133, 153, 144]` — the system computes vertical-to-horizontal eyelid aperture invariance:

$$\text{EAR} = \frac{\lVert p_2 - p_6 \rVert_2 + \lVert p_3 - p_5 \rVert_2}{2 \, \lVert p_1 - p_4 \rVert_2}, \qquad \overline{\text{EAR}} = \frac{\text{EAR}_{\text{left}} + \text{EAR}_{\text{right}}}{2}$$

### 2. Multi-Stage Temporal Fatigue State Machine

| Risk State | Trigger Condition (Default Config) | System Response |
| :--- | :--- | :--- |
| **Safe / Alert** | $\overline{\text{EAR}} \ge 0.21$ with normal blink cadence | Green HUD status & continuous session tracking |
| **Long Blink** | $\overline{\text{EAR}} < 0.21$ for $\ge 0.4\text{s}$ | Amber early-drowsiness visual indicator |
| **Microsleep (`drowsy`)** | $\overline{\text{EAR}} < 0.21$ for $\ge 1.5\text{s}$ | Orange warning siren + increments cumulative counter + logs event |
| **Deep Sleep (`deep_sleep`)** | $\overline{\text{EAR}} < 0.21$ for $\ge 3.0\text{s}$ | Continuous red emergency siren + critical incident log |
| **Staring (`staring`)** | Unblinking gaze ($\overline{\text{EAR}} \ge 0.21$) for $\ge 8.0\text{s}$ | Highway-hypnosis alert + incident log |
| **Cumulative Fatigue Lock** | $5$ microsleep episodes within $60\text{s}$ window | Full-screen critical modal + **Hands-free 3.0s eye-open verification** to unlock |

```mermaid
flowchart LR
    A["Webcam / Simulated Stream"] --> B["MediaPipe 478-Point FaceMesh\n(Browser WebGL/WASM or FastAPI)"]
    B --> C["6-Point Left & Right\nEye Aspect Ratio (EAR)"]
    C --> D["Temporal Fatigue\nState Machine"]
    D -->|Warning / Critical| E["In-Cabin Audio Siren &\nHands-Free 3s Eye-Open Unlock"]
    D -->|REST + JWT| F["FastAPI + MongoDB\nDriver & Fleet Analytics"]
```

---

## Application Modules & Routes

| Route | Module | Key Capabilities | Role |
| :--- | :--- | :--- | :---: |
| `/` | **Landing Portal** | Architecture overview, 1-click Driver & Admin interactive demos, `EN / TH` switcher | Public |
| `/login` · `/register` | **JWT Authentication** | `HS256` Bearer token login, driver onboarding & 1-click portfolio demo access | Public |
| `/camera` | **Live AI Analyzer** | In-browser MediaPipe FaceLandmarker, synthetic EAR simulator, live telemetry & hands-free alarm | Driver |
| `/dashboard` | **Role-Aware Dashboard** | Personal 7-day / monthly / yearly charts for Drivers; live fleet KPI console for Admins | Driver / Admin |
| `/history` | **Driver Event Logs** | Date-filtered chronological risk table, EAR badges & daily stacked bar breakdown | Driver |
| `/profile` | **Driver Profile** | Personal fleet metadata, password security & in-cabin alert preferences | Driver |
| `/admin/analytics` | **Fleet Risk Analytics** | Aggregated multi-driver incident trends across 7-day, monthly, and 12-month windows | Admin |
| `/admin/users` | **User Management** | Searchable driver directory, account suspension/restoration & cascade log deletion | Admin |
| `/admin/config` | **AI Configuration** | Live tuning for `ear_threshold`, `drowsy_time`, `sleep_time`, and `staring_time` | Admin |

---

## Web Interface Showcase

### 1. Landing Portal & Instant Demo Access (`/`)
<div align="center">
  <img src="docs/assets/web_landing.png" alt="Landing Page" width="92%" />
</div>

### 2. Fleet Safety Console & Aggregated Risk Analytics (`/dashboard` & `/admin/analytics`)
<div align="center">
  <img src="docs/assets/web_admin_console.png" alt="Fleet Safety Console" width="48%" />
  <img src="docs/assets/web_admin_analytics.png" alt="Fleet Risk Analytics" width="48%" />
</div>

### 3. Driver Event Logs & AI Sensitivity Configuration (`/history` & `/admin/config`)
<div align="center">
  <img src="docs/assets/web_driver_history.png" alt="Driver Event History" width="48%" />
  <img src="docs/assets/web_admin_config.png" alt="AI Threshold Configuration" width="48%" />
</div>

---

## Repository Structure

```text
SE4AI_drowsiness-project/
├── backend/                        # FastAPI + MediaPipe FaceMesh + Motor MongoDB + JWT RBAC
│   ├── app/
│   │   ├── models/models.py        # Pydantic schemas (UserRegister, UserLogin, LogEntry)
│   │   ├── routers/                # auth.py, detection.py, logs.py, admin.py
│   │   ├── services/ai_service.py  # Server-side MediaPipe FaceMesh & 6-point EAR calculator
│   │   └── database.py             # AsyncIOMotorClient connection manager
│   ├── Dockerfile                  # Python 3.11-slim production container
│   ├── main.py                     # FastAPI entrypoint, CORS & /api/health probe
│   └── requirements.txt            # Locked Python dependencies
├── frontend/                       # React 19 + Vite 7 + Tailwind CSS v4 + Recharts
│   ├── src/
│   │   ├── components/             # Navbar, AdminSidebar, Footer
│   │   ├── i18n/LanguageContext.jsx# Full EN / TH bilingual localization provider
│   │   ├── lib/faceMeshEngine.js   # In-browser MediaPipe FaceLandmarker (WebGL/WASM)
│   │   ├── lib/demoStore.js        # Interactive Driver & Fleet Admin demo telemetry store
│   │   └── pages/                  # Camera, Analytics, History, Profile & Admin views
│   ├── Dockerfile                  # Multi-stage Node 20 build + Nginx SPA server
│   └── vercel.json                 # SPA client-side route rewrites for Vercel
├── docs/assets/                    # Application UI screenshots
├── docker-compose.yml              # One-command stack (MongoDB 7 + FastAPI + Frontend)
├── .env.example                    # Sanitized environment template
├── README.md                       # English documentation
└── README.th.md                    # Thai documentation
```

---

## Quick Start

### Option 1 — Docker Compose (Full Stack)

```bash
cp .env.example .env
docker compose up --build
```

- **Web Application:** `http://localhost:5173`
- **FastAPI Swagger Docs:** `http://localhost:8000/docs`

### Option 2 — Local Manual Setup

```bash
# Terminal 1 — Backend (Python 3.11)
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend (Node.js 20+)
cd frontend
npm install
npm run dev
```

---

## Project Context & Portfolio

Developed as a full-stack AI engineering project for **Software Engineering for AI (SE4AI)** and upgraded with client-side WebAssembly `FaceLandmarker` inference, synthetic biometric simulation, and bilingual fleet analytics for portfolio showcase.

- **Author Portfolio:** [Jirachot Pimpalia (`@jirachotpi`)](https://github.com/jirachotpi)
- **Contact:** [jirachot.pim@gmail.com](mailto:jirachot.pim@gmail.com)

---

**Copyright © 2026 Jirachot Pimpalia and the SE4AI project contributors.** The source code is released under the [MIT License](LICENSE).

Face landmark detection uses Google [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache-2.0), which keeps its own license.
