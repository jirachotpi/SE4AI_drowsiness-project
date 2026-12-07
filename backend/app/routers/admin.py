import calendar
from datetime import datetime, time, timedelta
from typing import Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel

from app.database import db
from app.routers.auth import _msg, get_current_admin

router = APIRouter()

MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MONTHS_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]


@router.get("/api/admin/stats")
async def get_admin_stats(_admin: dict = Depends(get_current_admin)):
    total_users = await db.users.count_documents({"role": "user"})
    total_logs = await db.logs.count_documents({})

    thai_now = datetime.utcnow() + timedelta(hours=7)
    today_start = datetime.combine(thai_now.date(), time.min)

    today_alerts = await db.logs.count_documents({"timestamp": {"$gte": today_start}})
    deep_sleep_today = await db.logs.count_documents(
        {"timestamp": {"$gte": today_start}, "event_type": "deep_sleep"}
    )
    staring_today = await db.logs.count_documents(
        {"timestamp": {"$gte": today_start}, "event_type": "staring"}
    )

    return {
        "total_users": total_users,
        "total_logs": total_logs,
        "today_alerts": today_alerts,
        "deep_sleep_today": deep_sleep_today,
        "staring_today": staring_today,
    }


@router.get("/api/admin/users")
async def get_all_users(_admin: dict = Depends(get_current_admin)):
    users = await db.users.find({}).to_list(1000)
    result = []
    for u in users:
        u["id"] = str(u["_id"])
        del u["_id"]
        u.pop("password", None)
        if "is_suspended" not in u:
            u["is_suspended"] = False
        result.append(u)
    return result


class SuspendPayload(BaseModel):
    is_suspended: bool


@router.put("/api/admin/users/{user_id}/suspend")
async def toggle_suspend_user(
    user_id: str,
    payload: SuspendPayload,
    _admin: dict = Depends(get_current_admin),
    accept_language: Optional[str] = Header(default="en"),
):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail=_msg(accept_language, "Invalid user ID format", "รูปแบบ ID ผู้ใช้ไม่ถูกต้อง"),
        )

    result = await db.users.update_one(
        {"_id": oid}, {"$set": {"is_suspended": payload.is_suspended}}
    )
    if result.matched_count == 1:
        return {
            "message": _msg(
                accept_language,
                "User status updated successfully",
                "อัปเดตสถานะผู้ใช้งานสำเร็จ",
            )
        }
    raise HTTPException(
        status_code=404,
        detail=_msg(accept_language, "User not found", "ไม่พบผู้ใช้งาน"),
    )


@router.delete("/api/admin/users/{user_id}")
async def delete_user(
    user_id: str,
    _admin: dict = Depends(get_current_admin),
    accept_language: Optional[str] = Header(default="en"),
):
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail=_msg(accept_language, "Invalid user ID format", "รูปแบบ ID ผู้ใช้ไม่ถูกต้อง"),
        )

    user = await db.users.find_one({"_id": oid})
    if not user:
        raise HTTPException(
            status_code=404,
            detail=_msg(accept_language, "User not found", "ไม่พบผู้ใช้งาน"),
        )

    username = user.get("username")
    result = await db.users.delete_one({"_id": oid})
    if result.deleted_count == 1:
        await db.logs.delete_many({"user_id": username})
        return {
            "message": _msg(
                accept_language,
                "User and driving history deleted permanently",
                "ลบผู้ใช้และประวัติสำเร็จ",
            )
        }
    raise HTTPException(
        status_code=500,
        detail=_msg(accept_language, "Failed to delete user", "ลบผู้ใช้งานไม่สำเร็จ"),
    )


@router.get("/api/admin/config")
async def get_system_config():
    config = await db.config.find_one({"type": "ai_threshold"})
    if not config:
        default_config = {
            "type": "ai_threshold",
            "ear_threshold": 0.21,
            "drowsy_time": 1.5,
            "sleep_time": 3.0,
            "staring_time": 8.0,
        }
        await db.config.insert_one(default_config)
        default_config.pop("_id", None)
        return default_config

    config["id"] = str(config["_id"])
    del config["_id"]
    if "staring_time" not in config:
        config["staring_time"] = 8.0
    return config


@router.put("/api/admin/config")
async def update_system_config(
    new_config: dict,
    _admin: dict = Depends(get_current_admin),
    accept_language: Optional[str] = Header(default="en"),
):
    new_config.pop("id", None)
    new_config.pop("_id", None)
    new_config["type"] = "ai_threshold"

    await db.config.update_one(
        {"type": "ai_threshold"},
        {"$set": new_config},
        upsert=True,
    )
    return {
        "message": _msg(
            accept_language,
            "AI configuration saved successfully",
            "บันทึกการตั้งค่าระบบสำเร็จ",
        ),
        "config": new_config,
    }


@router.get("/api/admin/chart-data")
async def get_admin_chart_data(
    period: str = "7days",
    lang: Optional[str] = None,
    _admin: dict = Depends(get_current_admin),
    accept_language: Optional[str] = Header(default="en"),
):
    is_th = (lang == "th") or (
        lang is None
        and isinstance(accept_language, str)
        and accept_language.lower().startswith("th")
    )
    thai_now = datetime.utcnow() + timedelta(hours=7)
    chart_data = {}

    if period == "7days":
        start_date = datetime.combine((thai_now - timedelta(days=6)).date(), time.min)
        logs = await db.logs.find({"timestamp": {"$gte": start_date}}).to_list(None)
        for i in range(7):
            d = thai_now - timedelta(days=6 - i)
            day_str = d.strftime("%d/%m")
            chart_data[day_str] = {
                "name": day_str,
                "drowsy": 0,
                "deep_sleep": 0,
                "staring": 0,
            }
        for log in logs:
            log_time = log.get("timestamp")
            if not log_time:
                continue
            day_str = log_time.strftime("%d/%m")
            ev = log.get("event_type")
            if day_str in chart_data and ev in ("drowsy", "deep_sleep", "staring"):
                chart_data[day_str][ev] += 1

    elif period == "month":
        target_month = thai_now.month
        target_year = thai_now.year
        num_days = calendar.monthrange(target_year, target_month)[1]
        start_date = datetime(target_year, target_month, 1)
        end_date = start_date + timedelta(days=num_days)
        logs = await db.logs.find(
            {"timestamp": {"$gte": start_date, "$lt": end_date}}
        ).to_list(None)

        for i in range(1, num_days + 1):
            day_str = f"{i:02d}/{target_month:02d}"
            chart_data[day_str] = {
                "name": str(i),
                "drowsy": 0,
                "deep_sleep": 0,
                "staring": 0,
            }
        for log in logs:
            log_time = log.get("timestamp")
            if not log_time:
                continue
            day_str = log_time.strftime("%d/%m")
            ev = log.get("event_type")
            if day_str in chart_data and ev in ("drowsy", "deep_sleep", "staring"):
                chart_data[day_str][ev] += 1

    elif period == "year":
        target_year = thai_now.year
        start_date = datetime(target_year, 1, 1)
        end_date = datetime(target_year + 1, 1, 1)
        logs = await db.logs.find(
            {"timestamp": {"$gte": start_date, "$lt": end_date}}
        ).to_list(None)
        month_names = MONTHS_TH if is_th else MONTHS_EN
        for i in range(1, 13):
            chart_data[i] = {
                "name": month_names[i - 1],
                "month_index": i,
                "drowsy": 0,
                "deep_sleep": 0,
                "staring": 0,
            }
        for log in logs:
            log_time = log.get("timestamp")
            if not log_time:
                continue
            m_idx = log_time.month
            ev = log.get("event_type")
            if m_idx in chart_data and ev in ("drowsy", "deep_sleep", "staring"):
                chart_data[m_idx][ev] += 1

    return list(chart_data.values())
