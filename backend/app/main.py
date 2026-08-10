from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.database import connect_to_mongo, close_mongo_connection
from app.routes import auth, quizzes, questions, student_exam, superadmin

app = FastAPI(title="MCQ Examination System", version="1.0.0")

# CORS Configuration for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Update this to the frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_db_client():
    await connect_to_mongo()

@app.on_event("shutdown")
async def shutdown_db_client():
    await close_mongo_connection()

app.include_router(auth.router)
app.include_router(superadmin.router)
app.include_router(quizzes.router)
app.include_router(questions.router)
app.include_router(questions.template_router)
app.include_router(student_exam.router)

@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}
