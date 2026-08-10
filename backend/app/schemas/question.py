from pydantic import BaseModel, Field, model_validator
from typing import Dict, List, Any

class QuestionBase(BaseModel):
    question_text: str = Field(..., min_length=1)
    options: Dict[str, str]
    correct_answer: str
    marks: int = Field(..., gt=0)

    @model_validator(mode='before')
    @classmethod
    def validate_options(cls, data: Any) -> Any:
        if isinstance(data, dict):
            options = data.get("options", {})
            if not isinstance(options, dict):
                raise ValueError("options must be a dictionary")
            
            required_keys = {"A", "B", "C", "D"}
            if set(options.keys()) != required_keys:
                raise ValueError("Options must contain exactly keys A, B, C, D")
            
            for key, val in options.items():
                if not isinstance(val, str) or not val.strip():
                    raise ValueError(f"Option {key} cannot be empty")
                    
            correct_answer = data.get("correct_answer")
            if correct_answer not in required_keys:
                raise ValueError("correct_answer must be one of A, B, C, D")
                
        return data

class QuestionCreate(QuestionBase):
    pass

class QuestionUpdate(BaseModel):
    question_text: str = Field(None, min_length=1)
    options: Dict[str, str] = None
    correct_answer: str = None
    marks: int = Field(None, gt=0)

    @model_validator(mode='before')
    @classmethod
    def validate_options(cls, data: Any) -> Any:
        if isinstance(data, dict):
            options = data.get("options")
            if options is not None:
                if not isinstance(options, dict):
                    raise ValueError("options must be a dictionary")
                
                required_keys = {"A", "B", "C", "D"}
                if set(options.keys()) != required_keys:
                    raise ValueError("Options must contain exactly keys A, B, C, D")
                
                for key, val in options.items():
                    if not isinstance(val, str) or not val.strip():
                        raise ValueError(f"Option {key} cannot be empty")
                        
            correct_answer = data.get("correct_answer")
            if correct_answer is not None and correct_answer not in {"A", "B", "C", "D"}:
                raise ValueError("correct_answer must be one of A, B, C, D")
                
        return data

class QuestionResponse(QuestionBase):
    id: str
    quiz_id: str
    question_number: int

class ReorderQuestionsRequest(BaseModel):
    question_ids: List[str]
