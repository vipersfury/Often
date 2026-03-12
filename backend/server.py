from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pathlib import Path
import os
import logging

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from database import db, client
from auth import auth_router
from profiles import profiles_router
from social import social_router

app = FastAPI(title="Often API")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api")
app.include_router(profiles_router, prefix="/api")
app.include_router(social_router, prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup_db():
    """Create MongoDB indexes on startup for performance & data integrity."""
    try:
        await db.users.create_index("email", unique=True, sparse=True)
        await db.users.create_index("phone", unique=True, sparse=True)
        await db.users.create_index("place_id")
        await db.users.create_index("location_domain")
        await db.users.create_index([("gender", 1), ("setup_step", 1), ("place_id", 1)])
        await db.otps.create_index("key")
        await db.otps.create_index("expires_at", expireAfterSeconds=0)
        await db.likes.create_index([("from_user_id", 1), ("to_user_id", 1)], unique=True)
        await db.matches.create_index("woman_id")
        await db.matches.create_index("man_id")
        await db.matches.create_index([("woman_id", 1), ("status", 1)])
        await db.matches.create_index([("man_id", 1), ("status", 1)])
        await db.messages.create_index("match_id")
        await db.messages.create_index([("match_id", 1), ("created_at", 1)])
        await db.reports.create_index("reported_id")
        logger.info("MongoDB indexes created successfully")
    except Exception as e:
        logger.warning(f"Index creation warning (may already exist): {e}")


@app.get("/api")
async def root():
    return {"app": "Often", "status": "running"}


@app.on_event("shutdown")
async def shutdown():
    client.close()
