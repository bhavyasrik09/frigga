import api from './api';

function buildTaskQueryParams(params = {}) {
  const clean = {};
  if (params.page) clean.page = params.page;
  if (params.limit) clean.limit = params.limit;
  if (params.search?.trim()) clean.search = params.search.trim();
  if (params.status) clean.status = params.status;
  if (params.priority) clean.priority = params.priority;
  if (params.type) clean.type = params.type;
  if (params.project) clean.project = params.project;
  if (params.assignedTo) clean.assignedTo = params.assignedTo;
  return clean;
}

export const taskService = {
  async getTasks(params = {}) {
    const { data } = await api.get('/tasks', { params: buildTaskQueryParams(params) });
    return data.data;
  },

  async getProjectTasks(projectId, params = {}) {
    const { data } = await api.get(`/projects/${projectId}/tasks`, {
      params: buildTaskQueryParams(params),
    });
    return data.data;
  },

  async getTaskById(id) {
    const { data } = await api.get(`/tasks/${id}`);
    return data.data.task;
  },

  async createTask(payload) {
    const { data } = await api.post('/tasks', payload);
    return data.data.task;
  },

  async updateTask(id, payload) {
    const { data } = await api.put(`/tasks/${id}`, payload);
    return data.data.task;
  },

  async updateTaskStatus(id, status) {
    const { data } = await api.patch(`/tasks/${id}/status`, { status });
    return data.data.task;
  },

  async deleteTask(id) {
    const { data } = await api.delete(`/tasks/${id}`);
    return data.data;
  },
};

