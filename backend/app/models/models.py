from datetime import datetime, timedelta
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


def get_thai_time():
    return datetime.utcnow() + timedelta(hours=7)


class UserRegister(BaseModel):
    username: str = Field(..., min_length=3)
    email: EmailStr
    password: str = Field(..., min_length=6)
    department: Optional[str] = ""
    phone: Optional[str] = ""
    age: Optional[int] = None
    gender: Optional[str] = ""


class UserLogin(BaseModel):
    username: str
    password: str


class LogEntry(BaseModel):
    user_id: str
    event_type: str
    ear_value: float
    duration_ms: int = 0
    timestamp: datetime = Field(default_factory=get_thai_time)
