from fastapi import APIRouter, Depends, status
from typing import List
from app.schemas.quiz import QuizCreate, QuizUpdate, QuizResponse
from app.routes.auth import require_admin
from app.services import quiz_service

router = APIRouter(prefix="/api/admin/quizzes", tags=["admin-quizzes"])

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_quiz(quiz_data: QuizCreate, current_user: dict = Depends(require_admin)):
    quiz = await quiz_service.create_quiz(quiz_data, str(current_user["_id"]))
    quiz["id"] = str(quiz["_id"])
    quiz["_id"] = str(quiz["_id"])
    return {"message": "Quiz created successfully", "quiz": quiz}

@router.get("")
async def get_quizzes(current_user: dict = Depends(require_admin)):
    quizzes = await quiz_service.get_admin_quizzes(str(current_user["_id"]))
    for q in quizzes:
        q["id"] = str(q["_id"])
        q["_id"] = str(q["_id"])
    return {"quizzes": quizzes}

@router.get("/{quiz_id}")
async def get_quiz(quiz_id: str, current_user: dict = Depends(require_admin)):
    quiz = await quiz_service.get_quiz(quiz_id, str(current_user["_id"]))
    quiz["id"] = str(quiz["_id"])
    quiz["_id"] = str(quiz["_id"])
    return quiz

@router.put("/{quiz_id}")
async def update_quiz(quiz_id: str, update_data: QuizUpdate, current_user: dict = Depends(require_admin)):
    quiz = await quiz_service.update_quiz(quiz_id, update_data, str(current_user["_id"]))
    quiz["id"] = str(quiz["_id"])
    quiz["_id"] = str(quiz["_id"])
    return quiz

@router.delete("/{quiz_id}")
async def delete_quiz(quiz_id: str, current_user: dict = Depends(require_admin)):
    await quiz_service.delete_quiz(quiz_id, str(current_user["_id"]))
    return {"message": "Quiz deleted successfully"}

@router.patch("/{quiz_id}/publish")
async def publish_quiz(quiz_id: str, current_user: dict = Depends(require_admin)):
    quiz = await quiz_service.publish_quiz(quiz_id, str(current_user["_id"]))
    quiz["id"] = str(quiz["_id"])
    quiz["_id"] = str(quiz["_id"])
    return quiz

from app.schemas.quiz import QuizStatusUpdate

@router.patch("/{quiz_id}/status")
async def update_quiz_status(quiz_id: str, status_data: QuizStatusUpdate, current_user: dict = Depends(require_admin)):
    quiz = await quiz_service.update_quiz_status(quiz_id, status_data.is_active, str(current_user["_id"]))
    quiz["id"] = str(quiz["_id"])
    quiz["_id"] = str(quiz["_id"])
    return quiz

@router.get("/{quiz_id}/report")
async def get_quiz_report(quiz_id: str, current_user: dict = Depends(require_admin)):
    return await quiz_service.get_quiz_report(quiz_id, str(current_user["_id"]))

@router.get("/{quiz_id}/report/download")
async def download_quiz_report(quiz_id: str, current_user: dict = Depends(require_admin)):
    return await quiz_service.download_quiz_report_excel(quiz_id, str(current_user["_id"]))

@router.get("/{quiz_id}/attempts/malpractice")
async def get_quiz_malpractice_events(quiz_id: str, current_user: dict = Depends(require_admin)):
    return await quiz_service.get_quiz_malpractice_events(quiz_id, str(current_user["_id"]))
