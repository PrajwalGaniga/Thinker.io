import pytest
import os
from fastapi.testclient import TestClient
from pymongo import MongoClient

# Use the test database as in test_auth.py
os.environ["DATABASE_NAME"] = "mcq_exam_db_test"

from app.main import app
from app.core.config import settings

@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c

admin_token = ""
student_token = ""
created_quiz_id = ""
question_ids = []

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[settings.DATABASE_NAME]
    db.users.drop()
    db.quizzes.drop()
    db.questions.drop()
    
    # Seed admin user
    from app.core.security import hash_password
    from datetime import datetime, timezone
    
    admin_user = {
        "name": settings.ADMIN_NAME,
        "email": settings.ADMIN_EMAIL,
        "password_hash": hash_password(settings.ADMIN_PASSWORD),
        "role": "admin",
        "is_active": True,
        "created_at": datetime.now(timezone.utc)
    }
    db.users.insert_one(admin_user)
    
    yield
    
    mongo_client.close()

def test_1_admin_login(client):
    global admin_token
    response = client.post(
        "/api/auth/login",
        json={
            "email": settings.ADMIN_EMAIL,
            "password": settings.ADMIN_PASSWORD
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["role"] == "admin"
    admin_token = data["access_token"]
    
    # Register/login a student for negative tests
    client.post(
        "/api/auth/register",
        json={
            "name": "Quiz Student",
            "email": "quizstudent@example.com",
            "password": "password123"
        }
    )
    resp = client.post(
        "/api/auth/login",
        json={
            "email": "quizstudent@example.com",
            "password": "password123"
        }
    )
    global student_token
    student_token = resp.json()["access_token"]

def test_2_create_quiz(client):
    global created_quiz_id
    response = client.post(
        "/api/admin/quizzes",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Data Structures Internal Exam",
            "description": "First internal assessment",
            "subject": "Data Structures",
            "duration_minutes": 60,
            "pass_percentage": 40
        }
    )
    assert response.status_code == 201
    data = response.json()["quiz"]
    
    assert data["name"] == "Data Structures Internal Exam"
    assert data["status"] == "draft"
    assert len(data["quiz_id"]) == 7
    assert data["quiz_id"].isalnum()
    
    created_quiz_id = data["quiz_id"]

def test_3_get_admin_quizzes(client):
    response = client.get(
        "/api/admin/quizzes",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()["quizzes"]
    assert len(data) > 0
    assert any(q["quiz_id"] == created_quiz_id for q in data)
    
def test_4_get_single_quiz(client):
    response = client.get(
        f"/api/admin/quizzes/{created_quiz_id}",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["quiz_id"] == created_quiz_id
    assert "question_count" in data
    
def test_5_add_question_1(client):
    response = client.post(
        f"/api/admin/quizzes/{created_quiz_id}/questions",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "question_text": "Which data structure follows FIFO?",
            "options": {
                "A": "Stack",
                "B": "Queue",
                "C": "Tree",
                "D": "Graph"
            },
            "correct_answer": "B",
            "marks": 1
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["question_number"] == 1
    question_ids.append(data["id"])

def test_6_add_multiple_questions(client):
    for i in range(2, 6):
        response = client.post(
            f"/api/admin/quizzes/{created_quiz_id}/questions",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "question_text": f"Question {i}",
                "options": {
                    "A": "Opt A",
                    "B": "Opt B",
                    "C": "Opt C",
                    "D": "Opt D"
                },
                "correct_answer": "A",
                "marks": 1
            }
        )
        assert response.status_code == 201
        data = response.json()
        assert data["question_number"] == i
        question_ids.append(data["id"])

def test_7_get_questions(client):
    response = client.get(
        f"/api/admin/quizzes/{created_quiz_id}/questions",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 5
    for i, q in enumerate(data):
        assert q["question_number"] == i + 1

def test_8_update_question(client):
    q_id = question_ids[0]
    response = client.put(
        f"/api/admin/quizzes/{created_quiz_id}/questions/{q_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "marks": 2
        }
    )
    assert response.status_code == 200
    assert response.json()["marks"] == 2
    
def test_9_delete_question(client):
    q_id_to_delete = question_ids[1] # Delete Q2
    response = client.delete(
        f"/api/admin/quizzes/{created_quiz_id}/questions/{q_id_to_delete}",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    
    question_ids.pop(1)
    
    # Verify sequential numbers
    response = client.get(
        f"/api/admin/quizzes/{created_quiz_id}/questions",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    data = response.json()
    assert len(data) == 4
    for i, q in enumerate(data):
        assert q["question_number"] == i + 1

def test_10_reorder_questions(client):
    # reverse the remaining 4 questions
    reversed_ids = list(reversed(question_ids))
    response = client.put(
        f"/api/admin/quizzes/{created_quiz_id}/questions/reorder",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"question_ids": reversed_ids}
    )
    assert response.status_code == 200
    data = response.json()
    
    # Check that the first element in response is the one that was previously last
    assert data[0]["id"] == reversed_ids[0]
    assert data[0]["question_number"] == 1
    
    # restore original order for simplicity
    client.put(
        f"/api/admin/quizzes/{created_quiz_id}/questions/reorder",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"question_ids": question_ids}
    )

def test_11_invalid_correct_answer(client):
    response = client.post(
        f"/api/admin/quizzes/{created_quiz_id}/questions",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "question_text": "Q",
            "options": {"A": "1", "B": "2", "C": "3", "D": "4"},
            "correct_answer": "E",
            "marks": 1
        }
    )
    assert response.status_code == 422

def test_12_missing_option(client):
    response = client.post(
        f"/api/admin/quizzes/{created_quiz_id}/questions",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "question_text": "Q",
            "options": {"A": "1", "B": "2", "C": "3"},
            "correct_answer": "A",
            "marks": 1
        }
    )
    assert response.status_code == 422

def test_13_invalid_marks(client):
    response = client.post(
        f"/api/admin/quizzes/{created_quiz_id}/questions",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "question_text": "Q",
            "options": {"A": "1", "B": "2", "C": "3", "D": "4"},
            "correct_answer": "A",
            "marks": 0
        }
    )
    assert response.status_code == 422

def test_14_empty_question(client):
    response = client.post(
        f"/api/admin/quizzes/{created_quiz_id}/questions",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "question_text": "",
            "options": {"A": "1", "B": "2", "C": "3", "D": "4"},
            "correct_answer": "A",
            "marks": 1
        }
    )
    assert response.status_code == 422

def test_15_student_attempts_admin(client):
    response = client.get(
        f"/api/admin/quizzes",
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert response.status_code == 403

def test_16_unauthenticated(client):
    response = client.get(f"/api/admin/quizzes")
    assert response.status_code == 401

def test_17_quiz_ownership(client):
    # Register another admin
    client.post(
        "/api/auth/register",
        json={
            "name": "Second Admin",
            "email": "admin2@example.com",
            "password": "password123",
            "role": "admin"
        }
    )
    
    # We must manually set them to admin in DB since registration creates students by default
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[settings.DATABASE_NAME]
    db.users.update_one({"email": "admin2@example.com"}, {"$set": {"role": "admin"}})
    mongo_client.close()
    
    resp = client.post(
        "/api/auth/login",
        json={
            "email": "admin2@example.com",
            "password": "password123"
        }
    )
    admin2_token = resp.json()["access_token"]
    
    # Second admin tries to edit first admin's quiz
    response = client.put(
        f"/api/admin/quizzes/{created_quiz_id}",
        headers={"Authorization": f"Bearer {admin2_token}"},
        json={"name": "Hacked"}
    )
    assert response.status_code == 403

def test_18_delete_quiz(client):
    response = client.delete(
        f"/api/admin/quizzes/{created_quiz_id}",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    
    # verify it's gone
    resp2 = client.get(
        f"/api/admin/quizzes/{created_quiz_id}",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert resp2.status_code == 404

def test_19_mongodb_verification(client):
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[settings.DATABASE_NAME]
    
    # Ensure quiz deleted
    quiz = db.quizzes.find_one({"quiz_id": created_quiz_id})
    assert quiz is None
    
    # Ensure questions deleted
    questions = list(db.questions.find({"quiz_id": created_quiz_id}))
    assert len(questions) == 0
    
    mongo_client.close()
