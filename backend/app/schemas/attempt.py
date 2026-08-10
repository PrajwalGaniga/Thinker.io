from pydantic import BaseModel, Field, model_validator
from typing import Optional, Any
from datetime import datetime
from app.models.attempt import StudentSnapshot

class QuizVerifyRequest(BaseModel):
    quiz_code: str

class QuizVerifyResponse(BaseModel):
    quiz_id: str
    name: str
    description: Optional[str] = None
    subject: str
    duration_minutes: int
    question_count: int
    pass_percentage: int

class AttemptStatusResponse(BaseModel):
    has_attempt: bool
    status: Optional[str] = None
    attempt_id: Optional[str] = None
    expires_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    malpractice_status: Optional[str] = None
    is_locked: Optional[bool] = None
    auto_submitted: Optional[bool] = None
    restart_required: Optional[bool] = None

class StartQuizRequest(BaseModel):
    roll_number: str = Field(..., min_length=1)
    class_name: str = Field(..., min_length=1)
    college_name: str = Field(..., min_length=1)
    department: Optional[str] = None
    section: Optional[str] = None
    trainer_name: Optional[str] = None

class AttemptResponse(BaseModel):
    attempt_id: str
    quiz_id: str
    started_at: datetime
    expires_at: datetime
    duration_minutes: int
    question_count: int
    total_marks: int

class AnswerRequest(BaseModel):
    selected_answer: str

    @model_validator(mode='before')
    @classmethod
    def validate_answer(cls, data: Any) -> Any:
        if isinstance(data, dict):
            answer = data.get("selected_answer")
            if answer not in {"A", "B", "C", "D"}:
                raise ValueError("selected_answer must be one of A, B, C, D")
        return data

class AnswerResponse(BaseModel):
    message: str
    question_id: str
    selected_answer: str

class AttemptDetailsResponse(BaseModel):
    attempt_id: str
    quiz: QuizVerifyResponse
    started_at: datetime
    expires_at: datetime
    status: str
    question_count: int
    answered_count: int
    answers: dict  # mapping of question_id to selected_answer
    locked_questions: dict = {} # mapping of question_id to lock_reason

class MalpracticeEventRequest(BaseModel):
    event_type: str
    question_id: str
    question_number: int

class MalpracticeEventResponse(BaseModel):
    violation_recorded: bool
    strike_number: int
    max_strikes: int
    question_locked: bool
    auto_submitted: bool
    restart_required: bool = False
    attempt_id: Optional[str] = None

class AdminRestartRequest(BaseModel):
    admin_restart_key: str

class AdminRestartResponse(BaseModel):
    new_attempt_id: str
    message: str

class QuizResultInfo(BaseModel):
    quiz_id: str
    name: str
    subject: str

class AttemptResultData(BaseModel):
    score: int
    total_marks: int
    percentage: float
    status: str

class ResultResponse(BaseModel):
    attempt_id: str
    quiz: QuizResultInfo
    student: StudentSnapshot
    result: AttemptResultData
    submitted_at: datetime
