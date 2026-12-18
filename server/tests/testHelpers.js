const request = require('supertest');
const app = require('../app');

async function createAndAuthUser(overrides = {}) {
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    name: overrides.name || `Test User ${suffix}`,
    email: overrides.email || `test_${suffix}@example.test`,
    password: overrides.password || 'TestPass123!',
  };

  const res = await request(app).post('/api/auth/register').send(payload);
  return {
    user: res.body.data.user,
    token: res.body.data.token,
    authHeader: { Authorization: `Bearer ${res.body.data.token}` },
    credentials: payload,
  };
}

module.exports = {
  app,
  request,
  createAndAuthUser,
};

