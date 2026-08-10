import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import { Toaster } from 'sonner';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import CreateQuiz from './pages/admin/CreateQuiz';
import QuizDetails from './pages/admin/QuizDetails';
import QuestionManager from './pages/admin/QuestionManager';

// Super Admin Pages
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import EnterQuiz from './pages/student/EnterQuiz';
import StudentDetails from './pages/student/StudentDetails';
import Exam from './pages/student/Exam';
import Result from './pages/student/Result';
import StudentReport from './pages/student/StudentReport';

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <Routes>
        {/* Unauthenticated / Custom Layout Routes */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Exam Route (Full Screen, No Layout) */}
        <Route element={<ProtectedRoute requireRole="student" />}>
          <Route path="/student/exam/:attemptId" element={<Exam />} />
        </Route>

        {/* Global Authenticated Layout */}
        <Route element={<Layout />}>
          {/* Super Admin Routes */}
          <Route element={<ProtectedRoute requireRole="superadmin" />}>
            <Route path="/superadmin" element={<SuperAdminDashboard />} />
          </Route>

          {/* Admin Routes */}
          <Route element={<ProtectedRoute requireRole="admin" />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/quizzes/create" element={<CreateQuiz />} />
            <Route path="/admin/quizzes/:quizId" element={<QuizDetails />} />
            <Route path="/admin/quizzes/:quizId/questions" element={<QuestionManager />} />
          </Route>

          {/* Student Routes */}
          <Route element={<ProtectedRoute requireRole="student" />}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/quiz" element={<EnterQuiz />} />
            <Route path="/student/quiz/details" element={<StudentDetails />} />
            <Route path="/student/result/:attemptId" element={<Result />} />
            <Route path="/student/report/:attemptId" element={<StudentReport />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
