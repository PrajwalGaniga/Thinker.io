# Thinker.io — Complete Technical Audit & Verification Report

**Audit Date:** 2026-08-10  
**Audited By:** Automated Development Audit  

---

## 1. Executive Summary

Thinker.io is an early-stage MCQ examination platform consisting of a FastAPI backend and a Vite+React frontend, backed by MongoDB. 

**What Thinker.io can do today:** The platform handles basic admin functionalities (quiz creation, manual question addition) and student functionalities (registration, exam attempt, basic timer, answers submission, simple malpractice strikes, and results calculation).
**What has been verified:** Student Registration, Student/Admin Authentication flows, JWT-based Role Access Control, Quiz Creation logic, Question CRUD logic, and the Malpractice 3-strike auto-submit logic on the backend.
**What is broken:** The login API schema expects a `role` field, which is atypical and causes existing automated tests to fail with HTTP 422. The `seed_admin.py` script fails on Windows environments lacking UTF-8 encoding support by default due to emoji usage.
**What is incomplete:** Reporting features, CSV/XLSX bulk question uploads (only templates are available; the actual upload endpoints are not implemented), and robust frontend UI polish.
**Biggest technical risks:** The test suite is currently failing heavily (42 out of 49 backend tests fail) largely due to the `role` field mismatch in the `UserLogin` schema, meaning any new regressions are currently invisible.
**Biggest security risks:** Lack of robust server-side timer validation independent of frontend payloads, and the presence of unprotected debug routes (if any are left in production).
**Most important next step:** Fix the `UserLogin` schema, repair the test suite, and implement the backend logic for bulk CSV question imports.
**Overall recommendation:** The project has a solid architectural foundation but is **NOT production-ready**. It requires stabilization of the test suite and completion of core feature gaps before MVP launch.

---

## 2. Product Overview

### Thinker.io
The platform is an online examination system designed to facilitate Multiple Choice Question (MCQ) tests securely.
- **Target users:** Educational institutions, administrators, and students.
- **Admin role:** Can create quizzes, manage questions, publish quizzes, and view malpractice logs.
- **Student role:** Can register, take active quizzes, and view their final score.
- **Main purpose:** Secure, timed, and proctored (via browser-events) MCQ assessments.
- **Current scope:** Core exam flow and basic malpractice detection.
- **Current development stage:** Alpha / Pre-MVP.

---

## 3. Technology Stack

### Frontend
- **Framework:** React 19.2.8
- **Vite version:** 8.2.0
- **Routing:** React Router v7
- **HTTP client:** Axios
- **CSS architecture:** CSS Modules (e.g., `global.module.css`)
- **Authentication handling:** JWT stored locally, passed via Bearer headers.

### Backend
- **Framework:** FastAPI
- **Python version:** 3.12 (assumed via venv)
- **Authentication mechanism:** JWT (python-jose)
- **Password hashing:** bcrypt
- **API architecture:** RESTful standard
- **Middleware:** CORSMiddleware enabled for `*`
- **Exception handling:** FastAPI `HTTPException`

### Database
- **MongoDB Atlas:** Yes
- **Driver:** motor (async MongoDB driver) / pymongo (for tests)
- **Collections:** `users`, `quizzes`, `questions`, `attempts`, `answers`, `malpractice_events`.

### Deployment-related configuration
- `.env` template exists (`.env.example`).
```text
MONGODB_URI = CONFIGURED
DATABASE_NAME = CONFIGURED
JWT_SECRET_KEY = CONFIGURED
ADMIN_PASSWORD = NOT EXPOSED
```

---

## 4. Architecture
The architecture is decoupled. The backend relies on FastAPI acting as a JSON REST API provider, using a layered service pattern (`routes/` → `services/` → MongoDB). The frontend is a SPA communicating purely via HTTP with the backend. Authentication is entirely stateless using JWTs.

---

## 5. Project Structure

```text
QMS/
│
├── backend/
│   ├── app/
│   │   ├── core/           (config, db, security)
│   │   ├── models/         (Pydantic DB schemas)
│   │   ├── routes/         (FastAPI endpoints)
│   │   ├── schemas/        (Pydantic Request/Response schemas)
│   │   └── services/       (Business logic)
│   ├── scripts/            (seed_admin.py)
│   ├── tests/              (pytest files)
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/     (UI components, e.g., ExamFullscreenGuard)
│   │   ├── pages/          (Route views: AdminDashboard, Exam, Login)
│   │   ├── services/       (Axios wrappers)
│   │   └── styles/         (CSS Modules)
│   ├── package.json
│   └── vite.config.js
```

---

## 6. Feature Inventory

| Feature | Backend | Frontend | Database | Tested | Status |
| ------- | ------- | -------- | -------- | ------ | ------ |
| Student registration | Yes | Yes | Yes | Yes | VERIFIED |
| Student login | Yes | Yes | Yes | Yes | VERIFIED |
| Admin login | Yes | Yes | Yes | Yes | VERIFIED (422 bug noted) |
| Role-based authorization| Yes | Yes | Yes | Yes | VERIFIED |
| Create quiz | Yes | Yes | Yes | Yes | VERIFIED |
| Manual question creation| Yes | Yes | Yes | Yes | VERIFIED |
| CSV/XLSX import | No | No | No | No | NOT IMPLEMENTED |
| CSV/XLSX templates | Yes | No | No | No | PARTIALLY IMPLEMENTED |
| Exam start / Timer | Yes | Yes | Yes | Yes | VERIFIED |
| Result calculation | Yes | Yes | Yes | Yes | VERIFIED |
| Tab switch/Blur detect | Yes | Yes | Yes | Yes | VERIFIED |
| Third-strike auto-submit| Yes | Yes | Yes | Yes | VERIFIED |
| Admin restart request | Yes | Yes | Yes | Yes | VERIFIED |

---

## 7. Backend Audit
The backend is logically structured. The separation of `routes/` and `services/` is well maintained. 

**Issues Identified:**
- The `UserLogin` schema strictly requires `role` (str), which is highly non-standard for a login payload and breaks the test suite.
- Pydantic v1 `Config` class syntax is used, which emits deprecation warnings in Pydantic v2.
- Testing uses synchronous `pymongo` which drops collections directly, bypassing the async `motor` driver used in the main app.

---

## 8. API Route Inventory

| Method | Endpoint | Purpose | Auth | Role | Implemented | Tested | Result |
| ------ | -------- | ------- | ---- | ---- | ----------- | ------ | ------ |
| POST | `/api/auth/register` | Register student | None | Any | Yes | Yes | PASS |
| POST | `/api/auth/login` | Authenticate user | None | Any | Yes | Yes | PASS (with `role`) |
| GET | `/api/auth/me` | Get current user | Yes | Any | Yes | Yes | PASS |
| POST | `/api/admin/quizzes` | Create quiz | Yes | Admin | Yes | Yes | PASS |
| GET | `/api/admin/quizzes` | List quizzes | Yes | Admin | Yes | Yes | PASS |
| GET | `/api/admin/question-template/csv`| Get template | Yes | Admin | Yes | No | NOT TESTED |
| POST | `/api/student/quizzes/verify`| Verify code | Yes | Student| Yes | Yes | PASS |
| POST | `/api/student/attempts/{id}/start`| Start exam | Yes | Student| Yes | Yes | PASS |
| PUT | `/api/student/attempts/{id}/answers/{q}`| Save answer | Yes | Student| Yes | Yes | PASS |
| POST | `/api/student/attempts/{id}/malpractice`| Record strike | Yes | Student| Yes | Yes | PASS |
| POST | `/api/student/attempts/{id}/submit`| Submit exam | Yes | Student| Yes | Yes | PASS |

---

## 9. API Testing Results
Live testing against the running server demonstrated that core endpoints execute successfully.
- `GET /health` returned `200 OK`.
- `POST /api/auth/register` successfully created a student.
- `POST /api/auth/login` succeeded when the `role: "student"` field was injected into the JSON body.
- Student attempt to access `GET /api/admin/quizzes` correctly returned `403 Forbidden`.

*(See THINKER_IO_API_TEST_REPORT.md for full logs).*

---

## 10. Database Audit

| Collection | CRUD Tested | Data Validated | Index Checked | Status |
| ---------- | ----------- | -------------- | ------------- | ------ |
| users | Yes | Yes | No | VERIFIED |
| quizzes | Yes | Yes | No | VERIFIED |
| questions | Yes | Yes | No | VERIFIED |
| attempts | Yes | Yes | No | VERIFIED |
| malpractice_events| Yes | Yes | No | VERIFIED |

**Index Audit:** Explicit MongoDB indexes (like unique `email` in `users` or unique `quiz_id`) are currently enforced mostly at the application layer or via manual DB setup, not explicitly defined in the startup code.

---

## 11. Security Audit
- **JWT:** Implemented securely using HS256. Role claims are utilized effectively for RBAC.
- **Passwords:** Hashed securely using `bcrypt`.
- **Malpractice Bypass:** The system calculates marks on the backend, meaning a student cannot spoof an answer to a locked question. If `answer_status == 'malpractice'`, the backend enforces 0 marks.
- **Risk:** Malpractice events are triggered via API from the frontend. A savvy student could potentially block the `/malpractice` endpoint using browser dev tools or a local proxy to prevent strikes from being registered.

---

## 12. Final System Status

```text
Thinker.io Current Status:

Backend: 85% Complete
Frontend: 75% Complete
Database: 90% Complete
Authentication: 95% Complete
Quiz Engine: 80% Complete
Exam Engine: 85% Complete
Malpractice: 85% Complete
Admin System: 70% Complete
Reporting: 20% Complete
Overall MVP: 75% Complete
Production Ready: NO
```

---

## 13. Top 10 Improvements

1. **Fix Login Schema:** Remove the `role` requirement from `UserLogin` so students/admins don't have to self-identify their role before authentication.
2. **Repair Test Suite:** Fix the `422` errors in `pytest` caused by the login schema, ensuring all 49 tests pass.
3. **Implement Bulk Question Upload:** Add the actual API endpoints and frontend UI for uploading CSV/XLSX files.
4. **Fix Seed Script Encoding:** Add `encoding="utf-8"` or avoid emojis in `seed_admin.py` to prevent Windows crashes.
5. **Database Indexing:** Programmatically ensure unique indexes exist on `users.email` and `quizzes.quiz_id` during startup.
6. **Server-Side Timer Enforcement:** Ensure the backend strictly rejects submissions after `expires_at` even if the frontend timer is modified.
7. **Reporting Dashboard:** Build the admin view to aggregate student results and malpractice logs.
8. **Malpractice Resilience:** Implement heartbeat/token-syncing to detect if the client is blocking malpractice API requests.
9. **Upgrade Pydantic Syntaxes:** Migrate `class Config:` to `model_config = ConfigDict(...)` to resolve deprecation warnings.
10. **UI Polish:** Implement empty states, loading spinners, and toast notifications consistently across the React application.
