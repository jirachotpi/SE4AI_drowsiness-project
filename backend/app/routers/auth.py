import os
from datetime import datetime, timedelta
from typing import Optional
import jwt
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.security import OAuth2PasswordBearer
from passlib.context import CryptContext
from pydantic import BaseModel

from app.database import db
from app.models.models import UserLogin, UserRegister

load_dotenv()

router = APIRouter()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = os.getenv("SECRET_KEY", "fallback-secret-key-for-local-dev-32b")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 1440))

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/login")


def _msg(accept_language: Optional[str], en: str, th: str) -> str:
    if isinstance(accept_language, str) and accept_language.lower().startswith("th"):
        return th
    return en


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    accept_language: Optional[str] = Header(default="en"),
):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(
                status_code=401,
                detail=_msg(accept_language, "Invalid authentication token", "Token ไม่ถูกต้อง"),
            )
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=401,
            detail=_msg(
                accept_language,
                "Session expired. Please sign in again.",
                "Token หมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่",
            ),
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=401,
            detail=_msg(accept_language, "Authentication failed", "ยืนยันตัวตนไม่สำเร็จ"),
        )

    user = await db.users.find_one({"username": username})
    if user is None:
        raise HTTPException(
            status_code=401,
            detail=_msg(accept_language, "User account not found", "ไม่พบผู้ใช้งานนี้ในระบบ"),
        )
    if user.get("is_suspended") is True:
        raise HTTPException(
            status_code=403,
            detail=_msg(
                accept_language,
                "Account suspended. Please contact an administrator.",
                "บัญชีของคุณถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ",
            ),
        )
    return user


async def get_current_admin(
    current_user: dict = Depends(get_current_user),
    accept_language: Optional[str] = Header(default="en"),
):
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail=_msg(
                accept_language,
                "Administrator privileges required",
                "ต้องใช้สิทธิ์ผู้ดูแลระบบเท่านั้น",
            ),
        )
    return current_user


class UserUpdateModel(BaseModel):
    username: str
    email: Optional[str] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None


@router.post("/api/register")
async def register(
    user: UserRegister,
    accept_language: Optional[str] = Header(default="en"),
):
    existing_user = await db.users.find_one({"username": user.username})
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail=_msg(accept_language, "Username is already taken", "ชื่อผู้ใช้นี้มีคนใช้แล้ว"),
        )

    if user.email:
        existing_email = await db.users.find_one({"email": user.email})
        if existing_email:
            raise HTTPException(
                status_code=400,
                detail=_msg(accept_language, "Email is already registered", "อีเมลนี้มีคนใช้แล้ว"),
            )

    hashed_password = pwd_context.hash(user.password)
    new_user = {
        "username": user.username,
        "email": user.email,
        "password": hashed_password,
        "role": "user",
        "is_suspended": False,
        "age": user.age,
        "gender": user.gender,
        "phone": user.phone,
        "department": user.department,
    }
    await db.users.insert_one(new_user)
    return {
        "status": "success",
        "message": _msg(
            accept_language, "Account registered successfully!", "สมัครสมาชิกสำเร็จ!"
        ),
    }


@router.post("/api/login")
async def login(
    user: UserLogin,
    accept_language: Optional[str] = Header(default="en"),
):
    db_user = await db.users.find_one({"username": user.username})
    if not db_user:
        raise HTTPException(
            status_code=400,
            detail=_msg(accept_language, "Invalid username or password", "ไม่พบชื่อผู้ใช้นี้"),
        )

    if db_user.get("is_suspended") is True:
        raise HTTPException(
            status_code=403,
            detail=_msg(
                accept_language,
                "Account suspended. Please contact an administrator.",
                "บัญชีของคุณถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ",
            ),
        )

    if not pwd_context.verify(user.password, db_user["password"]):
        raise HTTPException(
            status_code=400,
            detail=_msg(accept_language, "Invalid username or password", "รหัสผ่านไม่ถูกต้อง"),
        )

    access_token = create_access_token(
        data={"sub": db_user["username"], "role": db_user["role"]}
    )

    return {
        "status": "success",
        "message": _msg(accept_language, "Signed in successfully", "เข้าสู่ระบบสำเร็จ"),
        "username": db_user["username"],
        "role": db_user["role"],
        "access_token": access_token,
        "token_type": "bearer",
    }


@router.get("/api/users/me")
async def get_my_profile(
    current_user: dict = Depends(get_current_user),
    accept_language: Optional[str] = Header(default="en"),
):
    user = await db.users.find_one(
        {"username": current_user["username"]}, {"_id": 0, "password": 0}
    )
    if not user:
        raise HTTPException(
            status_code=404,
            detail=_msg(accept_language, "User profile not found", "ไม่พบข้อมูลผู้ใช้งาน"),
        )
    return user


@router.put("/api/users/me")
async def update_my_profile(
    data: UserUpdateModel,
    current_user: dict = Depends(get_current_user),
    accept_language: Optional[str] = Header(default="en"),
):
    if data.username != current_user["username"]:
        raise HTTPException(
            status_code=403,
            detail=_msg(
                accept_language,
                "Not authorized to modify this account",
                "คุณไม่มีสิทธิ์แก้ไขข้อมูลของบัญชีนี้",
            ),
        )

    user = await db.users.find_one({"username": data.username})
    if not user:
        raise HTTPException(
            status_code=404,
            detail=_msg(accept_language, "User profile not found", "ไม่พบข้อมูลผู้ใช้งาน"),
        )

    update_data = {}

    if data.email and data.email != user.get("email"):
        existing_email = await db.users.find_one({"email": data.email})
        if existing_email:
            raise HTTPException(
                status_code=400,
                detail=_msg(
                    accept_language,
                    "Email is already used by another account",
                    "อีเมลนี้ถูกใช้งานโดยบัญชีอื่นแล้ว",
                ),
            )
        update_data["email"] = data.email

    if data.new_password:
        if not data.current_password:
            raise HTTPException(
                status_code=400,
                detail=_msg(
                    accept_language,
                    "Current password is required",
                    "กรุณากรอกรหัสผ่านปัจจุบัน",
                ),
            )
        if not pwd_context.verify(data.current_password, user.get("password")):
            raise HTTPException(
                status_code=400,
                detail=_msg(
                    accept_language,
                    "Current password is incorrect",
                    "รหัสผ่านปัจจุบันไม่ถูกต้อง",
                ),
            )
        update_data["password"] = pwd_context.hash(data.new_password)

    if data.age is not None:
        update_data["age"] = data.age
    if data.gender is not None:
        update_data["gender"] = data.gender
    if data.phone is not None:
        update_data["phone"] = data.phone
    if data.department is not None:
        update_data["department"] = data.department

    if update_data:
        await db.users.update_one({"username": data.username}, {"$set": update_data})
        return {
            "message": _msg(
                accept_language,
                "Profile updated successfully",
                "อัปเดตข้อมูลสำเร็จเรียบร้อย",
            )
        }

    raise HTTPException(
        status_code=400,
        detail=_msg(accept_language, "No changes to save", "ไม่มีข้อมูลให้อัปเดต"),
    )
