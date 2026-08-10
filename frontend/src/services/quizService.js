import api from './api';

const quizService = {
  // Admin quiz endpoints
  getAdminQuizzes: async () => {
    const response = await api.get('/admin/quizzes');
    return response.data.quizzes || [];
  },
  getQuiz: async (quizId) => {
    const response = await api.get(`/admin/quizzes/${quizId}`);
    return response.data;
  },
  createQuiz: async (quizData) => {
    const response = await api.post('/admin/quizzes', quizData);
    return response.data.quiz;
  },
  updateQuiz: async (quizId, quizData) => {
    const response = await api.put(`/admin/quizzes/${quizId}`, quizData);
    return response.data;
  },
  deleteQuiz: async (quizId) => {
    const response = await api.delete(`/admin/quizzes/${quizId}`);
    return response.data;
  },
  
  // Status and publish endpoints
  publishQuiz: async (quizId) => {
    const response = await api.patch(`/admin/quizzes/${quizId}/publish`);
    return response.data;
  },
  updateQuizStatus: async (quizId, isActive) => {
    const response = await api.patch(`/admin/quizzes/${quizId}/status`, { is_active: isActive });
    return response.data;
  },
  
  // Admin question endpoints
  getQuestions: async (quizId) => {
    const response = await api.get(`/admin/quizzes/${quizId}/questions`);
    return response.data;
  },
  createQuestion: async (quizId, questionData) => {
    const response = await api.post(`/admin/quizzes/${quizId}/questions`, questionData);
    return response.data;
  },
  updateQuestion: async (quizId, questionId, questionData) => {
    const response = await api.put(`/admin/quizzes/${quizId}/questions/${questionId}`, questionData);
    return response.data;
  },
  deleteQuestion: async (quizId, questionId) => {
    const response = await api.delete(`/admin/quizzes/${quizId}/questions/${questionId}`);
    return response.data;
  },
  previewImportQuestions: async (quizId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/admin/quizzes/${quizId}/questions/import/preview`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },
  importQuestions: async (quizId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/admin/quizzes/${quizId}/questions/import`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },
  
  // Student quiz endpoints
  getQuizReport: async (quizId) => {
    const response = await api.get(`/admin/quizzes/${quizId}/report`);
    return response.data;
  },
  verifyQuiz: async (quizCode) => {
    const response = await api.post('/student/quizzes/verify', { quiz_code: quizCode });
    return response.data;
  }
};

export default quizService;
