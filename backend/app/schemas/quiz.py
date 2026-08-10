from pydantic import BaseModel, Field, validator
from typing import Optional, List
from datetime import datetime

class QuizBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    subject: str = Field(..., min_length=1, max_length=100)
    duration_minutes: int = Field(..., gt=0, le=300)
    pass_percentage: int = Field(..., ge=0, le=100)
    publish_answer_key: bool = False

class QuizCreate(QuizBase):
    pass

class QuizUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    subject: Optional[str] = Field(None, min_length=1, max_length=100)
    duration_minutes: Optional[int] = Field(None, gt=0, le=300)
    pass_percentage: Optional[int] = Field(None, ge=0, le=100)
    status: Optional[str] = Field(None, pattern="^(draft|published|archived)$")
    publish_answer_key: Optional[bool] = None

class QuizResponse(QuizBase):
    id: str
    quiz_id: str
    restart_key: Optional[str] = None
    status: str
    is_active: bool = False
    created_by: str
    created_at: datetime
    updated_at: datetime
    question_count: Optional[int] = None

class QuizStatusUpdate(BaseModel):
    is_active: bool

class QuizPublishAnswerKeyUpdate(BaseModel):
    publish_answer_key: bool
