from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from database import db
from auth import get_current_user
import uuid
from datetime import datetime, timezone

social_router = APIRouter(tags=["social"])


class ReportRequest(BaseModel):
    reason: str


class MessageRequest(BaseModel):
    content: str


@social_router.get("/browse")
async def browse_profiles(current_user: dict = Depends(get_current_user)):
    if current_user.get("gender") != "female":
        raise HTTPException(status_code=403, detail="Only women can browse profiles")
    if not current_user.get("is_verified_location"):
        raise HTTPException(status_code=403, detail="Please verify your location first")

    location_domain = current_user.get("location_domain")
    location_type = current_user.get("location_type")
    location_name = current_user.get("location_name")

    query = {
        "gender": "male",
        "setup_step": "complete",
        "is_active": True,
        "is_shadow_banned": {"$ne": True},
    }

    if location_domain:
        query["location_domain"] = location_domain
    elif location_type == "gym" and location_name:
        query["location_type"] = "gym"
        query["location_name"] = location_name
    elif location_type:
        query["location_type"] = location_type

    liked = await db.likes.find(
        {"from_user_id": current_user["id"]}, {"_id": 0}
    ).to_list(1000)
    liked_ids = [l["to_user_id"] for l in liked]
    if liked_ids:
        query["id"] = {"$nin": liked_ids}

    EXCLUDE = {"_id": 0, "hashed_password": 0, "location_email": 0, "geo_lat": 0, "geo_lng": 0, "reported_count": 0}
    profiles = await db.users.find(query, EXCLUDE).to_list(50)
    return profiles


@social_router.post("/like/{user_id}")
async def like_user(user_id: str, current_user: dict = Depends(get_current_user)):
    if current_user.get("gender") != "female":
        raise HTTPException(status_code=403, detail="Only women can like profiles")
    if current_user["id"] == user_id:
        raise HTTPException(status_code=400, detail="Cannot like yourself")

    target = await db.users.find_one({"id": user_id, "gender": "male"}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="Profile not found")

    existing = await db.likes.find_one(
        {"from_user_id": current_user["id"], "to_user_id": user_id}, {"_id": 0}
    )
    if existing:
        raise HTTPException(status_code=400, detail="Already liked")

    like_doc = {
        "id": str(uuid.uuid4()),
        "from_user_id": current_user["id"],
        "to_user_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.likes.insert_one(like_doc)

    existing_match = await db.matches.find_one(
        {"woman_id": current_user["id"], "man_id": user_id}, {"_id": 0}
    )
    if not existing_match:
        match_doc = {
            "id": str(uuid.uuid4()),
            "woman_id": current_user["id"],
            "man_id": user_id,
            "woman_name": current_user.get("name"),
            "man_name": target.get("name"),
            "woman_photo": (current_user.get("profile_photos") or [""])[0],
            "man_photo": (target.get("profile_photos") or [""])[0],
            "status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "last_message": None,
            "last_message_at": None,
        }
        await db.matches.insert_one(match_doc)
        return {"message": "Liked! Waiting for his response.", "match_id": match_doc["id"]}

    return {"message": "Already matched"}


@social_router.delete("/like/{user_id}")
async def unlike_user(user_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.likes.delete_one(
        {"from_user_id": current_user["id"], "to_user_id": user_id}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Like not found")

    await db.matches.update_one(
        {"woman_id": current_user["id"], "man_id": user_id},
        {"$set": {"status": "withdrawn"}},
    )
    return {"message": "Like withdrawn"}


@social_router.get("/matches")
async def get_matches(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    gender = current_user.get("gender")

    if gender == "female":
        query = {"woman_id": user_id, "status": {"$in": ["pending", "active"]}}
    else:
        query = {"man_id": user_id, "status": {"$in": ["pending", "active"]}}

    matches = await db.matches.find(query, {"_id": 0}).to_list(100)
    return matches


@social_router.post("/match/{match_id}/accept")
async def accept_match(match_id: str, current_user: dict = Depends(get_current_user)):
    if current_user.get("gender") != "male":
        raise HTTPException(status_code=403, detail="Only men can accept matches")

    match = await db.matches.find_one(
        {"id": match_id, "man_id": current_user["id"]}, {"_id": 0}
    )
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    await db.matches.update_one({"id": match_id}, {"$set": {"status": "active"}})
    return {"message": "Match accepted! Chat is now open."}


@social_router.post("/match/{match_id}/decline")
async def decline_match(match_id: str, current_user: dict = Depends(get_current_user)):
    match = await db.matches.find_one({"id": match_id}, {"_id": 0})
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    if match["woman_id"] != current_user["id"] and match["man_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your match")

    await db.matches.update_one({"id": match_id}, {"$set": {"status": "declined"}})
    return {"message": "Match declined"}


@social_router.post("/match/{match_id}/unmatch")
async def unmatch(match_id: str, current_user: dict = Depends(get_current_user)):
    match = await db.matches.find_one({"id": match_id}, {"_id": 0})
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    if match["woman_id"] != current_user["id"] and match["man_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your match")

    await db.matches.update_one({"id": match_id}, {"$set": {"status": "unmatched"}})
    return {"message": "Unmatched"}


@social_router.get("/waiting-stats")
async def get_waiting_stats(current_user: dict = Depends(get_current_user)):
    if current_user.get("gender") != "male":
        raise HTTPException(status_code=403, detail="Only for men")

    location_domain = current_user.get("location_domain")
    location_type = current_user.get("location_type")
    location_name = current_user.get("location_name")

    women_query = {"gender": "female", "setup_step": "complete", "is_active": True}
    if location_domain:
        women_query["location_domain"] = location_domain
    elif location_type == "gym" and location_name:
        women_query["location_type"] = "gym"
        women_query["location_name"] = location_name
    elif location_type:
        women_query["location_type"] = location_type

    women_count = await db.users.count_documents(women_query)
    pending_count = await db.matches.count_documents(
        {"man_id": current_user["id"], "status": "pending"}
    )
    active_count = await db.matches.count_documents(
        {"man_id": current_user["id"], "status": "active"}
    )

    return {
        "profile_live": current_user.get("setup_step") == "complete",
        "women_at_location": women_count,
        "pending_matches": pending_count,
        "active_matches": active_count,
        "location_type": location_type,
        "location_name": location_name,
    }


@social_router.get("/chat/{match_id}")
async def get_messages(match_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    match = await db.matches.find_one({"id": match_id}, {"_id": 0})
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    if match["woman_id"] != user_id and match["man_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not your match")

    messages = await db.messages.find(
        {"match_id": match_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(200)

    return {"match": match, "messages": messages}


@social_router.post("/chat/{match_id}")
async def send_message(match_id: str, req: MessageRequest, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    gender = current_user.get("gender")

    match = await db.matches.find_one({"id": match_id, "status": "active"}, {"_id": 0})
    if not match:
        raise HTTPException(status_code=404, detail="Match not found or not yet active")
    if match["woman_id"] != user_id and match["man_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not your match")

    if gender == "male":
        first_message = await db.messages.find_one(
            {"match_id": match_id, "sender_id": match["woman_id"]}, {"_id": 0}
        )
        if not first_message:
            raise HTTPException(status_code=403, detail="Please wait for her to message first")

    if not req.content.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    msg_doc = {
        "id": str(uuid.uuid4()),
        "match_id": match_id,
        "sender_id": user_id,
        "sender_name": current_user.get("name"),
        "content": req.content.strip(),
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.messages.insert_one(msg_doc)

    await db.matches.update_one(
        {"id": match_id},
        {"$set": {"last_message": req.content[:60], "last_message_at": msg_doc["created_at"]}},
    )
    return {k: v for k, v in msg_doc.items() if k != "_id"}


@social_router.post("/report/{user_id}")
async def report_user(user_id: str, req: ReportRequest, current_user: dict = Depends(get_current_user)):
    report_doc = {
        "id": str(uuid.uuid4()),
        "reporter_id": current_user["id"],
        "reported_id": user_id,
        "reason": req.reason,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.reports.insert_one(report_doc)
    await db.users.update_one({"id": user_id}, {"$inc": {"reported_count": 1}})

    target = await db.users.find_one({"id": user_id}, {"_id": 0})
    if target and target.get("reported_count", 0) >= 3:
        await db.users.update_one({"id": user_id}, {"$set": {"is_shadow_banned": True}})

    return {"message": "Report submitted. Thank you for keeping Often safe."}
