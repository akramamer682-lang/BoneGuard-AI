import api from './api';

export const analysisService = {
  async start(studyId, payload = {}) {
    const { data } = await api.post(`/studies/${studyId}/analysis`, payload);
    return data.data.analysis;
  },
  async list(params = {}) {
    const { data } = await api.get('/analysis', { params });
    return { analyses: data.data.analyses, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/analysis/${id}`);
    return data.data.analysis;
  },
  async getStatus(id) {
    const { data } = await api.get(`/analysis/${id}/status`);
    return data.data;
  },
  async retry(id, payload = {}) {
    const { data } = await api.post(`/analysis/${id}/retry`, payload);
    return data.data.analysis;
  },
};
