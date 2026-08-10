from datetime import datetime, timezone
from bson import ObjectId
from fastapi import HTTPException, status
from app.core.database import get_db
from app.schemas.question import QuestionCreate, QuestionUpdate, ReorderQuestionsRequest
import pandas as pd
import io
from fastapi.responses import StreamingResponse
from fastapi import UploadFile

async def _verify_quiz_access(quiz_id: str, current_user_id: str, check_draft: bool = False):
    db = get_db()
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id})
    
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
        
    if quiz["created_by"] != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        
    if check_draft and quiz["status"] != "draft":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Only draft quizzes can be modified")
        
    return quiz

async def get_questions(quiz_id: str, current_user_id: str):
    await _verify_quiz_access(quiz_id, current_user_id)
    
    db = get_db()
    cursor = db.questions.find({"quiz_id": quiz_id}).sort("question_number", 1)
    questions = await cursor.to_list(length=None)
    
    return questions

async def add_question(quiz_id: str, question_data: QuestionCreate, current_user_id: str):
    quiz = await _verify_quiz_access(quiz_id, current_user_id, check_draft=True)
    db = get_db()
    
    # Determine the next question number
    pipeline = [
        {"$match": {"quiz_id": quiz_id}},
        {"$group": {"_id": None, "max_number": {"$max": "$question_number"}}}
    ]
    cursor = db.questions.aggregate(pipeline)
    result = await cursor.to_list(length=1)
    
    next_number = 1
    if result and result[0].get("max_number"):
        next_number = result[0]["max_number"] + 1
        
    new_question = question_data.model_dump()
    new_question["quiz_id"] = quiz_id
    new_question["question_number"] = next_number
    new_question["created_at"] = datetime.now(timezone.utc)
    new_question["updated_at"] = datetime.now(timezone.utc)
    
    insert_result = await db.questions.insert_one(new_question)
    new_question["_id"] = insert_result.inserted_id
    
    # Update total marks in quiz
    await db.quizzes.update_one(
        {"quiz_id": quiz_id}, 
        {
            "$inc": {"total_marks": question_data.marks},
            "$set": {"updated_at": datetime.now(timezone.utc)}
        }
    )
    
    return new_question

async def get_question(quiz_id: str, question_id: str, current_user_id: str):
    await _verify_quiz_access(quiz_id, current_user_id)
    
    db = get_db()
    if not ObjectId.is_valid(question_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid question ID")
        
    question = await db.questions.find_one({"_id": ObjectId(question_id), "quiz_id": quiz_id})
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
        
    return question

async def update_question(quiz_id: str, question_id: str, update_data: QuestionUpdate, current_user_id: str):
    await _verify_quiz_access(quiz_id, current_user_id, check_draft=True)
    
    db = get_db()
    if not ObjectId.is_valid(question_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid question ID")
        
    existing_question = await db.questions.find_one({"_id": ObjectId(question_id), "quiz_id": quiz_id})
    if not existing_question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
        
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if not update_dict:
        return existing_question
        
    update_dict["updated_at"] = datetime.now(timezone.utc)
    
    await db.questions.update_one({"_id": ObjectId(question_id)}, {"$set": update_dict})
    
    # If marks changed, recalculate total marks
    if "marks" in update_dict and update_dict["marks"] != existing_question.get("marks", 0):
        # We need to recalculate total marks for the quiz
        cursor = db.questions.aggregate([
            {"$match": {"quiz_id": quiz_id}},
            {"$group": {"_id": None, "total": {"$sum": "$marks"}}}
        ])
        result = await cursor.to_list(length=1)
        total = result[0]["total"] if result else 0
        await db.quizzes.update_one({"quiz_id": quiz_id}, {"$set": {"total_marks": total, "updated_at": datetime.now(timezone.utc)}})
        
    return await get_question(quiz_id, question_id, current_user_id)

async def delete_question(quiz_id: str, question_id: str, current_user_id: str):
    await _verify_quiz_access(quiz_id, current_user_id, check_draft=True)
    
    db = get_db()
    if not ObjectId.is_valid(question_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid question ID")
        
    question = await db.questions.find_one({"_id": ObjectId(question_id), "quiz_id": quiz_id})
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
        
    await db.questions.delete_one({"_id": ObjectId(question_id)})
    
    # Renormalize question numbers
    cursor = db.questions.find({"quiz_id": quiz_id}).sort("question_number", 1)
    questions = await cursor.to_list(length=None)
    
    total_marks = 0
    for i, q in enumerate(questions):
        expected_number = i + 1
        total_marks += q.get("marks", 0)
        if q["question_number"] != expected_number:
            await db.questions.update_one({"_id": q["_id"]}, {"$set": {"question_number": expected_number}})
            
    # Update total marks
    await db.quizzes.update_one(
        {"quiz_id": quiz_id}, 
        {"$set": {"total_marks": total_marks, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return True

async def reorder_questions(quiz_id: str, reorder_data: ReorderQuestionsRequest, current_user_id: str):
    await _verify_quiz_access(quiz_id, current_user_id, check_draft=True)
    
    db = get_db()
    
    # Fetch all questions for this quiz
    cursor = db.questions.find({"quiz_id": quiz_id})
    questions = await cursor.to_list(length=None)
    
    question_ids = [str(q["_id"]) for q in questions]
    
    # Validate request
    if len(reorder_data.question_ids) != len(questions):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Missing or extra question IDs")
        
    if len(set(reorder_data.question_ids)) != len(reorder_data.question_ids):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Duplicate question IDs")
        
    for q_id in reorder_data.question_ids:
        if q_id not in question_ids:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"Question ID {q_id} does not belong to this quiz")
            
    # Apply new order in two passes to avoid DuplicateKeyError on unique index (quiz_id, question_number)
    # Pass 1: Set to temporary negative values
    for i, q_id in enumerate(reorder_data.question_ids):
        await db.questions.update_one(
            {"_id": ObjectId(q_id)},
            {"$set": {"question_number": -(i + 1)}}
        )
        
    # Pass 2: Set to correct positive values
    for i, q_id in enumerate(reorder_data.question_ids):
        await db.questions.update_one(
            {"_id": ObjectId(q_id)},
            {"$set": {"question_number": i + 1}}
        )
        
    return await get_questions(quiz_id, current_user_id)


def get_csv_template():
    df = pd.DataFrame(columns=["questions", "optionA", "optionB", "optionC", "optionD", "CorrectAnswer", "score"])
    stream = io.StringIO()
    df.to_csv(stream, index=False)
    stream.seek(0)
    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=question_template.csv"}
    )

def get_excel_template():
    df = pd.DataFrame([{
        "questions": "Which data structure follows FIFO?",
        "optionA": "Stack",
        "optionB": "Queue",
        "optionC": "Tree",
        "optionD": "Graph",
        "CorrectAnswer": "B",
        "score": 1
    }])
    stream = io.BytesIO()
    with pd.ExcelWriter(stream, engine="openpyxl") as writer:
        df.to_excel(writer, index=False)
    stream.seek(0)
    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=question_template.xlsx"}
    )

async def parse_and_validate_file(file: UploadFile):
    filename = file.filename.lower()
    if not (filename.endswith('.csv') or filename.endswith('.xlsx') or filename.endswith('.xls')):
        raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Unsupported file format. Please upload CSV or Excel.")
        
    content = await file.read()
    try:
        if filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(content))
        else:
            df = pd.read_excel(io.BytesIO(content))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"Failed to parse file: {str(e)}")
        
    required_columns = ["questions", "optionA", "optionB", "optionC", "optionD", "CorrectAnswer", "score"]
    missing_cols = [col for col in required_columns if col not in df.columns]
    
    if missing_cols:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"Missing columns:\n" + "\n".join(missing_cols))
        
    if df.empty:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="File is empty or contains no data rows.")
        
    errors = []
    parsed_questions = []
    
    for index, row in df.iterrows():
        row_num = index + 2  # +2 because index is 0-based and row 1 is header
        try:
            q_text = str(row["questions"]).strip()
            optA = str(row["optionA"]).strip()
            optB = str(row["optionB"]).strip()
            optC = str(row["optionC"]).strip()
            optD = str(row["optionD"]).strip()
            ans = str(row["CorrectAnswer"]).strip().upper()
            
            # Handle float issues or NaN
            if q_text.lower() == 'nan' or not q_text:
                errors.append(f"Row {row_num}: questions is empty.")
                continue
            if optA.lower() == 'nan' or not optA:
                errors.append(f"Row {row_num}: optionA is empty.")
            if optB.lower() == 'nan' or not optB:
                errors.append(f"Row {row_num}: optionB is empty.")
            if optC.lower() == 'nan' or not optC:
                errors.append(f"Row {row_num}: optionC is empty.")
            if optD.lower() == 'nan' or not optD:
                errors.append(f"Row {row_num}: optionD is empty.")
                
            if ans not in ['A', 'B', 'C', 'D']:
                errors.append(f"Row {row_num}: CorrectAnswer must be A, B, C or D.")
                
            score = row["score"]
            try:
                score = float(score)
                if pd.isna(score) or score <= 0:
                    errors.append(f"Row {row_num}: score must be greater than 0.")
            except:
                errors.append(f"Row {row_num}: score must be numeric.")
                
            if not errors:
                parsed_questions.append({
                    "question_text": q_text,
                    "options": {"A": optA, "B": optB, "C": optC, "D": optD},
                    "correct_answer": ans,
                    "marks": int(score)
                })
        except Exception as e:
            errors.append(f"Row {row_num}: Unexpected error processing row.")
            
    return parsed_questions, errors

async def preview_import_questions(quiz_id: str, file: UploadFile, current_user_id: str):
    await _verify_quiz_access(quiz_id, current_user_id, check_draft=True)
    parsed_questions, errors = await parse_and_validate_file(file)
    return {
        "questions": parsed_questions,
        "errors": errors
    }

async def import_questions(quiz_id: str, file: UploadFile, current_user_id: str):
    quiz = await _verify_quiz_access(quiz_id, current_user_id, check_draft=True)
    
    parsed_questions, errors = await parse_and_validate_file(file)
    
    if errors:
        error_msg = "Import failed.\n\n" + "\n".join(errors)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=error_msg)
        
    if not parsed_questions:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="No valid questions found to import.")
        
    db = get_db()
    
    # Get max question number
    pipeline = [
        {"$match": {"quiz_id": quiz_id}},
        {"$group": {"_id": None, "max_number": {"$max": "$question_number"}}}
    ]
    cursor = db.questions.aggregate(pipeline)
    result = await cursor.to_list(length=1)
    
    next_number = 1
    if result and result[0].get("max_number"):
        next_number = result[0]["max_number"] + 1
        
    total_new_marks = 0
    docs_to_insert = []
    
    now = datetime.now(timezone.utc)
    
    for q_data in parsed_questions:
        doc = {
            "quiz_id": quiz_id,
            "question_number": next_number,
            "question_text": q_data["question_text"],
            "options": q_data["options"],
            "correct_answer": q_data["correct_answer"],
            "marks": q_data["marks"],
            "created_at": now,
            "updated_at": now
        }
        docs_to_insert.append(doc)
        total_new_marks += q_data["marks"]
        next_number += 1
        
    if docs_to_insert:
        await db.questions.insert_many(docs_to_insert)
        
        await db.quizzes.update_one(
            {"quiz_id": quiz_id}, 
            {
                "$inc": {"total_marks": total_new_marks, "question_count": len(docs_to_insert)},
                "$set": {"updated_at": now}
            }
        )
        
    return {
        "message": "Questions imported successfully",
        "quiz_id": quiz_id,
        "questions_added": len(docs_to_insert)
    }
