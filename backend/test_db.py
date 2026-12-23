from sqlalchemy import text
from app.database import engine

try:
    with engine.connect() as connection:
        result = connection.execute(
            text("SELECT version(), current_database(), current_user")
        )
        row = result.fetchone()

        print("Database connection successful!")
        print("PostgreSQL version:", row[0])
        print("Database:", row[1])
        print("User:", row[2])

except Exception as error:
    print("Database connection failed:", error)