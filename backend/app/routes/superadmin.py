from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from bson import ObjectId
from app.core.database import get_db
from app.core.security import hash_password
from app.routes.auth import require_superadmin
from app.schemas.auth import UserResponse
from app.schemas.superadmin import AdminCreate, AdminUpdate

router = APIRouter(prefix="/api/superadmin/admins", tags=["Super Admin"])

@router.get("", response_model=List[UserResponse])
async def get_admins(current_user: dict = Depends(require_superadmin)):
    db = get_db()
    cursor = db.users.find({"role": "admin"})
    admins = await cursor.to_list(length=100)
    
    result = []
    for admin in admins:
        result.append(UserResponse(
            id=str(admin["_id"]),
            name=admin.get("name", ""),
            email=admin.get("email", ""),
            role=admin.get("role", "admin"),
            is_active=admin.get("is_active", True)
        ))
    return result

@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_admin(admin_data: AdminCreate, current_user: dict = Depends(require_superadmin)):
    db = get_db()
    existing = await db.users.find_one({"email": admin_data.email})
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")
        
    new_admin = {
        "name": admin_data.name,
        "email": admin_data.email,
        "password_hash": hash_password(admin_data.password),
        "role": "admin",
        "is_active": True
    }
    
    res = await db.users.insert_one(new_admin)
    
    return UserResponse(
        id=str(res.inserted_id),
        name=new_admin["name"],
        email=new_admin["email"],
        role=new_admin["role"],
        is_active=new_admin["is_active"]
    )

@router.put("/{admin_id}", response_model=UserResponse)
async def update_admin(admin_id: str, update_data: AdminUpdate, current_user: dict = Depends(require_superadmin)):
    db = get_db()
    if not ObjectId.is_valid(admin_id):
        raise HTTPException(status_code=404, detail="Admin not found")
        
    admin = await db.users.find_one({"_id": ObjectId(admin_id), "role": "admin"})
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")
        
    update_dict = {}
    if update_data.name is not None:
        update_dict["name"] = update_data.name
    if update_data.email is not None:
        # Check if email is taken by someone else
        existing = await db.users.find_one({"email": update_data.email, "_id": {"$ne": ObjectId(admin_id)}})
        if existing:
            raise HTTPException(status_code=409, detail="Email already taken")
        update_dict["email"] = update_data.email
    if update_data.password is not None and update_data.password.strip():
        update_dict["password_hash"] = hash_password(update_data.password)
    if update_data.is_active is not None:
        update_dict["is_active"] = update_data.is_active
        
    if update_dict:
        await db.users.update_one({"_id": ObjectId(admin_id)}, {"$set": update_dict})
        
    updated_admin = await db.users.find_one({"_id": ObjectId(admin_id)})
    
    return UserResponse(
        id=str(updated_admin["_id"]),
        name=updated_admin.get("name", ""),
        email=updated_admin.get("email", ""),
        role=updated_admin.get("role", "admin"),
        is_active=updated_admin.get("is_active", True)
    )

@router.delete("/{admin_id}")
async def delete_admin(admin_id: str, current_user: dict = Depends(require_superadmin)):
    db = get_db()
    if not ObjectId.is_valid(admin_id):
        raise HTTPException(status_code=404, detail="Admin not found")
        
    result = await db.users.delete_one({"_id": ObjectId(admin_id), "role": "admin"})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Admin not found")
        
    return {"message": "Admin deleted successfully"}
