from fastapi import APIRouter, Depends, status
from typing import List
from app.schemas.question import QuestionCreate, QuestionUpdate, QuestionResponse, ReorderQuestionsRequest
from app.routes.auth import require_admin
from app.services import question_service
from fastapi import UploadFile, File

router = APIRouter(prefix="/api/admin/quizzes/{quiz_id}/questions", tags=["admin-questions"])
template_router = APIRouter(prefix="/api/admin/question-template", tags=["admin-questions-template"])

@router.post("", status_code=status.HTTP_201_CREATED)
async def add_question(quiz_id: str, question_data: QuestionCreate, current_user: dict = Depends(require_admin)):
    question = await question_service.add_question(quiz_id, question_data, str(current_user["_id"]))
    question["id"] = str(question["_id"])
    question["_id"] = str(question["_id"])
    return question

@router.get("")
async def get_questions(quiz_id: str, current_user: dict = Depends(require_admin)):
    questions = await question_service.get_questions(quiz_id, str(current_user["_id"]))
    for q in questions:
        q["id"] = str(q["_id"])
        q["_id"] = str(q["_id"])
    return questions

@router.get("/{question_id}")
async def get_question(quiz_id: str, question_id: str, current_user: dict = Depends(require_admin)):
    question = await question_service.get_question(quiz_id, question_id, str(current_user["_id"]))
    question["id"] = str(question["_id"])
    question["_id"] = str(question["_id"])
    return question

@router.put("/reorder")
async def reorder_questions(quiz_id: str, reorder_data: ReorderQuestionsRequest, current_user: dict = Depends(require_admin)):
    questions = await question_service.reorder_questions(quiz_id, reorder_data, str(current_user["_id"]))
    for q in questions:
        q["id"] = str(q["_id"])
        q["_id"] = str(q["_id"])
    return questions

@router.put("/{question_id}")
async def update_question(quiz_id: str, question_id: str, update_data: QuestionUpdate, current_user: dict = Depends(require_admin)):
    question = await question_service.update_question(quiz_id, question_id, update_data, str(current_user["_id"]))
    question["id"] = str(question["_id"])
    question["_id"] = str(question["_id"])
    return question

@router.delete("/{question_id}")
async def delete_question(quiz_id: str, question_id: str, current_user: dict = Depends(require_admin)):
    await question_service.delete_question(quiz_id, question_id, str(current_user["_id"]))
    return {"message": "Question deleted successfully"}

@router.post("/import/preview")
async def preview_import(quiz_id: str, file: UploadFile = File(...), current_user: dict = Depends(require_admin)):
    return await question_service.preview_import_questions(quiz_id, file, str(current_user["_id"]))

@router.post("/import")
async def import_questions(quiz_id: str, file: UploadFile = File(...), current_user: dict = Depends(require_admin)):
    return await question_service.import_questions(quiz_id, file, str(current_user["_id"]))

@template_router.get("/csv")
def download_csv_template(current_user: dict = Depends(require_admin)):
    return question_service.get_csv_template()

@template_router.get("/xlsx")
def download_excel_template(current_user: dict = Depends(require_admin)):
    return question_service.get_excel_template()
