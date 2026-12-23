from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func

from app.database import Base


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)

    meeting_id = Column(
        Integer,
        ForeignKey("meetings.id"),
        nullable=False
    )

    report_filename = Column(String(255), nullable=False)

    report_file_path = Column(String(500), nullable=False)

    report_format = Column(
        String(20),
        default="PDF",
        nullable=False
    )

    status = Column(
        String(30),
        default="GENERATED",
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )