import secrets
import string
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import HTTPException, status
import pandas as pd
import io
from fastapi.responses import StreamingResponse
from app.core.database import get_db
from app.schemas.quiz import QuizCreate, QuizUpdate, QuizResponse

def generate_quiz_id(length: int = 7) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))

async def create_quiz(quiz_data: QuizCreate, current_user_id: str) -> dict:
    db = get_db()
    
    # Generate unique quiz_id
    while True:
        quiz_id = generate_quiz_id()
        existing = await db.quizzes.find_one({"quiz_id": quiz_id})
        if not existing:
            break
            
    new_quiz = {
        "quiz_id": quiz_id,
        "restart_key": generate_quiz_id(8),
        "name": quiz_data.name,
        "description": quiz_data.description,
        "subject": quiz_data.subject,
        "duration_minutes": quiz_data.duration_minutes,
        "pass_percentage": quiz_data.pass_percentage,
        "total_marks": 0,
        "status": "draft",
        "is_active": False,
        "publish_answer_key": False,
        "created_by": current_user_id,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    result = await db.quizzes.insert_one(new_quiz)
    new_quiz["_id"] = result.inserted_id
    
    # Get question count (0 for new)
    new_quiz["question_count"] = 0
    return new_quiz

async def get_admin_quizzes(current_user_id: str):
    db = get_db()
    
    pipeline = [
        {"$match": {"created_by": current_user_id}},
        {
            "$lookup": {
                "from": "questions",
                "localField": "quiz_id",
                "foreignField": "quiz_id",
                "as": "questions"
            }
        },
        {
            "$addFields": {
                "question_count": {"$size": "$questions"}
            }
        },
        {"$project": {"questions": 0}}
    ]
    
    cursor = db.quizzes.aggregate(pipeline)
    quizzes = await cursor.to_list(length=None)
    
    return quizzes

async def get_quiz(quiz_id: str, current_user_id: str):
    db = get_db()
    
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz["created_by"] != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        
    if "restart_key" not in quiz:
        quiz["restart_key"] = generate_quiz_id(8)
        await db.quizzes.update_one({"_id": quiz["_id"]}, {"$set": {"restart_key": quiz["restart_key"]}})
        
    question_count = await db.questions.count_documents({"quiz_id": quiz_id})
    quiz["question_count"] = question_count
    
    return quiz

async def update_quiz(quiz_id: str, update_data: QuizUpdate, current_user_id: str):
    db = get_db()
    
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz["created_by"] != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc)
        await db.quizzes.update_one({"quiz_id": quiz_id}, {"$set": update_dict})
        
    # Get updated quiz
    return await get_quiz(quiz_id, current_user_id)

async def delete_quiz(quiz_id: str, current_user_id: str):
    db = get_db()
    
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz["created_by"] != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        
    # Delete associated questions
    await db.questions.delete_many({"quiz_id": quiz_id})
    
    # Delete quiz
    await db.quizzes.delete_one({"quiz_id": quiz_id})
    
    return True

async def publish_quiz(quiz_id: str, current_user_id: str):
    db = get_db()
    
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz["created_by"] != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        
    if quiz["status"] == "published":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Quiz is already published")
        
    question_count = await db.questions.count_documents({"quiz_id": quiz_id})
    if question_count == 0:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Cannot publish a quiz without questions.")
        
    await db.quizzes.update_one(
        {"quiz_id": quiz_id}, 
        {"$set": {
            "status": "published",
            "is_active": True,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    return await get_quiz(quiz_id, current_user_id)

async def update_quiz_status(quiz_id: str, is_active: bool, current_user_id: str):
    db = get_db()
    
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz["created_by"] != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        
    if quiz["status"] == "draft":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Quiz has not been published yet.")
        
    await db.quizzes.update_one(
        {"quiz_id": quiz_id}, 
        {"$set": {
            "is_active": is_active,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    return await get_quiz(quiz_id, current_user_id)


async def get_quiz_report(quiz_id: str, current_user_id: str):
    db = get_db()
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz["created_by"] != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    cursor = db.attempts.find({
        "quiz_id": quiz_id, 
        "status": {"$in": ["submitted", "auto_submitted"]},
        "restarted": {"$ne": True}
    }).sort("score", -1)
    
    attempts = await cursor.to_list(length=None)
    
    report = []
    for att in attempts:
        student = att.get("student_snapshot", {})
        report.append({
            "attempt_id": str(att["_id"]),
            "student_name": student.get("name", "Unknown"),
            "roll_number": student.get("roll_number", "N/A"),
            "email": student.get("email", "N/A"),
            "class_name": student.get("class_name", "N/A"),
            "section": student.get("section", "N/A"),
            "score": att.get("score", 0),
            "total_marks": att.get("total_marks", 0),
            "percentage": att.get("percentage", 0.0),
            "result": att.get("result", "UNKNOWN"),
            "submitted_at": att.get("submitted_at")
        })
        
    return report

async def download_quiz_report_excel(quiz_id: str, current_user_id: str):
    report_data = await get_quiz_report(quiz_id, current_user_id)
    
    if not report_data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No completed attempts found for this quiz.")
        
    df = pd.DataFrame(report_data)
    
    columns_mapping = {
        "roll_number": "Roll Number",
        "student_name": "Student Name",
        "email": "Email",
        "class_name": "Class",
        "section": "Section",
        "score": "Score",
        "total_marks": "Total Marks",
        "percentage": "Percentage",
        "result": "Result (PASS/FAIL)",
        "submitted_at": "Submitted At"
    }
    
    df = df.rename(columns=columns_mapping)
    if "attempt_id" in df.columns:
        df = df.drop(columns=["attempt_id"])
        
    if "Submitted At" in df.columns:
        df["Submitted At"] = pd.to_datetime(df["Submitted At"]).dt.tz_localize(None)

    stream = io.BytesIO()
    with pd.ExcelWriter(stream, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Report")
    stream.seek(0)
    
    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=quiz_report_{quiz_id}.xlsx"}
    )

async def get_quiz_malpractice_events(quiz_id: str, current_user_id: str):
    db = get_db()
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz["created_by"] != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    cursor = db.malpractice_events.find({"quiz_id": quiz_id}).sort("detected_at", -1)
    events = await cursor.to_list(length=None)
    
    from bson import ObjectId
    for event in events:
        event["_id"] = str(event["_id"])
        student_id = event.get("student_id")
        if student_id:
            user = await db.users.find_one({"_id": ObjectId(student_id)})
            event["student_name"] = user.get("name", "Unknown") if user else "Unknown"
        else:
            event["student_name"] = "Unknown"
            
    return events
