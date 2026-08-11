from datetime import datetime, timezone, timedelta
from bson import ObjectId
import random
from fastapi import HTTPException, status
from app.core.database import get_db
from app.schemas.attempt import (
    QuizVerifyRequest, QuizVerifyResponse, AttemptStatusResponse,
    StartQuizRequest, AttemptResponse, AnswerRequest, AnswerResponse,
    AttemptDetailsResponse, ResultResponse, QuizResultInfo, AttemptResultData,
    MalpracticeEventRequest, MalpracticeEventResponse, AdminRestartRequest
)
from app.schemas.question_student import QuestionStudentResponse, QuestionReviewResponse
from app.models.attempt import StudentSnapshot

async def verify_quiz(request: QuizVerifyRequest):
    quiz_code = request.quiz_code.upper()
    db = get_db()
    
    quiz = await db.quizzes.find_one({"quiz_id": quiz_code})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz.get("status") != "published":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Quiz has not been published yet.")
        
    if not quiz.get("is_active"):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Quiz is currently inactive.")
        
    question_count = await db.questions.count_documents({"quiz_id": quiz_code})
    if question_count == 0:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Quiz has no questions")
        
    return QuizVerifyResponse(
        quiz_id=quiz["quiz_id"],
        name=quiz["name"],
        description=quiz.get("description"),
        subject=quiz["subject"],
        duration_minutes=quiz["duration_minutes"],
        question_count=question_count,
        pass_percentage=quiz["pass_percentage"]
    )

async def check_attempt_status(quiz_code: str, student_id: str):
    db = get_db()
    quiz_code = quiz_code.upper()
    
    attempt = await db.attempts.find_one({"student_id": student_id, "quiz_id": quiz_code})
    if not attempt:
        return AttemptStatusResponse(has_attempt=False)
        
    return AttemptStatusResponse(
        has_attempt=True,
        status=attempt["status"],
        attempt_id=str(attempt["_id"]),
        expires_at=attempt.get("expires_at"),
        submitted_at=attempt.get("submitted_at"),
        malpractice_status=attempt.get("malpractice_status"),
        is_locked=attempt.get("is_locked"),
        auto_submitted=attempt.get("auto_submitted"),
        restart_required=attempt.get("restart_required")
    )

async def start_quiz(quiz_code: str, request: StartQuizRequest, current_user: dict):
    quiz_code = quiz_code.upper()
    db = get_db()
    student_id = str(current_user["_id"])
    
    quiz = await db.quizzes.find_one({"quiz_id": quiz_code})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    if quiz.get("status") != "published":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Quiz has not been published yet.")
        
    if not quiz.get("is_active"):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Quiz is currently inactive.")
        
    question_count = await db.questions.count_documents({"quiz_id": quiz_code})
    if question_count == 0:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Quiz has no questions")
        
    # Check for existing attempt
    existing_attempt = await db.attempts.find_one({"student_id": student_id, "quiz_id": quiz_code})
    if existing_attempt:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Student has already attempted this quiz")
        
    started_at = datetime.now(timezone.utc)
    expires_at = started_at + timedelta(minutes=quiz["duration_minutes"])
    
    student_snapshot = StudentSnapshot(
        name=current_user["name"],
        email=current_user["email"],
        roll_number=request.roll_number,
        class_name=request.class_name,
        college_name=request.college_name,
        department=request.department,
        section=request.section,
        trainer_name=request.trainer_name
    )
    
    question_cursor = db.questions.find({"quiz_id": quiz_code}, {"_id": 1})
    quiz_questions = await question_cursor.to_list(length=None)
    question_order = [str(q["_id"]) for q in quiz_questions]
    random.shuffle(question_order)
    
    new_attempt = {
        "student_id": student_id,
        "quiz_id": quiz_code,
        "student_snapshot": student_snapshot.model_dump(),
        "status": "in_progress",
        "question_order": question_order,
        "malpractice_count": 0,
        "max_malpractice_count": 3,
        "malpractice_status": "normal",
        "is_locked": False,
        "auto_submitted": False,
        "restart_required": False,
        "restart_count": 0,
        "started_at": started_at,
        "expires_at": expires_at,
        "submitted_at": None,
        "score": None,
        "total_marks": quiz.get("total_marks", 0),
        "percentage": None,
        "result": None,
        "created_at": started_at,
        "updated_at": started_at
    }
    
    result = await db.attempts.insert_one(new_attempt)
    attempt_id = str(result.inserted_id)
    
    return AttemptResponse(
        attempt_id=attempt_id,
        quiz_id=quiz_code,
        started_at=started_at,
        expires_at=expires_at,
        duration_minutes=quiz["duration_minutes"],
        question_count=question_count,
        total_marks=quiz.get("total_marks", 0)
    )

async def get_student_history(student_id: str):
    db = get_db()
    cursor = db.attempts.find({
        "student_id": student_id,
        "status": {"$in": ["submitted", "auto_submitted"]},
        "restarted": {"$ne": True}
    }).sort("submitted_at", -1)
    attempts = await cursor.to_list(length=None)
    
    history = []
    for att in attempts:
        quiz = await db.quizzes.find_one({"quiz_id": att["quiz_id"]})
        if quiz:
            history.append({
                "attempt_id": str(att["_id"]),
                "quiz_id": quiz["quiz_id"],
                "quiz_name": quiz["name"],
                "subject": quiz["subject"],
                "score": att.get("score", 0),
                "total_marks": att.get("total_marks", 0),
                "percentage": att.get("percentage", 0.0),
                "result": att.get("result", "UNKNOWN"),
                "submitted_at": att.get("submitted_at"),
                "publish_answer_key": quiz.get("publish_answer_key", False)
            })
    return history

async def get_answer_key_report(attempt_id: str, student_id: str):
    db = get_db()
    attempt = await _get_and_verify_attempt(attempt_id, student_id, require_in_progress=False)
    
    if attempt["status"] not in ["submitted", "auto_submitted"]:
        raise HTTPException(status_code=400, detail="Exam is not yet completed.")
        
    quiz = await db.quizzes.find_one({"quiz_id": attempt["quiz_id"]})
    if not quiz.get("publish_answer_key", False):
        raise HTTPException(status_code=403, detail="Answer key is not available for this quiz.")
        
    # Get all questions
    cursor = db.questions.find({"quiz_id": attempt["quiz_id"]}).sort("question_number", 1)
    questions = await cursor.to_list(length=None)
    
    # Get all answers
    ans_cursor = db.answers.find({"attempt_id": attempt_id})
    answers = await ans_cursor.to_list(length=None)
    
    answers_by_q = {str(a["question_id"]): a for a in answers}
    
    report_details = []
    for q in questions:
        q_id = str(q["_id"])
        ans_data = answers_by_q.get(q_id, {})
        selected = ans_data.get("selected_answer")
        is_correct = selected == q["correct_answer"] if selected else False
        status = "MALPRACTICE" if ans_data.get("answer_status") == "malpractice" else "CORRECT" if is_correct else "INCORRECT" if selected else "UNATTEMPTED"
        
        report_details.append({
            "question_id": q_id,
            "question_number": q["question_number"],
            "text": q["text"],
            "options": q["options"],
            "marks": q.get("marks", 0),
            "correct_answer": q["correct_answer"],
            "selected_answer": selected,
            "status": status,
            "earned_marks": q.get("marks", 0) if is_correct and status != "MALPRACTICE" else 0
        })
        
    return {
        "quiz_info": {
            "name": quiz["name"],
            "subject": quiz["subject"],
            "quiz_id": quiz["quiz_id"]
        },
        "attempt_info": {
            "score": attempt.get("score"),
            "total_marks": attempt.get("total_marks"),
            "percentage": attempt.get("percentage"),
            "result": attempt.get("result"),
            "submitted_at": attempt.get("submitted_at")
        },
        "questions": report_details
    }

async def _get_and_verify_attempt(attempt_id: str, student_id: str, require_in_progress: bool = True):
    db = get_db()
    if not ObjectId.is_valid(attempt_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid attempt ID")
        
    attempt = await db.attempts.find_one({"_id": ObjectId(attempt_id)})
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")
        
    if attempt["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this attempt")
        
    if require_in_progress and attempt["status"] != "in_progress":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Attempt is already {attempt['status']}")
        
    if require_in_progress and datetime.now(timezone.utc) > attempt["expires_at"].replace(tzinfo=timezone.utc):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Exam time has expired")
        
    return attempt

async def get_attempt_questions(attempt_id: str, student_id: str):
    attempt = await _get_and_verify_attempt(attempt_id, student_id)
    
    db = get_db()
    cursor = db.questions.find({"quiz_id": attempt["quiz_id"]})
    questions = await cursor.to_list(length=None)
    
    question_order = attempt.get("question_order")
    if question_order:
        question_dict = {str(q["_id"]): q for q in questions}
        ordered_questions = [question_dict[qid] for qid in question_order if qid in question_dict]
        existing_ids = set(question_order)
        for q in questions:
            if str(q["_id"]) not in existing_ids:
                ordered_questions.append(q)
        questions = ordered_questions
    else:
        questions.sort(key=lambda x: x.get("question_number", 0))
    
    responses = []
    for q in questions:
        responses.append(QuestionStudentResponse(
            id=str(q["_id"]),
            question_number=q["question_number"],
            question_text=q["question_text"],
            options=q["options"],
            marks=q["marks"]
        ))
        
    return responses

async def save_answer(attempt_id: str, question_id: str, request: AnswerRequest, student_id: str):
    attempt = await _get_and_verify_attempt(attempt_id, student_id)
    
    # Server-side timer enforcement: reject and auto-submit if expired
    now = datetime.now(timezone.utc)
    expires_at = attempt["expires_at"]
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if now > expires_at:
        # Auto-submit the attempt since the timer has expired
        await submit_attempt(attempt_id, student_id, force=True)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Exam time has expired. Your attempt has been automatically submitted."
        )
    
    db = get_db()
    if not ObjectId.is_valid(question_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid question ID")
        
    question = await db.questions.find_one({"_id": ObjectId(question_id), "quiz_id": attempt["quiz_id"]})
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
        
    # Check if answer is locked
    existing_answer = await db.answers.find_one({"attempt_id": attempt_id, "question_id": question_id})
    if existing_answer and existing_answer.get("is_locked"):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Answer is locked")
        
    answer_data = {
        "attempt_id": attempt_id,
        "question_id": question_id,
        "question_number": question["question_number"],
        "selected_answer": request.selected_answer,
        "answered_at": datetime.now(timezone.utc),
        "is_locked": False
    }
    
    await db.answers.update_one(
        {"attempt_id": attempt_id, "question_id": question_id},
        {"$set": answer_data},
        upsert=True
    )
    
    return AnswerResponse(
        message="Answer saved",
        question_id=question_id,
        selected_answer=request.selected_answer
    )

async def resume_attempt(attempt_id: str, student_id: str):
    attempt = await _get_and_verify_attempt(attempt_id, student_id, require_in_progress=False)
    
    db = get_db()
    quiz = await db.quizzes.find_one({"quiz_id": attempt["quiz_id"]})
    
    cursor = db.answers.find({"attempt_id": attempt_id})
    answers_list = await cursor.to_list(length=None)
    
    answers_dict = {str(a["question_id"]): a["selected_answer"] for a in answers_list}
    question_count = await db.questions.count_documents({"quiz_id": attempt["quiz_id"]})
    
    locked_questions = {str(a["question_id"]): a.get("lock_reason") for a in answers_list if a.get("is_locked")}
    
    return AttemptDetailsResponse(
        attempt_id=attempt_id,
        quiz=QuizVerifyResponse(
            quiz_id=quiz["quiz_id"],
            name=quiz["name"],
            description=quiz.get("description"),
            subject=quiz["subject"],
            duration_minutes=quiz["duration_minutes"],
            question_count=question_count,
            pass_percentage=quiz["pass_percentage"]
        ),
        started_at=attempt["started_at"],
        expires_at=attempt["expires_at"],
        status=attempt["status"],
        question_count=question_count,
        answered_count=len(answers_dict),
        answers=answers_dict,
        locked_questions=locked_questions
    )

async def submit_attempt(attempt_id: str, student_id: str, force: bool = False):
    # force=True is for when auto-submitting after expiry. 
    # Normal user submission uses force=False
    db = get_db()
    if not ObjectId.is_valid(attempt_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid attempt ID")
        
    attempt = await db.attempts.find_one({"_id": ObjectId(attempt_id)})
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")
        
    if attempt["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this attempt")
        
    if attempt["status"] != "in_progress":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Attempt is already {attempt['status']}")
        
    if not force and datetime.now(timezone.utc) > attempt["expires_at"].replace(tzinfo=timezone.utc):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Exam time has expired")
        
    quiz = await db.quizzes.find_one({"quiz_id": attempt["quiz_id"]})
    
    cursor = db.questions.find({"quiz_id": attempt["quiz_id"]})
    questions = await cursor.to_list(length=None)
    
    cursor_ans = db.answers.find({"attempt_id": attempt_id})
    answers = await cursor_ans.to_list(length=None)
    
    answers_by_q = {str(a["question_id"]): a.get("selected_answer") for a in answers}
    
    score = 0
    total_marks = 0
    
    for q in questions:
        q_marks = q.get("marks", 0)
        total_marks += q_marks
        
        q_id_str = str(q["_id"])
        ans_data = next((a for a in answers if str(a["question_id"]) == q_id_str), None)
        
        if ans_data and ans_data.get("answer_status") == "malpractice":
            continue # Malpractice gets 0 marks
            
        if q_id_str in answers_by_q:
            if answers_by_q[q_id_str] == q["correct_answer"]:
                score += q_marks
                
    percentage = (score / total_marks * 100) if total_marks > 0 else 0.0
    result_status = "PASS" if percentage >= quiz["pass_percentage"] else "FAIL"
    submitted_at = datetime.now(timezone.utc)
    
    update_data = {
        "status": "submitted",
        "submitted_at": submitted_at,
        "score": score,
        "total_marks": total_marks,
        "percentage": percentage,
        "result": result_status,
        "updated_at": submitted_at
    }
    
    if force:
        update_data["status"] = "auto_submitted"
        update_data["auto_submitted"] = True
        update_data["is_locked"] = True
        update_data["restart_required"] = True
        update_data["malpractice_status"] = "auto_submitted"
    
    await db.attempts.update_one({"_id": ObjectId(attempt_id)}, {"$set": update_data})
    
    return await get_result(attempt_id, student_id)

async def get_result(attempt_id: str, student_id: str):
    db = get_db()
    if not ObjectId.is_valid(attempt_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid attempt ID")
        
    attempt = await db.attempts.find_one({"_id": ObjectId(attempt_id)})
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")
        
    if attempt["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this attempt")
        
    if attempt["status"] not in ["submitted", "auto_submitted"]:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Result not available yet")
        
    quiz = await db.quizzes.find_one({"quiz_id": attempt["quiz_id"]})
    
    return ResultResponse(
        attempt_id=attempt_id,
        quiz=QuizResultInfo(
            quiz_id=quiz["quiz_id"],
            name=quiz["name"],
            subject=quiz["subject"]
        ),
        student=StudentSnapshot(**attempt["student_snapshot"]),
        result=AttemptResultData(
            score=attempt["score"],
            total_marks=attempt["total_marks"],
            percentage=attempt["percentage"],
            status=attempt["result"]
        ),
        submitted_at=attempt["submitted_at"]
    )

async def get_attempt_review(attempt_id: str, student_id: str):
    db = get_db()
    if not ObjectId.is_valid(attempt_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid attempt ID")
        
    attempt = await db.attempts.find_one({"_id": ObjectId(attempt_id)})
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")
        
    if attempt["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this attempt")
        
    if attempt["status"] not in ["submitted", "auto_submitted"]:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Review not available yet")
        
    cursor = db.questions.find({"quiz_id": attempt["quiz_id"]}).sort("question_number", 1)
    questions = await cursor.to_list(length=None)
    
    cursor_ans = db.answers.find({"attempt_id": attempt_id})
    answers = await cursor_ans.to_list(length=None)
    answers_by_q = {str(a["question_id"]): a["selected_answer"] for a in answers}
    
    review_data = []
    for q in questions:
        selected = answers_by_q.get(str(q["_id"]))
        is_correct = selected == q["correct_answer"]
        result = "correct" if is_correct else ("unanswered" if not selected else "incorrect")
        
        review_data.append(QuestionReviewResponse(
            question_number=q["question_number"],
            question_text=q["question_text"],
            options=q["options"],
            selected_answer=selected,
            correct_answer=q["correct_answer"],
            result=result,
            marks=q["marks"] if is_correct else 0
        ))
        
    return review_data

async def record_malpractice_event(attempt_id: str, request: MalpracticeEventRequest, student_id: str):
    attempt = await _get_and_verify_attempt(attempt_id, student_id)
    db = get_db()
    
    question_id = request.question_id
    if not ObjectId.is_valid(question_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid question ID")
        
    question = await db.questions.find_one({"_id": ObjectId(question_id), "quiz_id": attempt["quiz_id"]})
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
        
    recent_event = await db.malpractice_events.find_one(
        {"attempt_id": attempt_id, "event_type": request.event_type},
        sort=[("detected_at", -1)]
    )
    now = datetime.now(timezone.utc)
    if recent_event:
        time_diff = now - recent_event["detected_at"].replace(tzinfo=timezone.utc)
        if time_diff.total_seconds() < 2:  # cooldown
            return MalpracticeEventResponse(
                violation_recorded=False,
                strike_number=attempt.get("malpractice_count", 0),
                max_strikes=attempt.get("max_malpractice_count", 3),
                question_locked=attempt.get("is_locked", False),
                auto_submitted=attempt.get("auto_submitted", False)
            )

    new_count = attempt.get("malpractice_count", 0) + 1
    max_count = attempt.get("max_malpractice_count", 3)
    
    event_data = {
        "attempt_id": attempt_id,
        "student_id": student_id,
        "quiz_id": attempt["quiz_id"],
        "question_id": question_id,
        "question_number": request.question_number,
        "event_type": request.event_type,
        "description": f"Violation: {request.event_type}",
        "detected_at": now,
        "strike_number": new_count
    }
    
    await db.malpractice_events.insert_one(event_data)
    
    update_data = {
        "malpractice_count": new_count,
        "malpractice_status": "warning" if new_count < max_count else "auto_submitted"
    }
    await db.attempts.update_one({"_id": ObjectId(attempt_id)}, {"$set": update_data})
    
    await db.answers.update_one(
        {"attempt_id": attempt_id, "question_id": question_id},
        {"$set": {
            "attempt_id": attempt_id,
            "question_id": question_id,
            "question_number": question["question_number"],
            "answer_status": "malpractice",
            "is_locked": True,
            "lock_reason": "malpractice",
            "locked_at": now
        }},
        upsert=True
    )
    
    auto_submitted = False
    if new_count >= max_count:
        await submit_attempt(attempt_id, student_id, force=True)
        auto_submitted = True
        
    return MalpracticeEventResponse(
        violation_recorded=True,
        strike_number=new_count,
        max_strikes=max_count,
        question_locked=True,
        auto_submitted=auto_submitted,
        restart_required=auto_submitted,
        attempt_id=attempt_id
    )

async def request_admin_restart(attempt_id: str, student_id: str):
    db = get_db()
    attempt = await db.attempts.find_one({"_id": ObjectId(attempt_id)})
    if not attempt or attempt["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)
    if not attempt.get("restart_required"):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Restart not required")
        
    await db.attempts.update_one(
        {"_id": ObjectId(attempt_id)}, 
        {"$set": {"restart_requested_at": datetime.now(timezone.utc)}}
    )
    return {"message": "Restart requested"}

from app.core.security import verify_password
async def admin_restart_attempt(attempt_id: str, request: AdminRestartRequest, student_id: str):
    db = get_db()
    attempt = await db.attempts.find_one({"_id": ObjectId(attempt_id)})
    if not attempt or attempt["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid attempt")
        
    if not attempt.get("restart_required") or not attempt.get("auto_submitted"):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Attempt is not auto-submitted.")
        
    if attempt.get("restart_count", 0) >= 1:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Restart limit reached.")
        
    quiz = await db.quizzes.find_one({"quiz_id": attempt["quiz_id"]})
    admin_id = quiz["created_by"]
    
    if request.admin_restart_key != quiz.get("restart_key"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Restart Key.")
        
    started_at = datetime.now(timezone.utc)
    expires_at = started_at + timedelta(minutes=quiz["duration_minutes"])
    
    question_cursor = db.questions.find({"quiz_id": attempt["quiz_id"]}, {"_id": 1})
    quiz_questions = await question_cursor.to_list(length=None)
    question_order = [str(q["_id"]) for q in quiz_questions]
    random.shuffle(question_order)
    
    new_attempt = {
        "student_id": student_id,
        "quiz_id": attempt["quiz_id"],
        "student_snapshot": attempt["student_snapshot"],
        "parent_attempt_id": attempt_id,
        "status": "in_progress",
        "question_order": question_order,
        "malpractice_count": 0,
        "max_malpractice_count": 3,
        "malpractice_status": "normal",
        "is_locked": False,
        "auto_submitted": False,
        "restart_required": False,
        "restart_count": attempt.get("restart_count", 0) + 1,
        "restart_reason": "Admin approved restart",
        "authorized_by": admin_id,
        "authorized_at": started_at,
        "started_at": started_at,
        "expires_at": expires_at,
        "submitted_at": None,
        "score": None,
        "total_marks": quiz.get("total_marks", 0),
        "percentage": None,
        "result": None,
        "created_at": started_at,
        "updated_at": started_at
    }
    
    result = await db.attempts.insert_one(new_attempt)
    new_attempt_id = str(result.inserted_id)
    
    await db.attempts.update_one({"_id": ObjectId(attempt_id)}, {"$set": {
        "restarted": True,
        "new_attempt_id": new_attempt_id,
        "restart_authorized_at": started_at
    }})
    
    return {"new_attempt_id": new_attempt_id, "message": "Exam restarted successfully."}
