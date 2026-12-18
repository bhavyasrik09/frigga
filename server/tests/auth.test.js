const jwt = require('jsonwebtoken');
const { app, request, createAndAuthUser } = require('./testHelpers');

describe('Authentication API (/api/auth)', () => {
  test('1. User registration succeeds with 201 and excludes password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alex Tester',
      email: 'alex.tester@example.test',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alex.tester@example.test');
    expect(res.body.data.user.role).toBe('developer');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('2. Login with valid credentials returns 200 and JWT', async () => {
    const { credentials } = await createAndAuthUser({
      email: 'valid.login@example.test',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('3. Login with invalid credentials returns 401', async () => {
    const { credentials } = await createAndAuthUser({
      email: 'wrong.pass@example.test',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: credentials.email,
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('4. Duplicate email registration returns 409', async () => {
    const { credentials } = await createAndAuthUser({
      email: 'dup.user@example.test',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: credentials.email,
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('5. Protected routes enforce valid JWT (401 on missing, invalid, or expired token)', async () => {
    const { authHeader, user } = await createAndAuthUser();

    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(badToken.status).toBe(401);

    const expiredToken = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);

    const validRes = await request(app).get('/api/auth/me').set(authHeader);
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.user.email).toBe(user.email);
  });

  test('16a. Invalid registration and login requests return 400 validation errors', async () => {
    const regBad = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(regBad.status).toBe(400);
    expect(regBad.body.errors.length).toBeGreaterThanOrEqual(3);

    const loginBad = await request(app).post('/api/auth/login').send({
      email: 'bad-email',
      password: '',
    });
    expect(loginBad.status).toBe(400);
  });
});

