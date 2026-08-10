import api from './api';

const attemptService = {
  startAttempt: async (quizCode, studentDetails) => {
    const response = await api.post(`/student/quizzes/${quizCode}/start`, studentDetails);
    return response.data;
  },
  getAttemptStatus: async (attemptId) => {
    const response = await api.get(`/student/attempts/${attemptId}`);
    return response.data;
  },
  getQuestions: async (attemptId) => {
    const response = await api.get(`/student/attempts/${attemptId}/questions`);
    return response.data;
  },
  saveAnswer: async (attemptId, questionId, selectedAnswer) => {
    const response = await api.put(`/student/attempts/${attemptId}/answers/${questionId}`, {
      selected_answer: selectedAnswer
    });
    return response.data;
  },
  submitAttempt: async (attemptId) => {
    const response = await api.post(`/student/attempts/${attemptId}/submit`);
    return response.data;
  },
  getResult: async (attemptId) => {
    const response = await api.get(`/student/attempts/${attemptId}/result`);
    return response.data;
  },
  getReview: async (attemptId) => {
    const response = await api.get(`/student/attempts/${attemptId}/review`);
    return response.data;
  },
  getHistory: async () => {
    const response = await api.get('/student/history');
    return response.data;
  },
  getAnswerKeyReport: async (attemptId) => {
    const response = await api.get(`/student/attempts/${attemptId}/answer-key`);
    return response.data;
  }
};

export default attemptService;
