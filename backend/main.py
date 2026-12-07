import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from dotenv import load_dotenv

load_dotenv()

from app.database import db
from app.routers import auth, logs, detection, admin

app = FastAPI(
    title="Driver Drowsiness & Fatigue Detection API",
    description="Real-time MediaPipe FaceMesh + Eye Aspect Ratio (EAR) telemetry, JWT RBAC authentication, and fleet safety analytics.",
    version="2.0.0",
)

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://ai-drowsiness-project.vercel.app",
    FRONTEND_URL,
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(logs.router)
app.include_router(detection.router)
app.include_router(admin.router)


@app.get("/")
async def root():
    return {
        "status": "ok",
        "message": "Drowsiness Detection API Online",
        "version": "2.0.0",
    }


@app.get("/api/health")
async def api_health():
    if db.use_sqlite:
        await db.maybe_recover_mongodb(force=True)
    return {
        "status": "ok",
        "service": "Drowsiness Detection AI API",
        "engine": "MediaPipe FaceMesh + EAR",
        "database": db.mode,
        "version": "2.0.0",
    }


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    is_prod = bool(os.getenv("RENDER", False))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=not is_prod)
