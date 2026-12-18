import api from './api';

export const userService = {
  async getUsers(search = '') {
    const params = search.trim() ? { search: search.trim() } : {};
    const { data } = await api.get('/users', { params });
    return data.data.users;
  },
};

