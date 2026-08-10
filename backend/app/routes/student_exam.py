from fastapi import APIRouter, Depends, status
from typing import List
from app.schemas.attempt import (
    QuizVerifyRequest, StartQuizRequest, AnswerRequest,
    MalpracticeEventRequest, AdminRestartRequest
)
from app.routes.auth import require_student
from app.services import attempt_service

router = APIRouter(tags=["student-exam"])

@router.post("/api/student/quizzes/verify")
async def verify_quiz(request: QuizVerifyRequest, current_user: dict = Depends(require_student)):
    return await attempt_service.verify_quiz(request)

@router.get("/api/student/quizzes/{quiz_code}/attempt-status")
async def check_attempt_status(quiz_code: str, current_user: dict = Depends(require_student)):
    return await attempt_service.check_attempt_status(quiz_code, str(current_user["_id"]))

@router.post("/api/student/quizzes/{quiz_code}/start", status_code=status.HTTP_201_CREATED)
async def start_quiz(quiz_code: str, request: StartQuizRequest, current_user: dict = Depends(require_student)):
    return await attempt_service.start_quiz(quiz_code, request, current_user)

@router.get("/api/student/attempts/{attempt_id}")
async def resume_attempt(attempt_id: str, current_user: dict = Depends(require_student)):
    return await attempt_service.resume_attempt(attempt_id, str(current_user["_id"]))

@router.get("/api/student/attempts/{attempt_id}/questions")
async def get_attempt_questions(attempt_id: str, current_user: dict = Depends(require_student)):
    return await attempt_service.get_attempt_questions(attempt_id, str(current_user["_id"]))

@router.put("/api/student/attempts/{attempt_id}/answers/{question_id}")
async def save_answer(attempt_id: str, question_id: str, request: AnswerRequest, current_user: dict = Depends(require_student)):
    return await attempt_service.save_answer(attempt_id, question_id, request, str(current_user["_id"]))

@router.post("/api/student/attempts/{attempt_id}/submit")
async def submit_attempt(attempt_id: str, current_user: dict = Depends(require_student)):
    return await attempt_service.submit_attempt(attempt_id, str(current_user["_id"]))

@router.get("/api/student/attempts/{attempt_id}/result")
async def get_result(attempt_id: str, current_user: dict = Depends(require_student)):
    return await attempt_service.get_result(attempt_id, str(current_user["_id"]))

@router.get("/api/student/attempts/{attempt_id}/review")
async def get_attempt_review(attempt_id: str, current_user: dict = Depends(require_student)):
    return await attempt_service.get_attempt_review(attempt_id, str(current_user["_id"]))

@router.post("/api/student/attempts/{attempt_id}/malpractice")
async def record_malpractice_event(attempt_id: str, request: MalpracticeEventRequest, current_user: dict = Depends(require_student)):
    return await attempt_service.record_malpractice_event(attempt_id, request, str(current_user["_id"]))

@router.post("/api/student/attempts/{attempt_id}/restart-request")
async def request_admin_restart(attempt_id: str, current_user: dict = Depends(require_student)):
    return await attempt_service.request_admin_restart(attempt_id, str(current_user["_id"]))

@router.post("/api/student/attempts/{attempt_id}/admin-restart")
async def admin_restart_attempt(attempt_id: str, request: AdminRestartRequest, current_user: dict = Depends(require_student)):
    return await attempt_service.admin_restart_attempt(attempt_id, request, str(current_user["_id"]))

@router.get("/api/student/history")
async def get_student_history(current_user: dict = Depends(require_student)):
    return await attempt_service.get_student_history(str(current_user["_id"]))

@router.get("/api/student/attempts/{attempt_id}/answer-key")
async def get_answer_key_report(attempt_id: str, current_user: dict = Depends(require_student)):
    return await attempt_service.get_answer_key_report(attempt_id, str(current_user["_id"]))
