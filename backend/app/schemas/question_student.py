from pydantic import BaseModel
from typing import Dict, Optional

class QuestionStudentResponse(BaseModel):
    id: str
    question_number: int
    question_text: str
    options: Dict[str, str]
    marks: int

class QuestionReviewResponse(BaseModel):
    question_number: int
    question_text: str
    options: Dict[str, str]
    selected_answer: Optional[str] = None
    correct_answer: str
    result: str # correct, incorrect, unanswered
    marks: int
