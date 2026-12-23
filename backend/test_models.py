from app.database import Base, engine
from app.models.user import User
from app.models.meeting import Meeting
from app.models.transcript import Transcript
from app.models.requirement import Requirement
from app.models.report import Report
from app.models.approval import Approval

# Create all registered database tables
Base.metadata.create_all(bind=engine)

print("Database models imported successfully!")
print("Database tables created successfully!")

print("User table:", User.__tablename__)
print("Meeting table:", Meeting.__tablename__)
print("Transcript table:", Transcript.__tablename__)
print("Requirement table:", Requirement.__tablename__)
print("Report table:", Report.__tablename__)
print("Approval table:", Approval.__tablename__)