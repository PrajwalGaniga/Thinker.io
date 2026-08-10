from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId
from pydantic import BaseModel, Field
from app.models.user import PyObjectId

class AnswerModel(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    attempt_id: str
    question_id: str
    question_number: int
    selected_answer: str
    answered_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_locked: bool = False

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
