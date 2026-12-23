
import os

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, declarative_base

# Load environment variables
load_dotenv()

# Prefer DATABASE_URL (used by Render)
database_url = os.getenv("DATABASE_URL")

if database_url:
    # Ensure SQLAlchemy uses the installed psycopg driver
    database_url = make_url(database_url).set(
        drivername="postgresql+psycopg"
    )
else:
    # Local database configuration
    database_url = URL.create(
        drivername="postgresql+psycopg",
        username=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=int(os.getenv("DB_PORT", "5435")),
        database=os.getenv("DB_NAME"),
    )

# Create database engine
engine = create_engine(
    database_url,
    pool_pre_ping=True
)

# Create database session
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base class for database models
Base = declarative_base()
