from datetime import datetime, timezone
from bson import ObjectId
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.schemas.auth import UserCreate, UserLogin, UserResponse, Token
from app.models.user import UserModel
from fastapi import HTTPException, status

async def get_user_by_email(email: str):
    db = get_db()
    return await db.users.find_one({"email": email})

async def get_user_by_id(user_id: str):
    db = get_db()
    if not ObjectId.is_valid(user_id):
        return None
    return await db.users.find_one({"_id": ObjectId(user_id)})

async def register_user(user_data: UserCreate) -> UserResponse:
    db = get_db()
    
    # Check if user exists
    existing_user = await get_user_by_email(user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )
    
    # Create new user document
    new_user = {
        "name": user_data.name,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "role": "student",  # Always hardcoded to student
        "is_active": True,
        "created_at": datetime.now(timezone.utc)
    }
    
    result = await db.users.insert_one(new_user)
    
    return UserResponse(
        id=str(result.inserted_id),
        name=new_user["name"],
        email=new_user["email"],
        role=new_user["role"],
        is_active=new_user["is_active"]
    )

async def authenticate_user(user_data: UserLogin) -> Token:
    user = await get_user_by_email(user_data.email)
    
    if not user or not verify_password(user_data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Inactive user"
        )
        
    access_token = create_access_token(
        data={"sub": str(user["_id"]), "role": user["role"]}
    )
    
    user_response = UserResponse(
        id=str(user["_id"]),
        name=user["name"],
        email=user["email"],
        role=user["role"],
        is_active=user.get("is_active", True)
    )
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=user_response
    )
