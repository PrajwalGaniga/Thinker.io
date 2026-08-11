import pytest
import os
import time
from fastapi.testclient import TestClient
from pymongo import MongoClient
from datetime import datetime, timezone, timedelta
from bson import ObjectId

os.environ["DATABASE_NAME"] = "mcq_exam_db_test"

from app.main import app
from app.core.config import settings

@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c

admin_token = ""
student_token = ""
student2_token = ""
quiz_code = ""
attempt_id = ""
question_ids = []

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[settings.DATABASE_NAME]
    db.users.drop()
    db.quizzes.drop()
    db.questions.drop()
    db.attempts.drop()
    db.answers.drop()
    
    from app.core.security import hash_password
    
    # Create admin
    db.users.insert_one({
        "name": settings.ADMIN_NAME,
        "email": settings.ADMIN_EMAIL,
        "password_hash": hash_password(settings.ADMIN_PASSWORD),
        "role": "admin",
        "is_active": True,
        "created_at": datetime.now(timezone.utc)
    })
    
    yield
    
    mongo_client.close()

def test_0_setup_prerequisites(client):
    # Admin login
    global admin_token, quiz_code, question_ids
    resp = client.post("/api/auth/login", json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD})
    admin_token = resp.json()["access_token"]
    
    # Create quiz
    resp = client.post("/api/admin/quizzes", headers={"Authorization": f"Bearer {admin_token}"}, json={
        "name": "Data Structures Internal",
        "subject": "CS",
        "duration_minutes": 60,
        "pass_percentage": 50
    })
    quiz_code = resp.json()["quiz"]["quiz_id"]
    
    # Create questions
    for i in range(1, 4):
        resp = client.post(f"/api/admin/quizzes/{quiz_code}/questions", headers={"Authorization": f"Bearer {admin_token}"}, json={
            "question_text": f"Question {i}",
            "options": {"A": "1", "B": "2", "C": "3", "D": "4"},
            "correct_answer": "B",
            "marks": 2
        })
        assert resp.status_code == 201
        question_ids.append(resp.json()["id"])
        
    # Publish quiz
    resp = client.patch(f"/api/admin/quizzes/{quiz_code}/publish", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200, resp.json()

def test_1_student_login(client):
    global student_token
    # Register student
    client.post("/api/auth/register", json={
        "name": "Prajwal",
        "email": "prajwal@test.com",
        "password": "password123"
    })
    
    resp = client.post("/api/auth/login", json={
        "email": "prajwal@test.com",
        "password": "password123"
    })
    assert resp.status_code == 200
    student_token = resp.json()["access_token"]
    assert resp.json()["user"]["role"] == "student"

def test_2_verify_valid_quiz(client):
    resp = client.post("/api/student/quizzes/verify", headers={"Authorization": f"Bearer {student_token}"}, json={
        "quiz_code": quiz_code
    })
    assert resp.status_code == 200, resp.json()
    assert resp.json()["quiz_id"] == quiz_code

def test_3_invalid_quiz_code(client):
    resp = client.post("/api/student/quizzes/verify", headers={"Authorization": f"Bearer {student_token}"}, json={
        "quiz_code": "INVALID"
    })
    assert resp.status_code == 404

def test_4_draft_quiz(client):
    # Create a draft quiz
    resp = client.post("/api/admin/quizzes", headers={"Authorization": f"Bearer {admin_token}"}, json={
        "name": "Draft Quiz", "subject": "CS", "duration_minutes": 60, "pass_percentage": 50
    })
    draft_code = resp.json()["quiz"]["quiz_id"]
    
    resp2 = client.post("/api/student/quizzes/verify", headers={"Authorization": f"Bearer {student_token}"}, json={
        "quiz_code": draft_code
    })
    assert resp2.status_code == 409

def test_5_start_attempt(client):
    global attempt_id
    resp = client.post(f"/api/student/quizzes/{quiz_code}/start", headers={"Authorization": f"Bearer {student_token}"}, json={
        "roll_number": "CSD001",
        "class_name": "3CSD",
        "college_name": "ABC"
    })
    assert resp.status_code == 201, resp.json()
    attempt_id = resp.json()["attempt_id"]
    assert resp.json()["quiz_id"] == quiz_code
    assert "started_at" in resp.json()

def test_6_get_questions(client):
    resp = client.get(f"/api/student/attempts/{attempt_id}/questions", headers={"Authorization": f"Bearer {student_token}"})
    assert resp.status_code == 200
    questions = resp.json()
    assert len(questions) == 3
    for q in questions:
        assert "correct_answer" not in q
        assert "question_text" in q

def test_7_save_answer(client):
    resp = client.put(f"/api/student/attempts/{attempt_id}/answers/{question_ids[0]}", headers={"Authorization": f"Bearer {student_token}"}, json={
        "selected_answer": "B"
    })
    assert resp.status_code == 200
    assert resp.json()["selected_answer"] == "B"

def test_8_change_answer(client):
    resp = client.put(f"/api/student/attempts/{attempt_id}/answers/{question_ids[0]}", headers={"Authorization": f"Bearer {student_token}"}, json={
        "selected_answer": "C"
    })
    assert resp.status_code == 200
    assert resp.json()["selected_answer"] == "C"

def test_9_resume_attempt(client):
    resp = client.get(f"/api/student/attempts/{attempt_id}", headers={"Authorization": f"Bearer {student_token}"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["answered_count"] == 1
    assert data["answers"][question_ids[0]] == "C"

def test_10_submit(client):
    # Answer another correctly to get some marks
    client.put(f"/api/student/attempts/{attempt_id}/answers/{question_ids[1]}", headers={"Authorization": f"Bearer {student_token}"}, json={
        "selected_answer": "B"
    })
    
    resp = client.post(f"/api/student/attempts/{attempt_id}/submit", headers={"Authorization": f"Bearer {student_token}"})
    assert resp.status_code == 200
    res = resp.json()
    assert res["result"]["score"] == 2 # 1 wrong (C), 1 correct (B), 1 unanswered
    assert res["result"]["percentage"] == 33.33333333333333

def test_11_result(client):
    resp = client.get(f"/api/student/attempts/{attempt_id}/result", headers={"Authorization": f"Bearer {student_token}"})
    assert resp.status_code == 200
    assert resp.json()["result"]["score"] == 2

def test_12_review(client):
    resp = client.get(f"/api/student/attempts/{attempt_id}/review", headers={"Authorization": f"Bearer {student_token}"})
    assert resp.status_code == 200
    review = resp.json()
    assert len(review) == 3
    assert review[0]["correct_answer"] == "B"
    assert review[0]["selected_answer"] == "C"
    assert review[0]["result"] == "incorrect"
    
def test_13_modify_after_submission(client):
    resp = client.put(f"/api/student/attempts/{attempt_id}/answers/{question_ids[2]}", headers={"Authorization": f"Bearer {student_token}"}, json={
        "selected_answer": "A"
    })
    assert resp.status_code == 409

def test_14_submit_twice(client):
    resp = client.post(f"/api/student/attempts/{attempt_id}/submit", headers={"Authorization": f"Bearer {student_token}"})
    assert resp.status_code == 409

def test_15_another_student(client):
    global student2_token
    client.post("/api/auth/register", json={
        "name": "Hacker", "email": "hacker@test.com", "password": "password123"
    })
    resp = client.post("/api/auth/login", json={"email": "hacker@test.com", "password": "password123"})
    student2_token = resp.json()["access_token"]
    
    resp2 = client.get(f"/api/student/attempts/{attempt_id}", headers={"Authorization": f"Bearer {student2_token}"})
    assert resp2.status_code == 403

def test_16_multiple_attempt(client):
    resp = client.post(f"/api/student/quizzes/{quiz_code}/start", headers={"Authorization": f"Bearer {student_token}"}, json={
        "roll_number": "CSD001", "class_name": "3CSD", "college_name": "ABC"
    })
    assert resp.status_code == 409

def test_17_invalid_answer(client):
    # Student2 starts their own attempt to test this
    resp = client.post(f"/api/student/quizzes/{quiz_code}/start", headers={"Authorization": f"Bearer {student2_token}"}, json={
        "roll_number": "CSD002", "class_name": "3CSD", "college_name": "ABC"
    })
    att2_id = resp.json()["attempt_id"]
    
    resp2 = client.put(f"/api/student/attempts/{att2_id}/answers/{question_ids[0]}", headers={"Authorization": f"Bearer {student2_token}"}, json={
        "selected_answer": "E"
    })
    assert resp2.status_code == 422

def test_18_timer(client):
    # Create a 1-minute test quiz
    resp = client.post("/api/admin/quizzes", headers={"Authorization": f"Bearer {admin_token}"}, json={
        "name": "Short Quiz", "subject": "CS", "duration_minutes": 1, "pass_percentage": 50
    })
    short_code = resp.json()["quiz"]["quiz_id"]
    
    # Add question
    client.post(f"/api/admin/quizzes/{short_code}/questions", headers={"Authorization": f"Bearer {admin_token}"}, json={
        "question_text": "Q", "options": {"A": "1", "B": "2", "C": "3", "D": "4"}, "correct_answer": "A", "marks": 1
    })
    
    # Publish
    client.patch(f"/api/admin/quizzes/{short_code}/publish", headers={"Authorization": f"Bearer {admin_token}"})
    
    # Student2 starts
    resp2 = client.post(f"/api/student/quizzes/{short_code}/start", headers={"Authorization": f"Bearer {student2_token}"}, json={
        "roll_number": "CSD002", "class_name": "3CSD", "college_name": "ABC"
    })
    att3_id = resp2.json()["attempt_id"]
    
    # Fast forward time manually in mongo
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[settings.DATABASE_NAME]
    past_time = datetime.now(timezone.utc) - timedelta(minutes=2)
    db.attempts.update_one({"_id": ObjectId(att3_id)}, {"$set": {"expires_at": past_time}})
    mongo_client.close()
    
    # Try submitting answer
    resp3 = client.put(f"/api/student/attempts/{att3_id}/answers/{question_ids[0]}", headers={"Authorization": f"Bearer {student2_token}"}, json={
        "selected_answer": "A"
    })
    assert resp3.status_code == 409
    
def test_19_mongodb_verification():
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[settings.DATABASE_NAME]
    
    assert db.attempts.count_documents({}) >= 2
    assert db.answers.count_documents({}) >= 1
    mongo_client.close()

def test_20_question_shuffling(client):
    # Create a quiz with 20 questions
    resp = client.post("/api/admin/quizzes", headers={"Authorization": f"Bearer {admin_token}"}, json={
        "name": "Shuffling Quiz", "subject": "CS", "duration_minutes": 60, "pass_percentage": 50
    })
    shuffle_quiz_code = resp.json()["quiz"]["quiz_id"]
    
    for i in range(20):
        client.post(f"/api/admin/quizzes/{shuffle_quiz_code}/questions", headers={"Authorization": f"Bearer {admin_token}"}, json={
            "question_text": f"Q{i}", "options": {"A": "1", "B": "2", "C": "3", "D": "4"}, "correct_answer": "A", "marks": 1
        })
    client.patch(f"/api/admin/quizzes/{shuffle_quiz_code}/publish", headers={"Authorization": f"Bearer {admin_token}"})
    
    orders = []
    
    for i in range(5):
        client.post("/api/auth/register", json={
            "name": f"Student {i}", "email": f"student{i}@test.com", "password": "password123"
        })
        resp = client.post("/api/auth/login", json={"email": f"student{i}@test.com", "password": "password123"})
        tok = resp.json()["access_token"]
        
        resp2 = client.post(f"/api/student/quizzes/{shuffle_quiz_code}/start", headers={"Authorization": f"Bearer {tok}"}, json={
            "roll_number": f"R{i}", "class_name": "CS", "college_name": "ABC"
        })
        att_id = resp2.json()["attempt_id"]
        
        resp3 = client.get(f"/api/student/attempts/{att_id}/questions", headers={"Authorization": f"Bearer {tok}"})
        questions = resp3.json()
        
        order = [q["id"] for q in questions]
        orders.append(order)
        print(f"\nStudent {i} Question Order:")
        for idx, qid in enumerate(order):
            print(f"  {idx + 1}. {qid}")
        
        # Test refreshing keeps same order
        resp4 = client.get(f"/api/student/attempts/{att_id}/questions", headers={"Authorization": f"Bearer {tok}"})
        assert [q["id"] for q in resp4.json()] == order
        
    # Check that at least two orders are different (probability of all being same for 20 questions is ~0)
    unique_orders = set(tuple(o) for o in orders)
    assert len(unique_orders) > 1
