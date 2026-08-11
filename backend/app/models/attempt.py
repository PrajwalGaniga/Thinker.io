from datetime import datetime, timezone
from typing import Optional, Dict
from bson import ObjectId
from pydantic import BaseModel, Field
from app.models.user import PyObjectId

class StudentSnapshot(BaseModel):
    name: str
    email: str
    roll_number: str
    class_name: str
    college_name: str
    department: Optional[str] = None
    section: Optional[str] = None
    trainer_name: Optional[str] = None

class AttemptModel(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    student_id: str
    quiz_id: str
    
    student_snapshot: StudentSnapshot
    
    status: str = "in_progress" # in_progress, submitted, auto_submitted, locked
    
    question_order: Optional[list[str]] = None
    
    started_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: datetime
    submitted_at: Optional[datetime] = None
    
    score: Optional[int] = None
    total_marks: Optional[int] = None
    percentage: Optional[float] = None
    result: Optional[str] = None # PASS / FAIL
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
