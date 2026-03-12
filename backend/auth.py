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
import asyncio
import resend
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).parent / '.env')

auth_router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = os.environ.get("JWT_SECRET", "often-app-secret-2024")
ALGORITHM = "HS256"
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")

if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY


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


async def send_otp_email(email: str, otp: str) -> bool:
    """Send OTP email via Resend. Returns True if sent, False if failed."""
    if not RESEND_API_KEY:
        print(f"[DEV] No Resend key — Email OTP for {email}: {otp}")
        return False

    html = f"""
<div style="font-family:Inter,Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:0;background:#ffffff;">
  <div style="background:#F8F6F2;padding:40px 32px;border-radius:16px;">
    <p style="margin:0 0 4px 0;font-size:12px;font-weight:700;letter-spacing:0.2em;color:#E99693;text-transform:uppercase;">Often</p>
    <h2 style="margin:0 0 8px 0;font-size:26px;font-weight:800;color:#2A3651;line-height:1.2;">Your verification code</h2>
    <p style="margin:0 0 32px 0;font-size:15px;color:#5B5E6E;">Enter this code to continue. It expires in 10 minutes.</p>
    <div style="background:#ffffff;border-radius:12px;padding:28px;text-align:center;margin-bottom:28px;box-shadow:0 2px 12px rgba(0,0,0,0.06);">
      <span style="font-size:44px;font-weight:800;letter-spacing:0.4em;color:#2A3651;font-family:monospace;">{otp}</span>
    </div>
    <p style="margin:0 0 24px 0;font-size:13px;color:#9098A8;text-align:center;">If you didn't request this, you can safely ignore this email.</p>
    <div style="border-top:1px solid #E0DEDC;padding-top:20px;text-align:center;">
      <span style="font-size:13px;font-weight:600;color:#E99693;">Often — Mutual intent. Verified.</span>
    </div>
  </div>
</div>
"""
    try:
        params = {
            "from": f"Often <{SENDER_EMAIL}>",
            "to": [email],
            "subject": f"{otp} — Your Often verification code",
            "html": html,
        }
        result = await asyncio.to_thread(resend.Emails.send, params)
        print(f"[INFO] OTP email sent to {email}, id={result.get('id') if result else 'unknown'}")
        return True
    except Exception as e:
        print(f"[ERROR] Resend email failed for {email}: {e}")
        return False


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
        "place_id": None,
        "place_address": None,
        "place_lat": None,
        "place_lng": None,
        "reported_count": 0,
        "is_shadow_banned": False,
        "created_at": datetime.now(timezone.utc),
    }
    await db.users.insert_one(user_doc)

    token = create_token(user_id)
    user_doc["created_at"] = user_doc["created_at"].isoformat()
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
    u = safe_user(user)
    if isinstance(u.get("created_at"), datetime):
        u["created_at"] = u["created_at"].isoformat()
    return {"token": token, "user": u}


@auth_router.post("/send-otp")
async def send_otp(req: OTPRequest):
    key = req.phone or req.email
    if not key:
        raise HTTPException(status_code=400, detail="Phone or email required")

    if req.email:
        key = key.lower().strip()

    otp = str(random.randint(100000, 999999))
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)

    await db.otps.delete_many({"key": key})
    await db.otps.insert_one({
        "id": str(uuid.uuid4()),
        "key": key,
        "otp": otp,
        "expires_at": expires_at,
    })

    if req.email:
        sent = await send_otp_email(key, otp)
        if sent:
            return {"message": "Verification code sent to your email"}
        else:
            # Fallback: return OTP in response if email failed
            return {"message": "OTP generated (email delivery unavailable)", "dev_otp": otp}
    else:
        # Phone: always show code prominently (no SMS in MVP)
        print(f"[DEV] Phone OTP for {key}: {otp}")
        return {"message": "Your verification code", "dev_otp": otp}


@auth_router.post("/verify-otp")
async def verify_otp(req: OTPVerifyRequest):
    key = req.phone or req.email
    if not key:
        raise HTTPException(status_code=400, detail="Phone or email required")

    if req.email:
        key = key.lower().strip()

    record = await db.otps.find_one({"key": key}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=400, detail="OTP not found. Please request a new one.")
    if record["otp"] != req.otp:
        raise HTTPException(status_code=400, detail="Invalid code. Please try again.")

    expires_at = record["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Code expired. Please request a new one.")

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
        u = safe_user(user)
        if isinstance(u.get("created_at"), datetime):
            u["created_at"] = u["created_at"].isoformat()
        return {"token": token, "user": u}
    return {"message": "OTP verified"}


@auth_router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    u = safe_user(current_user)
    if isinstance(u.get("created_at"), datetime):
        u["created_at"] = u["created_at"].isoformat()
    return u
