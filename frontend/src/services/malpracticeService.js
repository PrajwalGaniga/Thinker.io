import api from './api';

const malpracticeService = {
  recordMalpractice: async (attemptId, eventType, questionId, questionNumber) => {
    const response = await api.post(`/student/attempts/${attemptId}/malpractice`, {
      event_type: eventType,
      question_id: questionId,
      question_number: questionNumber
    });
    return response.data;
  },

  requestAdminRestart: async (attemptId) => {
    const response = await api.post(`/student/attempts/${attemptId}/restart-request`);
    return response.data;
  },

  adminRestartAttempt: async (attemptId, adminRestartKey) => {
    const response = await api.post(`/student/attempts/${attemptId}/admin-restart`, {
      admin_restart_key: adminRestartKey
    });
    return response.data;
  },
  
  getQuizMalpracticeEvents: async (quizId) => {
    const response = await api.get(`/admin/quizzes/${quizId}/attempts/malpractice`);
    return response.data;
  }
};

export default malpracticeService;
