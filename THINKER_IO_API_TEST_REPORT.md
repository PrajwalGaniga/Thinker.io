# Thinker.io API Test Report

**Test Date:** 2026-08-10

## Overview
This report details the dynamic API testing performed against the live backend server (`localhost:8000`), as well as insights from the automated test suite (`pytest`) in `backend/tests/`.

---

## 1. Automated Test Suite Execution (pytest)

**Command:** `venv/Scripts/python -m pytest`
**Total Tests:** 49
**Passed:** 7
**Failed:** 42
**Warnings:** 12

### Critical Failure Analysis
Almost all failures (42) stem from HTTP 422 (Unprocessable Entity) errors. 
- **Cause:** The `UserLogin` Pydantic schema (`app/schemas/auth.py:9`) strictly requires the `role` field.
- **Impact:** The `test_auth.py`, `test_quizzes.py`, and `test_student_exam.py` files do not include the `role` field in their `POST /api/auth/login` payload. This instantly fails the login step, cascading failures across all subsequent tests that require authentication.

---

## 2. Live API Testing (Dynamic)

We ran a custom asynchronous python script using `httpx` to validate that the backend logic is structurally sound when the correct payload is supplied.

| Method | Endpoint | Payload / Config | Expected | Actual Status | Result |
| ------ | -------- | ---------------- | -------- | ------------- | ------ |
| GET | `/health` | None | 200 | 200 | **PASS** |
| POST | `/api/auth/register`| `name`, `email`, `password` | 201 | 201 | **PASS** |
| POST | `/api/auth/login` | `email`, `password`, `role` | 200 | 200 | **PASS** |
| GET | `/api/auth/me` | Valid Student JWT Token | 200 | 200 | **PASS** |
| GET | `/api/admin/quizzes`| Valid Student JWT Token | 403 | 403 | **PASS** |

### Detailed Live Test Output:

```json
--- Health Check ---
Status Code: 200
Response: { "status": "ok" }

--- Student Registration ---
Status Code: 201
Response: {
  "message": "Registration successful",
  "user": {
    "id": "6a79d1a42075dcb5eb6fc6da",
    "name": "Live Test Student",
    "email": "live_student@example.com",
    "role": "student",
    "is_active": true
  }
}

--- Student Login ---
Status Code: 200
Response: {
  "access_token": "eyJhbGci...",
  "token_type": "bearer",
  "user": {
    "id": "6a79d1a42075dcb5eb6fc6da",
    "name": "Live Test Student",
    "email": "live_student@example.com",
    "role": "student"
  }
}

--- Student Accessing Admin Route ---
Status Code: 403
Response: {
  "detail": "Not enough privileges"
}
```

---

## 3. Findings & Recommendations

1. **Bug Fix:** Remove `role` from the `UserLogin` schema. The backend should verify credentials and retrieve the `role` from the MongoDB `users` collection to issue the correct JWT. A client should not dictate their role during login.
2. **Schema Deprecations:** The tests surface numerous warnings for `pydantic.BaseModel.Config` being deprecated. Update models to use Pydantic V2 `model_config = ConfigDict(populate_by_name=True, arbitrary_types_allowed=True)`.
3. **Database Test Setup:** Test scripts currently use synchronous `pymongo` to drop tables during setup. This is acceptable, but replacing it with async Motor setups in a `pytest.fixture` would unify the tech stack.
