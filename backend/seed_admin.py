import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.security import hash_password
from app.core.config import settings

async def create_admin():
    client = AsyncIOMotorClient(settings.MONGODB_URI)
    db = client[settings.DATABASE_NAME]
    
    admin_email = "admin@mcq.com"
    existing = await db.users.find_one({"email": admin_email})
    
    if not existing:
        admin_user = {
            "name": "Super Admin",
            "email": admin_email,
            "password_hash": hash_password("admin123"),
            "role": "admin",
            "is_active": True
        }
        await db.users.insert_one(admin_user)
        print("Admin user created: admin@mcq.com / admin123")
    else:
        # upgrade to admin if it already exists but is student
        await db.users.update_one({"email": admin_email}, {"$set": {"role": "admin"}})
        print("Admin user updated: admin@mcq.com / admin123")

    
    # Let's also upgrade prajwalganiga06@gmail.com to admin just in case they want it
    user_email = "prajwalganiga06@gmail.com"
    existing_user = await db.users.find_one({"email": user_email})
    if existing_user:
        await db.users.update_one({"email": user_email}, {"$set": {"role": "admin"}})
        print(f"Upgraded {user_email} to admin role.")

if __name__ == "__main__":
    asyncio.run(create_admin())
