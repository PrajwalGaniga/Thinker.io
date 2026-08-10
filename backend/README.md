# MCQ Examination System - Backend

This is the backend for the MCQ Examination System, built with FastAPI and MongoDB.

## Module 1 - Authentication

Features implemented:
- User registration
- User login with JWT
- Role-based access control (student, admin)

## Setup Instructions

### 1. Create a virtual environment
```bash
python -m venv venv
```

### 2. Activate the virtual environment
Windows:
```bash
venv\Scripts\activate
```
macOS/Linux:
```bash
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure environment variables
Create a `.env` file based on `.env.example` (or use the one already provided) and fill in your MongoDB Atlas connection string and other secrets.

### 5. Seed the database with the default Admin user
```bash
python scripts/seed_admin.py
```

### 6. Run the server
```bash
uvicorn app.main:app --reload
```

### 7. View API Documentation
Open your browser and navigate to:
http://127.0.0.1:8000/docs
