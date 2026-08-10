# Thinker.io Development Roadmap

**Date:** 2026-08-10

This roadmap is based on the findings of the comprehensive technical audit. It prioritizes bug fixes and stability before layering on new features.

---

## Phase 1 — Fix Critical Problems (Immediate Priority)

1. **Fix `UserLogin` Schema (Backend)**
   - Remove `role: str` from `app/schemas/auth.py`. 
   - Update `app/services/auth_service.py` to handle the role inference automatically from the database.
2. **Repair Pytest Suite (Backend)**
   - After the schema fix, verify that all 49 backend tests pass successfully.
   - Refactor `pytest` database connections to match `motor` async logic instead of `pymongo` (optional but recommended for consistency).
3. **Fix `seed_admin.py` Encoding Crash (Backend)**
   - Add explicit `encoding="utf-8"` standard output handlers or replace console emojis with standard text to prevent crashes on Windows environments.

## Phase 2 — Complete MVP (Short Term)

1. **Implement CSV/XLSX Bulk Upload (Full Stack)**
   - Create actual `POST /api/admin/question-import` endpoints to accept file uploads.
   - Parse CSV/Excel logic using `pandas` (already in `requirements.txt`).
   - Wire up the React Admin UI to support drag-and-drop file ingestion.
2. **Admin Reporting Dashboard (Full Stack)**
   - Create endpoints for the Admin to query all attempts across a quiz.
   - Display a scoreboard, pass/fail ratios, and aggregate statistics in the frontend.

## Phase 3 — Production Hardening (Medium Term)

1. **Server-Side Timer Enforcement (Backend)**
   - Add strict server-side validation against `expires_at` when `submit_attempt` is called. Currently, if a student manipulates the frontend JS, they might bypass time limits.
2. **Malpractice Hardening (Full Stack)**
   - Prevent API blocking: If the frontend cannot communicate with `/malpractice` for X seconds, pause the exam or record a server-side strike.
3. **Pydantic V2 Migration (Backend)**
   - Replace all instances of `class Config:` with `model_config = ConfigDict(...)` to eliminate startup deprecation warnings and future-proof the application.

## Phase 4 — UI/UX (Ongoing)

1. **Loading and Error States (Frontend)**
   - Implement global Axios interceptors to handle `401 Unauthorized` responses by automatically redirecting to the `/login` page.
   - Add skeleton loaders and robust toaster notifications for quiz creation, question edits, and exam saving.

## Phase 5 — Advanced Features (Future)

1. **Randomized Question Banks**
   - Allow admins to upload 100 questions and have the system randomly select 50 per student attempt to mitigate cheating.
2. **Advanced Proctoring**
   - Integrate webcam snapshots or audio monitoring for high-stakes exams.
3. **Excel Export of Results**
   - Allow admins to download `.xlsx` files summarizing student scores, attempt durations, and malpractice logs.
