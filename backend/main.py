
from fastapi import FastAPI

app = FastAPI(
    title="Meeting Audio AI",
    description="AI-powered meeting audio analysis and requirements documentation",
    version="1.0.0"
)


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
