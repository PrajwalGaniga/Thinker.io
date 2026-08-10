import pytest
import os
from fastapi.testclient import TestClient
from pymongo import MongoClient

# Set testing environment variables before importing app
os.environ["DATABASE_NAME"] = "mcq_exam_db_test"

from app.main import app
from app.core.config import settings
from app.core.security import hash_password
from datetime import datetime, timezone

@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c

student_token = ""

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    # We use a synchronous pymongo client just for test setup/teardown
    # This avoids all asyncio loop conflict issues with TestClient
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[settings.DATABASE_NAME]
    
    # Drop test database collections
    db.users.drop()
    
    # Seed admin user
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
    
    # Teardown
    mongo_client.close()

def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

def test_1_admin_login(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": settings.ADMIN_EMAIL,
            "password": settings.ADMIN_PASSWORD
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "admin"
    assert data["user"]["email"] == settings.ADMIN_EMAIL

def test_2_student_registration(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test Student",
            "email": "student001@example.com",
            "password": "student123"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["message"] == "Registration successful"
    assert data["user"]["name"] == "Test Student"
    assert data["user"]["email"] == "student001@example.com"
    assert data["user"]["role"] == "student"

def test_3_student_login(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "student001@example.com",
            "password": "student123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "student"
    
    global student_token
    student_token = data["access_token"]

def test_4_current_user(client):
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "student"
    assert data["email"] == "student001@example.com"

def test_5_duplicate_registration(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Another Student",
            "email": "student001@example.com",
            "password": "password456"
        }
    )
    assert response.status_code == 409
    assert response.json()["detail"] == "Email already registered"

def test_6_wrong_password(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "student001@example.com",
            "password": "wrongpassword"
        }
    )
    assert response.status_code == 401
    assert "Incorrect email or password" in response.json()["detail"]

def test_7_student_cannot_become_admin(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Fake Admin",
            "email": "fakeadmin@example.com",
            "password": "password123",
            "role": "admin"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["user"]["role"] == "student"

def test_8_admin_role_verification(client):
    login_response = client.post(
        "/api/auth/login",
        json={
            "email": settings.ADMIN_EMAIL,
            "password": settings.ADMIN_PASSWORD
        }
    )
    token = login_response.json()["access_token"]
    
    me_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert me_response.status_code == 200
    assert me_response.json()["role"] == "admin"
    
def test_9_mongodb_verification():
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[settings.DATABASE_NAME]
    
    student = db.users.find_one({"email": "student001@example.com"})
    assert student is not None
    assert student["role"] == "student"
    assert "password_hash" in student
    assert "password" not in student
    assert student["password_hash"] != "student123"
    
    mongo_client.close()
