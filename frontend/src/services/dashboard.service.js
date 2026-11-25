import api from './api';

export const dashboardService = {
  async getStats() {
    const { data } = await api.get('/dashboard/stats');
    return data.data;
  },
  async getRecentActivity() {
    const { data } = await api.get('/dashboard/recent-activity');
    return data.data.activities;
  },
  async getRecentAnalyses() {
    const { data } = await api.get('/dashboard/recent-analyses');
    return data.data.analyses;
  },
};

export const userService = {
  async list(params = {}) {
    const { data } = await api.get('/users', { params });
    return { users: data.data.users, meta: data.meta };
  },
  async update(id, payload) {
    const { data } = await api.put(`/users/${id}`, payload);
    return data.data.user;
  },
  async updateStatus(id, isActive) {
    const { data } = await api.patch(`/users/${id}/status`, { isActive });
    return data.data.user;
  },
};
