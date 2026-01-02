from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, date
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ============= MODELS =============

class HabitCreate(BaseModel):
    device_id: str
    name: str
    is_custom: bool = True
    preset_type: Optional[str] = None

class HabitResponse(BaseModel):
    id: str
    device_id: str
    name: str
    start_date: str
    current_day: int
    completed_days: List[str]
    status: str  # "active" | "completed" | "abandoned"
    is_custom: bool
    preset_type: Optional[str] = None
    created_at: str
    updated_at: str

class CompleteDay(BaseModel):
    date: str  # ISO date string

# ============= ROUTES =============

@api_router.get("/")
async def root():
    return {"message": "One Habit 30 Days API"}

@api_router.post("/habits", response_model=HabitResponse)
async def create_habit(habit_input: HabitCreate):
    """
    Create a new habit. Only one active habit allowed per device.
    """
    # Check if user already has an active habit
    existing_active = await db.habits.find_one({
        "device_id": habit_input.device_id,
        "status": "active"
    })
    
    if existing_active:
        raise HTTPException(
            status_code=400,
            detail="You already have an active habit. Complete the current 30-day cycle first."
        )
    
    # Create new habit
    now = datetime.utcnow()
    habit_dict = {
        "device_id": habit_input.device_id,
        "name": habit_input.name,
        "start_date": now.isoformat(),
        "current_day": 1,
        "completed_days": [],
        "status": "active",
        "is_custom": habit_input.is_custom,
        "preset_type": habit_input.preset_type,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    result = await db.habits.insert_one(habit_dict)
    habit_dict["id"] = str(result.inserted_id)
    habit_dict.pop("_id", None)
    
    return HabitResponse(**habit_dict)

@api_router.get("/habits/{device_id}", response_model=List[HabitResponse])
async def get_user_habits(device_id: str):
    """
    Get all habits for a device (user).
    """
    habits_cursor = db.habits.find({"device_id": device_id}).sort("created_at", -1)
    habits = await habits_cursor.to_list(length=100)
    
    result = []
    for habit in habits:
        habit["id"] = str(habit["_id"])
        habit.pop("_id", None)
        result.append(HabitResponse(**habit))
    
    return result

@api_router.get("/habits/{device_id}/active", response_model=Optional[HabitResponse])
async def get_active_habit(device_id: str):
    """
    Get the current active habit for a device.
    """
    habit = await db.habits.find_one({
        "device_id": device_id,
        "status": "active"
    })
    
    if not habit:
        return None
    
    habit["id"] = str(habit["_id"])
    habit.pop("_id", None)
    return HabitResponse(**habit)

@api_router.post("/habits/{habit_id}/complete")
async def complete_day(habit_id: str, complete_input: CompleteDay):
    """
    Mark a day as complete for a habit.
    """
    # Validate ObjectId
    try:
        obj_id = ObjectId(habit_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid habit ID")
    
    habit = await db.habits.find_one({"_id": obj_id})
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    if habit["status"] != "active":
        raise HTTPException(status_code=400, detail="Habit is not active")
    
    # Check if already completed today
    completed_days = habit.get("completed_days", [])
    if complete_input.date in completed_days:
        return {
            "message": "Day already marked as complete",
            "current_day": habit["current_day"],
            "total_completed": len(completed_days)
        }
    
    # Add to completed days
    completed_days.append(complete_input.date)
    
    # Calculate current day (days since start)
    start_date = datetime.fromisoformat(habit["start_date"])
    today = datetime.fromisoformat(complete_input.date)
    days_diff = (today.date() - start_date.date()).days + 1
    
    # Check if 30 days completed
    new_status = "active"
    if days_diff >= 30:
        new_status = "completed"
    
    # Update habit
    await db.habits.update_one(
        {"_id": obj_id},
        {
            "$set": {
                "completed_days": completed_days,
                "current_day": days_diff,
                "status": new_status,
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    return {
        "message": "Day marked as complete",
        "current_day": days_diff,
        "total_completed": len(completed_days),
        "status": new_status
    }

@api_router.put("/habits/{habit_id}/abandon")
async def abandon_habit(habit_id: str):
    """
    Abandon the current habit (allows user to start a new one).
    """
    try:
        obj_id = ObjectId(habit_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid habit ID")
    
    habit = await db.habits.find_one({"_id": obj_id})
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    await db.habits.update_one(
        {"_id": obj_id},
        {
            "$set": {
                "status": "abandoned",
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    return {"message": "Habit abandoned"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
