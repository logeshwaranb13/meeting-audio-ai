
from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Security,
    UploadFile,
    File
)
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

import jwt

from app.database import SessionLocal
from app.models.user import User
from app.schemas.auth import (
    UserRegister,
    UserLogin,
    UserResponse,
    UserProfileUpdate,
    ChangePassword
)
from app.services.security import (
    hash_password,
    verify_password,
    create_access_token,
    SECRET_KEY,
    ALGORITHM
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)

bearer_scheme = HTTPBearer()

PROFILE_PHOTO_DIR = Path("storage/profile_photos")
PROFILE_PHOTO_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
}

MAX_PHOTO_SIZE = 5 * 1024 * 1024


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Security(bearer_scheme),
    db: Session = Depends(get_db)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
        user_id = int(payload.get("sub"))

    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    user = db.query(User).filter(User.id == user_id).first()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="User not found or inactive"
        )

    return user


# Register user
@router.post("/register", response_model=UserResponse)
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):
    existing_user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    new_user = User(
        full_name=user_data.full_name,
        email=user_data.email,
        hashed_password=hash_password(user_data.password)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# Login user
@router.post("/login")
def login_user(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if not user or not verify_password(
        user_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="User account is inactive"
        )

    access_token = create_access_token(user.id)

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "profile_photo": user.profile_photo
        }
    }


# View profile
@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user


# Update profile
@router.put("/me", response_model=UserResponse)
def update_my_profile(
    profile_data: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    existing_user = db.query(User).filter(
        User.email == profile_data.email,
        User.id != current_user.id
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered by another user"
        )

    current_user.full_name = profile_data.full_name
    current_user.email = profile_data.email

    db.commit()
    db.refresh(current_user)

    return current_user


# Change password
@router.put("/change-password")
def change_password(
    password_data: ChangePassword,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(
        password_data.current_password,
        current_user.hashed_password
    ):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect"
        )

    if password_data.current_password == password_data.new_password:
        raise HTTPException(
            status_code=400,
            detail="New password must be different"
        )

    current_user.hashed_password = hash_password(
        password_data.new_password
    )

    db.commit()

    return {"message": "Password changed successfully"}


# Upload profile photo
@router.post("/profile-photo")
async def upload_profile_photo(
    photo: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    extension = ALLOWED_IMAGE_TYPES.get(photo.content_type)

    if not extension:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are allowed"
        )

    contents = await photo.read(MAX_PHOTO_SIZE + 1)

    if len(contents) > MAX_PHOTO_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Profile photo must be 5 MB or smaller"
        )

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded photo is empty"
        )

    # Verify actual image format, not only browser MIME type
    try:
        import io
        from PIL import Image

        image = Image.open(io.BytesIO(contents))
        image.verify()

        expected_formats = {
            "image/jpeg": "JPEG",
            "image/png": "PNG",
            "image/webp": "WEBP"
        }

        if image.format != expected_formats[photo.content_type]:
            raise ValueError("Image format does not match file type")

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid or unsupported image file"
        )

    filename = f"user_{current_user.id}_{uuid4().hex}{extension}"
    file_path = PROFILE_PHOTO_DIR / filename

    old_photo = current_user.profile_photo

    try:
        file_path.write_bytes(contents)

        current_user.profile_photo = f"/profile-photos/{filename}"
        db.commit()
        db.refresh(current_user)

    except Exception:
        db.rollback()
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail="Could not save profile photo"
        )

    # Delete previous photo only after successful database update
    if old_photo and old_photo.startswith("/profile-photos/"):
        old_filename = Path(old_photo).name
        old_path = PROFILE_PHOTO_DIR / old_filename

        if old_path.is_file():
            old_path.unlink(missing_ok=True)

    return {
        "message": "Profile photo uploaded successfully",
        "profile_photo": current_user.profile_photo
    }


# Remove profile photo
@router.delete("/profile-photo")
def remove_profile_photo(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    old_photo = current_user.profile_photo

    current_user.profile_photo = None
    db.commit()

    if old_photo and old_photo.startswith("/profile-photos/"):
        old_filename = Path(old_photo).name
        old_path = PROFILE_PHOTO_DIR / old_filename

        if old_path.is_file():
            old_path.unlink(missing_ok=True)

    return {
        "message": "Profile photo removed successfully"
    }
