import api from './api';

export const patientService = {
  async list(params = {}) {
    const { data } = await api.get('/patients', { params });
    return { patients: data.data.patients, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/patients/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/patients', payload);
    return data.data.patient;
  },
  async update(id, payload) {
    const { data } = await api.put(`/patients/${id}`, payload);
    return data.data.patient;
  },
  async remove(id) {
    const { data } = await api.delete(`/patients/${id}`);
    return data;
  },
};
