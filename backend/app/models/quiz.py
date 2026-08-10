from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId
from pydantic import BaseModel, Field
from app.models.user import PyObjectId

class QuizModel(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    quiz_id: str
    name: str
    description: Optional[str] = None
    subject: str
    duration_minutes: int
    total_marks: int = 0
    pass_percentage: int
    status: str = "draft"  # draft, published, archived
    is_active: bool = False
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
