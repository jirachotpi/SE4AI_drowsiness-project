import calendar
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Header

from app.database import db
from app.models.models import LogEntry

router = APIRouter()

MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MONTHS_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]


@router.post("/api/logs")
async def create_log(log: LogEntry):
    log_dict = log.model_dump() if hasattr(log, "model_dump") else log.dict()
    result = await db.logs.insert_one(log_dict)
    return {"message": "Log saved", "id": str(result.inserted_id)}


@router.get("/api/logs")
async def get_logs(user_id: Optional[str] = None):
    query = {}
    if user_id:
        query["user_id"] = user_id

    logs = await db.logs.find(query).sort("timestamp", -1).to_list(None)
    results = []
    for log in logs:
        log["id"] = str(log["_id"])
        del log["_id"]
        results.append(log)
    return results


@router.get("/api/logs/stats")
async def get_stats(
    user_id: str,
    period: str = "7d",
    m: Optional[int] = None,
    y: Optional[int] = None,
    lang: Optional[str] = None,
    accept_language: Optional[str] = Header(default="en"),
):
    is_th = (lang == "th") or (
        lang is None
        and isinstance(accept_language, str)
        and accept_language.lower().startswith("th")
    )
    now = datetime.utcnow() + timedelta(hours=7)
    stats = {}

    target_year = y if y else now.year
    target_month = m if m else now.month

    if period == "7d":
        start_date = now - timedelta(days=6)
        for i in range(6, -1, -1):
            day_str = (now - timedelta(days=i)).strftime("%d/%m")
            stats[day_str] = {"date": day_str, "drowsy": 0, "deep_sleep": 0, "staring": 0}

        query = {"user_id": user_id, "timestamp": {"$gte": start_date}}
        logs = await db.logs.find(query).to_list(None)
        for log in logs:
            key = log["timestamp"].strftime("%d/%m")
            if key in stats:
                ev = log.get("event_type")
                if ev == "drowsy":
                    stats[key]["drowsy"] += 1
                elif ev == "deep_sleep":
                    stats[key]["deep_sleep"] += 1
                elif ev == "staring":
                    stats[key]["staring"] += 1

    elif period == "month":
        num_days = calendar.monthrange(target_year, target_month)[1]
        start_date = datetime(target_year, target_month, 1)
        end_date = (
            datetime(target_year + 1, 1, 1)
            if target_month == 12
            else datetime(target_year, target_month + 1, 1)
        )

        for d in range(1, num_days + 1):
            day_str = f"{d:02d}/{target_month:02d}"
            stats[day_str] = {"date": day_str, "drowsy": 0, "deep_sleep": 0, "staring": 0}

        query = {"user_id": user_id, "timestamp": {"$gte": start_date, "$lt": end_date}}
        logs = await db.logs.find(query).to_list(None)
        for log in logs:
            key = log["timestamp"].strftime("%d/%m")
            if key in stats:
                ev = log.get("event_type")
                if ev == "drowsy":
                    stats[key]["drowsy"] += 1
                elif ev == "deep_sleep":
                    stats[key]["deep_sleep"] += 1
                elif ev == "staring":
                    stats[key]["staring"] += 1

    elif period == "year":
        start_date = datetime(target_year, 1, 1)
        end_date = datetime(target_year + 1, 1, 1)
        month_names = MONTHS_TH if is_th else MONTHS_EN
        for i in range(1, 13):
            stats[i] = {
                "date": month_names[i - 1],
                "month_index": i,
                "drowsy": 0,
                "deep_sleep": 0,
                "staring": 0,
            }

        query = {"user_id": user_id, "timestamp": {"$gte": start_date, "$lt": end_date}}
        logs = await db.logs.find(query).to_list(None)
        for log in logs:
            m_idx = log["timestamp"].month
            if m_idx in stats:
                ev = log.get("event_type")
                if ev == "drowsy":
                    stats[m_idx]["drowsy"] += 1
                elif ev == "deep_sleep":
                    stats[m_idx]["deep_sleep"] += 1
                elif ev == "staring":
                    stats[m_idx]["staring"] += 1

    return list(stats.values())
