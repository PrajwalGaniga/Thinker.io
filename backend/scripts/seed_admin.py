import asyncio
import os
import sys
from datetime import datetime, timezone

# Fix Windows encoding issues
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# Add the parent directory to the path so we can import from app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import settings
from app.core.database import connect_to_mongo, close_mongo_connection, get_db
from app.core.security import hash_password

SUPERADMIN_EMAIL = os.getenv("SUPERADMIN_EMAIL", "prajwalganiga06@gmail.com")
SUPERADMIN_PASSWORD = os.getenv("SUPERADMIN_PASSWORD", "changeme_in_production")
SUPERADMIN_NAME = "Super Admin"

async def seed():
    print("Connecting to database...")
    await connect_to_mongo()
    db = get_db()

    # --- Seed Superadmin ---
    print(f"Checking if superadmin '{SUPERADMIN_EMAIL}' exists...")
    existing = await db.users.find_one({"email": SUPERADMIN_EMAIL})

    if existing:
        if existing.get("role") != "superadmin":
            await db.users.update_one(
                {"email": SUPERADMIN_EMAIL},
                {"$set": {"role": "superadmin", "password_hash": hash_password(SUPERADMIN_PASSWORD)}}
            )
            print(f"Updated '{SUPERADMIN_EMAIL}' role to superadmin.")
        else:
            print(f"Superadmin '{SUPERADMIN_EMAIL}' already exists. No action taken.")
    else:
        superadmin_user = {
            "name": SUPERADMIN_NAME,
            "email": SUPERADMIN_EMAIL,
            "password_hash": hash_password(SUPERADMIN_PASSWORD),
            "role": "superadmin",
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(superadmin_user)
        print(f"Superadmin '{SUPERADMIN_EMAIL}' created successfully.")

    print("Done. Closing database connection...")
    await close_mongo_connection()

if __name__ == "__main__":
    asyncio.run(seed())
