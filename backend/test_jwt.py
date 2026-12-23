import jwt

from app.services.security import (
    create_access_token,
    SECRET_KEY,
    ALGORITHM
)

# Generate access token
token = create_access_token(user_id=1)

print("JWT token generated successfully!")
print("Token:", token)

# Verify and decode token
decoded = jwt.decode(
    token,
    SECRET_KEY,
    algorithms=[ALGORITHM]
)

print("JWT verification successful!")
print("User ID:", decoded["sub"])
print("Token expiration:", decoded["exp"])