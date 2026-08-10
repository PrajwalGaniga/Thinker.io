import api from './api';

const superAdminService = {
  getAdmins: async () => {
    const response = await api.get('/superadmin/admins');
    return response.data;
  },

  createAdmin: async (adminData) => {
    const response = await api.post('/superadmin/admins', adminData);
    return response.data;
  },

  updateAdmin: async (adminId, adminData) => {
    const response = await api.put(`/superadmin/admins/${adminId}`, adminData);
    return response.data;
  },

  deleteAdmin: async (adminId) => {
    const response = await api.delete(`/superadmin/admins/${adminId}`);
    return response.data;
  }
};

export default superAdminService;
