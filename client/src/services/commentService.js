import api from './api';

export const commentService = {
  async getTaskComments(taskId) {
    const { data } = await api.get(`/tasks/${taskId}/comments`);
    return data.data.comments;
  },

  async addTaskComment(taskId, content) {
    const { data } = await api.post(`/tasks/${taskId}/comments`, { content });
    return data.data.comment;
  },

  async deleteComment(commentId) {
    const { data } = await api.delete(`/comments/${commentId}`);
    return data.data;
  },
};

