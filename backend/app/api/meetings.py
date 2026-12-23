
from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
    status
)
from sqlalchemy.orm import Session

from app.api.auth import get_db, get_current_user
from app.models.user import User
from app.models.meeting import Meeting


router = APIRouter(
    prefix="/api/meetings",
    tags=["Meetings"]
)


# Allowed audio formats
ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a"}

# Maximum audio file size: 1 GB
MAX_FILE_SIZE = 1024 * 1024 * 1024

# Audio storage location
STORAGE_DIR = Path(__file__).resolve().parents[3] / "storage" / "audio"


# Upload meeting audio
@router.post("/upload", status_code=status.HTTP_201_CREATED)
def upload_meeting_audio(
    file: UploadFile = File(...),
    title: str = Form(default=""),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Check filename
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required"
        )

    # Validate audio extension
    file_extension = Path(file.filename).suffix.lower()

    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only MP3, WAV and M4A files are allowed"
        )

    # Create storage directory
    STORAGE_DIR.mkdir(parents=True, exist_ok=True)

    # Generate unique filename
    unique_filename = f"{uuid4().hex}{file_extension}"

    file_path = STORAGE_DIR / unique_filename

    try:

        # Save file in chunks and validate size
        file_size = 0

        with file_path.open("wb") as buffer:

            while True:

                chunk = file.file.read(1024 * 1024)

                if not chunk:
                    break

                file_size += len(chunk)

                if file_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="Audio file is too large. Maximum allowed size is 1 GB."
                    )

                buffer.write(chunk)

        # Create meeting database record
        new_meeting = Meeting(
            user_id=current_user.id,
            title=title.strip() or Path(file.filename).stem,
            audio_filename=file.filename,
            audio_file_path=str(file_path),
            status="UPLOADED"
        )

        db.add(new_meeting)
        db.commit()
        db.refresh(new_meeting)

        return {
            "message": "Meeting audio uploaded successfully",
            "meeting_id": new_meeting.id,
            "title": new_meeting.title,
            "audio_filename": new_meeting.audio_filename,
            "status": new_meeting.status
        }

    except HTTPException:

        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise

    except Exception:

        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Failed to upload meeting audio"
        )

    finally:
        file.file.close()


# Get meeting history for logged-in user
@router.get("/")
def get_meeting_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    meetings = (
        db.query(Meeting)
        .filter(Meeting.user_id == current_user.id)
        .order_by(Meeting.created_at.desc())
        .all()
    )

    return {
        "total_meetings": len(meetings),
        "meetings": [
            {
                "meeting_id": meeting.id,
                "title": meeting.title,
                "audio_filename": meeting.audio_filename,
                "status": meeting.status,
                "created_at": meeting.created_at
            }
            for meeting in meetings
        ]
    }


# Get details of one meeting
@router.get("/{meeting_id}")
def get_meeting_details(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    meeting = (
        db.query(Meeting)
        .filter(
            Meeting.id == meeting_id,
            Meeting.user_id == current_user.id
        )
        .first()
    )

    if not meeting:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found"
        )

    return {
        "meeting_id": meeting.id,
        "title": meeting.title,
        "audio_filename": meeting.audio_filename,
        "status": meeting.status,
        "created_at": meeting.created_at
    }
