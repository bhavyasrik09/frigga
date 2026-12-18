import api from './api';

export const activityService = {
  async getProjectActivities(projectId, { page = 1, limit = 15 } = {}) {
    const { data } = await api.get(`/projects/${projectId}/activities`, {
      params: { page, limit },
    });
    return data.data;
  },

  async getTaskActivities(taskId, { page = 1, limit = 10 } = {}) {
    const { data } = await api.get(`/tasks/${taskId}/activities`, {
      params: { page, limit },
    });
    return data.data;
  },

  async getWorkspaceActivities({ page = 1, limit = 15 } = {}) {
    const { data } = await api.get('/activities', {
      params: { page, limit },
    });
    return data.data;
  },
};

