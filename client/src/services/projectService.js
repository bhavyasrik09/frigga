import api from './api';

export const projectService = {
  async getProjects(params = {}) {
    const cleanParams = {};
    if (params.page) cleanParams.page = params.page;
    if (params.limit) cleanParams.limit = params.limit;
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.status) cleanParams.status = params.status;

    const { data } = await api.get('/projects', { params: cleanParams });
    return data.data;
  },

  async getProjectById(id) {
    const { data } = await api.get(`/projects/${id}`);
    return data.data.project;
  },

  async createProject(payload) {
    const { data } = await api.post('/projects', payload);
    return data.data.project;
  },

  async updateProject(id, payload) {
    const { data } = await api.put(`/projects/${id}`, payload);
    return data.data.project;
  },

  async deleteProject(id) {
    const { data } = await api.delete(`/projects/${id}`);
    return data.data;
  },

  async addMember(id, payload) {
    const { data } = await api.post(`/projects/${id}/members`, payload);
    return data.data.project;
  },

  async removeMember(id, userId) {
    const { data } = await api.delete(`/projects/${id}/members/${userId}`);
    return data.data.project;
  },
};

