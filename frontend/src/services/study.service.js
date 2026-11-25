import api from './api';

export const studyService = {
  async list(params = {}) {
    const { data } = await api.get('/studies', { params });
    return { studies: data.data.studies, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/studies/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/studies', payload);
    return data.data.study;
  },
  async update(id, payload) {
    const { data } = await api.put(`/studies/${id}`, payload);
    return data.data.study;
  },
  async remove(id) {
    const { data } = await api.delete(`/studies/${id}`);
    return data;
  },
  async uploadImages(studyId, files, onUploadProgress) {
    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append('images', file);
    });
    const { data } = await api.post(`/studies/${studyId}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return data.data;
  },
  async deleteImage(imageId) {
    const { data } = await api.delete(`/images/${imageId}`);
    return data;
  },
};
