from app.services.security import hash_password, verify_password

# Test password
password = "TestPassword123"

# Generate secure password hash
hashed = hash_password(password)

print("Password hashed successfully!")
print("Hashed password:", hashed)

# Verify correct password
if verify_password(password, hashed):
    print("Correct password verification: SUCCESS")

# Verify incorrect password
if not verify_password("WrongPassword123", hashed):
    print("Incorrect password verification: SUCCESS")