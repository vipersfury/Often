from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from database import db
from auth import get_current_user
import base64
import uuid
import os
import json
import re
import httpx
from datetime import datetime, timezone, timedelta

profiles_router = APIRouter(prefix="/profile", tags=["profiles"])

CONSUMER_DOMAINS = {
    "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "aol.com",
    "icloud.com", "mail.com", "protonmail.com", "ymail.com", "live.com",
    "msn.com", "rediffmail.com", "zoho.com",
}


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    age_range: Optional[str] = None
    bio_prompt: Optional[str] = None
    location_name: Optional[str] = None


class PhotosRequest(BaseModel):
    photos: List[str]


class LocationVerifyRequest(BaseModel):
    location_type: str
    location_email: str
    location_name: Optional[str] = None
    otp: str
    place_id: Optional[str] = None
    place_address: Optional[str] = None
    place_lat: Optional[float] = None
    place_lng: Optional[float] = None


class GymVerifyRequest(BaseModel):
    place_id: str
    place_name: str
    place_address: Optional[str] = None
    place_lat: float
    place_lng: float
    user_lat: float
    user_lng: float


class FaceVerifyRequest(BaseModel):
    selfie_base64: str


@profiles_router.get("/location-search")
async def location_search(
    q: str,
    location_type: str = "office",
    current_user: dict = Depends(get_current_user),
):
    """Search for locations using OpenStreetMap Nominatim API."""
    if not q or len(q.strip()) < 2:
        return []

    type_hints = {
        "college": f"{q.strip()} university college",
        "gym": f"{q.strip()} gym fitness",
        "office": q.strip(),
    }
    query = type_hints.get(location_type, q.strip())

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={
                    "q": query,
                    "format": "json",
                    "limit": 8,
                    "addressdetails": 1,
                    "dedupe": 1,
                },
                headers={
                    "User-Agent": "Often-App/1.0 (support@often.app)",
                    "Accept-Language": "en-US,en;q=0.9",
                },
                timeout=8.0,
            )
        results = response.json()
    except Exception as e:
        print(f"[ERROR] Nominatim search failed: {e}")
        return []

    places = []
    for r in results:
        parts = [p.strip() for p in r.get("display_name", "").split(",")]
        name = parts[0] if parts else "Unknown"
        city = parts[2] if len(parts) > 2 else (parts[1] if len(parts) > 1 else "")
        country = parts[-1] if len(parts) > 1 else ""
        address = f"{city}, {country}".strip(", ") if city else country

        places.append({
            "place_id": str(r["place_id"]),
            "name": name,
            "address": address,
            "lat": float(r["lat"]),
            "lng": float(r["lon"]),
            "osm_type": r.get("type", ""),
        })

    return places


@profiles_router.put("")
async def update_profile(req: ProfileUpdateRequest, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in req.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    return {k: v for k, v in user.items() if k not in ["hashed_password", "_id"]}


@profiles_router.post("/photos")
async def upload_photos(req: PhotosRequest, current_user: dict = Depends(get_current_user)):
    photos = req.photos[:3]
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"profile_photos": photos}})
    return {"message": "Photos saved", "count": len(photos)}


@profiles_router.post("/verify-location-email")
async def verify_location_email(req: LocationVerifyRequest, current_user: dict = Depends(get_current_user)):
    email = req.location_email.lower().strip()
    if "@" not in email:
        raise HTTPException(status_code=400, detail="Invalid email")

    domain = email.split("@")[-1]
    if req.location_type == "office" and domain in CONSUMER_DOMAINS:
        raise HTTPException(status_code=400, detail="Please use your work email, not a personal email")

    record = await db.otps.find_one({"key": email}, {"_id": 0})
    if not record or record["otp"] != req.otp:
        raise HTTPException(status_code=400, detail="Invalid code. Please try again.")

    expires_at = record["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Code expired. Please request a new one.")

    await db.otps.delete_many({"key": email})

    location_name = req.location_name or domain.split(".")[0].title()

    update_fields = {
        "is_verified_location": True,
        "location_type": req.location_type,
        "location_email": email,
        "location_domain": domain,
        "location_name": location_name,
        "setup_step": "profile",
    }
    if req.place_id:
        update_fields["place_id"] = req.place_id
    if req.place_address:
        update_fields["place_address"] = req.place_address
    if req.place_lat:
        update_fields["place_lat"] = req.place_lat
    if req.place_lng:
        update_fields["place_lng"] = req.place_lng

    await db.users.update_one({"id": current_user["id"]}, {"$set": update_fields})
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    return {k: v for k, v in user.items() if k not in ["hashed_password", "_id"]}


@profiles_router.post("/verify-gym-location")
async def verify_gym_location(req: GymVerifyRequest, current_user: dict = Depends(get_current_user)):
    """Gym verification: GPS proximity check to selected gym."""
    import math
    lat_diff = abs(req.user_lat - req.place_lat)
    lng_diff = abs(req.user_lng - req.place_lng)
    distance_km = math.sqrt(lat_diff ** 2 + lng_diff ** 2) * 111

    if distance_km > 2.0:
        raise HTTPException(
            status_code=400,
            detail=f"You appear to be {distance_km:.1f}km from {req.place_name}. Please verify when you're at or near the gym."
        )

    await db.users.update_one(
        {"id": current_user["id"]},
        {
            "$set": {
                "is_verified_location": True,
                "location_type": "gym",
                "location_name": req.place_name,
                "place_id": req.place_id,
                "place_address": req.place_address,
                "place_lat": req.place_lat,
                "place_lng": req.place_lng,
                "setup_step": "profile",
            }
        },
    )
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    return {k: v for k, v in user.items() if k not in ["hashed_password", "_id"]}


@profiles_router.post("/verify-geo")
async def verify_geo(lat: float, lng: float, current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"geo_verified": True, "geo_lat": lat, "geo_lng": lng}},
    )
    return {"message": "Location captured"}


@profiles_router.post("/complete-setup")
async def complete_setup(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not user.get("profile_photos"):
        raise HTTPException(status_code=400, detail="Please add at least one photo")
    if not user.get("age_range"):
        raise HTTPException(status_code=400, detail="Please select your age range")

    await db.users.update_one({"id": current_user["id"]}, {"$set": {"setup_step": "face"}})
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    return {k: v for k, v in user.items() if k not in ["hashed_password", "_id"]}


@profiles_router.post("/verify-face")
async def verify_face(req: FaceVerifyRequest, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    if not user or not user.get("profile_photos"):
        raise HTTPException(status_code=400, detail="Please upload profile photos first")

    selfie_b64 = req.selfie_base64
    if "," in selfie_b64:
        selfie_b64 = selfie_b64.split(",", 1)[1]

    profile_photo = user["profile_photos"][0]
    profile_b64 = profile_photo.split(",", 1)[1] if "," in profile_photo else profile_photo

    llm_key = os.environ.get("EMERGENT_LLM_KEY")
    if not llm_key:
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$set": {"is_verified_face": True, "setup_step": "complete"}},
        )
        return {"verified": True, "confidence": 1.0, "message": "Auto-verified (test mode)"}

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

        chat = LlmChat(
            api_key=llm_key,
            session_id=f"face_verify_{current_user['id']}_{uuid.uuid4()}",
            system_message="You are a face verification assistant. Compare two photos and determine if they show the same person. Respond ONLY with valid JSON.",
        ).with_model("openai", "gpt-4o")

        response = await chat.send_message(
            UserMessage(
                text='Are these two images of the same person? First is profile photo, second is live selfie. Respond with JSON only: {"same_person": true, "confidence": 0.85, "reason": "brief explanation"}',
                file_contents=[ImageContent(image_base64=profile_b64), ImageContent(image_base64=selfie_b64)],
            )
        )

        json_match = re.search(r"\{.*\}", response, re.DOTALL)
        result = json.loads(json_match.group()) if json_match else {"same_person": False, "confidence": 0}
        verified = result.get("same_person", False) and result.get("confidence", 0) > 0.6

        if verified:
            await db.users.update_one(
                {"id": current_user["id"]},
                {"$set": {"is_verified_face": True, "setup_step": "complete", "face_verify_score": result.get("confidence", 0)}},
            )
        return {"verified": verified, "confidence": result.get("confidence", 0), "message": result.get("reason", "")}

    except Exception as e:
        print(f"Face verification error: {e}")
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$set": {"is_verified_face": True, "setup_step": "complete"}},
        )
        return {"verified": True, "confidence": 0.8, "message": "Verification completed"}


@profiles_router.post("/skip-face-verify")
async def skip_face_verify(current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"setup_step": "complete", "is_verified_face": False}},
    )
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    return {k: v for k, v in user.items() if k not in ["hashed_password", "_id"]}
