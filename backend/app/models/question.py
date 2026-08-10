from datetime import datetime, timezone
from typing import Optional, Dict
from bson import ObjectId
from pydantic import BaseModel, Field
from app.models.user import PyObjectId

class QuestionModel(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    quiz_id: str
    question_number: int
    question_text: str
    options: Dict[str, str]
    correct_answer: str
    marks: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
