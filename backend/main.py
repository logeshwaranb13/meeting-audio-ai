
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.api.auth import router as auth_router
from app.api.meetings import router as meetings_router


app = FastAPI(
    title="Meeting Audio AI",
    description="AI-powered meeting audio analysis and requirements documentation",
    version="1.0.0"
)

# Allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://172.19.128.1:3000",
        "https://meeting-audio-ai-1.onrender.com"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create profile photo storage folder
PROFILE_PHOTO_DIR = Path("storage/profile_photos")
PROFILE_PHOTO_DIR.mkdir(parents=True, exist_ok=True)

# Make uploaded profile photos accessible
app.mount(
    "/profile-photos",
    StaticFiles(directory=str(PROFILE_PHOTO_DIR)),
    name="profile-photos"
)

# Register API routers
app.include_router(auth_router)
app.include_router(meetings_router)


@app.get("/")
def home():
    return {
        "message": "Meeting Audio AI Backend is running!",
        "status": "success"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "meeting-audio-ai-backend"
    }
