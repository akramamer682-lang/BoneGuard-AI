import api from './api';

export const reportService = {
  async create(analysisId, payload = {}) {
    const { data } = await api.post(`/reports/${analysisId}`, payload);
    return data.data.report;
  },
  async list(params = {}) {
    const { data } = await api.get('/reports', { params });
    return { reports: data.data.reports, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/reports/${id}`);
    return data.data.report;
  },
  async updateReview(id, payload) {
    const { data } = await api.patch(`/reports/${id}`, payload);
    return data.data.report;
  },
  async downloadPdf(id, filename) {
    const response = await api.get(`/reports/${id}/pdf`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename || `BoneGuard-Report-${id}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
