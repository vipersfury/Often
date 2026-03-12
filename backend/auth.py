from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from database import db
import uuid
import os
import random

auth_router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = os.environ.get("JWT_SECRET", "often-app-secret-2024")
ALGORITHM = "HS256"


class SignupRequest(BaseModel):
    name: str
    gender: str
    email: Optional[str] = None
    phone: Optional[str] = None
    password: Optional[str] = None


class LoginRequest(BaseModel):
    email: Optional[str] = None
    phone: Optional[str] = None
    password: Optional[str] = None


class OTPRequest(BaseModel):
    phone: Optional[str] = None
    email: Optional[str] = None


class OTPVerifyRequest(BaseModel):
    phone: Optional[str] = None
    email: Optional[str] = None
    otp: str


def create_token(user_id: str) -> str:
    exp = datetime.now(timezone.utc) + timedelta(days=30)
    return jwt.encode({"sub": user_id, "exp": exp}, SECRET_KEY, algorithm=ALGORITHM)


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


def safe_user(user: dict) -> dict:
    return {k: v for k, v in user.items() if k not in ["hashed_password", "_id"]}


@auth_router.post("/signup")
async def signup(req: SignupRequest):
    if req.email:
        existing = await db.users.find_one({"email": req.email.lower()}, {"_id": 0})
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
    if req.phone:
        existing = await db.users.find_one({"phone": req.phone}, {"_id": 0})
        if existing:
            raise HTTPException(status_code=400, detail="Phone already registered")

    if not req.email and not req.phone:
        raise HTTPException(status_code=400, detail="Email or phone is required")

    user_id = str(uuid.uuid4())
    hashed_pw = pwd_context.hash(req.password) if req.password else None

    user_doc = {
        "id": user_id,
        "name": req.name.strip(),
        "gender": req.gender,
        "email": req.email.lower() if req.email else None,
        "phone": req.phone,
        "hashed_password": hashed_pw,
        "setup_step": "location",
        "is_verified_location": False,
        "is_verified_face": False,
        "is_verified_email": False,
        "is_active": True,
        "profile_photos": [],
        "bio_prompt": None,
        "age_range": None,
        "location_type": None,
        "location_name": None,
        "location_email": None,
        "location_domain": None,
        "reported_count": 0,
        "is_shadow_banned": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)

    token = create_token(user_id)
    return {"token": token, "user": safe_user(user_doc)}


@auth_router.post("/login")
async def login(req: LoginRequest):
    user = None
    if req.email:
        user = await db.users.find_one({"email": req.email.lower()}, {"_id": 0})
    elif req.phone:
        user = await db.users.find_one({"phone": req.phone}, {"_id": 0})

    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if req.password:
        if not user.get("hashed_password") or not pwd_context.verify(req.password, user["hashed_password"]):
            raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_token(user["id"])
    return {"token": token, "user": safe_user(user)}


@auth_router.post("/send-otp")
async def send_otp(req: OTPRequest):
    key = req.phone or req.email
    if not key:
        raise HTTPException(status_code=400, detail="Phone or email required")

    # Normalize email keys to lowercase for consistent lookup
    if req.email:
        key = key.lower()

    otp = str(random.randint(100000, 999999))
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()

    await db.otps.delete_many({"key": key})
    await db.otps.insert_one({
        "id": str(uuid.uuid4()),
        "key": key,
        "otp": otp,
        "expires_at": expires_at,
    })

    print(f"[DEV] OTP for {key}: {otp}")
    return {"message": "OTP sent", "dev_otp": otp}


@auth_router.post("/verify-otp")
async def verify_otp(req: OTPVerifyRequest):
    key = req.phone or req.email
    if not key:
        raise HTTPException(status_code=400, detail="Phone or email required")

    record = await db.otps.find_one({"key": key}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=400, detail="OTP not found. Please request a new one.")
    if record["otp"] != req.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    if datetime.fromisoformat(record["expires_at"]) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="OTP expired")

    await db.otps.delete_many({"key": key})

    user = None
    if req.email:
        await db.users.update_one({"email": req.email.lower()}, {"$set": {"is_verified_email": True}})
        user = await db.users.find_one({"email": req.email.lower()}, {"_id": 0})
    elif req.phone:
        await db.users.update_one({"phone": req.phone}, {"$set": {"is_verified_phone": True}})
        user = await db.users.find_one({"phone": req.phone}, {"_id": 0})

    if user:
        token = create_token(user["id"])
        return {"token": token, "user": safe_user(user)}
    return {"message": "OTP verified"}


@auth_router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return safe_user(current_user)
