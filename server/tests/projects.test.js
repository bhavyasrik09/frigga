const { app, request, createAndAuthUser } = require('./testHelpers');

describe('Projects API (/api/projects)', () => {
  test('6. Project creation assigns owner, normalizes key, and blocks duplicate key', async () => {
    const { authHeader, user } = await createAndAuthUser();

    const createRes = await request(app)
      .post('/api/projects')
      .set(authHeader)
      .send({
        name: 'Core Platform',
        key: 'core',
        description: 'Main issue tracker',
        status: 'active',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.project.key).toBe('CORE');
    expect(createRes.body.data.project.owner._id).toBe(user.id);
    expect(createRes.body.data.project.owner.password).toBeUndefined();

    const dupRes = await request(app)
      .post('/api/projects')
      .set(authHeader)
      .send({ name: 'Another Core', key: 'CORE' });
    expect(dupRes.status).toBe(409);
  });

  test('7. Project retrieval supports list, search, status filter, pagination, and single fetch', async () => {
    const { authHeader } = await createAndAuthUser();

    const p1 = await request(app)
      .post('/api/projects')
      .set(authHeader)
      .send({ name: 'Alpha Portal', key: 'ALPH', status: 'active' });
    await request(app)
      .post('/api/projects')
      .set(authHeader)
      .send({ name: 'Beta Archive', key: 'BETA', status: 'completed' });

    const listRes = await request(app)
      .get('/api/projects?page=1&limit=1')
      .set(authHeader);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.projects).toHaveLength(1);
    expect(listRes.body.data.pagination.total).toBe(2);

    const searchRes = await request(app)
      .get('/api/projects?search=ALPH')
      .set(authHeader);
    expect(searchRes.body.data.projects).toHaveLength(1);
    expect(searchRes.body.data.projects[0].key).toBe('ALPH');

    const statusRes = await request(app)
      .get('/api/projects?status=completed')
      .set(authHeader);
    expect(statusRes.body.data.projects).toHaveLength(1);
    expect(statusRes.body.data.projects[0].key).toBe('BETA');

    const singleRes = await request(app)
      .get(`/api/projects/${p1.body.data.project._id}`)
      .set(authHeader);
    expect(singleRes.status).toBe(200);
    expect(singleRes.body.data.project.name).toBe('Alpha Portal');
  });

  test('8 & 9. Project updates and deletion work for owner and block unauthorized users (15)', async () => {
    const owner = await createAndAuthUser({ name: 'Project Owner' });
    const member = await createAndAuthUser({ name: 'Project Member' });
    const outsider = await createAndAuthUser({ name: 'Outsider' });

    const created = await request(app)
      .post('/api/projects')
      .set(owner.authHeader)
      .send({ name: 'Mutable Project', key: 'MUTP' });
    const projectId = created.body.data.project._id;

    await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set(owner.authHeader)
      .send({ userId: member.user.id });

    // Non-owner member cannot update (403)
    const memberUpdate = await request(app)
      .put(`/api/projects/${projectId}`)
      .set(member.authHeader)
      .send({ name: 'Blocked Edit' });
    expect(memberUpdate.status).toBe(403);

    // Outsider cannot view (403)
    const outsiderGet = await request(app)
      .get(`/api/projects/${projectId}`)
      .set(outsider.authHeader);
    expect(outsiderGet.status).toBe(403);

    // Owner updates project
    const ownerUpdate = await request(app)
      .put(`/api/projects/${projectId}`)
      .set(owner.authHeader)
      .send({ name: 'Updated Mutable Project', status: 'archived' });
    expect(ownerUpdate.status).toBe(200);
    expect(ownerUpdate.body.data.project.name).toBe('Updated Mutable Project');
    expect(ownerUpdate.body.data.project.status).toBe('archived');

    // Non-owner cannot delete (403)
    const memberDelete = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set(member.authHeader);
    expect(memberDelete.status).toBe(403);

    // Owner deletes project
    const ownerDelete = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set(owner.authHeader);
    expect(ownerDelete.status).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/projects/${projectId}`)
      .set(owner.authHeader);
    expect(afterDelete.status).toBe(404);
  });

  test('16b. Invalid project payload or invalid ID returns 400', async () => {
    const { authHeader } = await createAndAuthUser();

    const badCreate = await request(app)
      .post('/api/projects')
      .set(authHeader)
      .send({ name: 'A', key: '1bad' });
    expect(badCreate.status).toBe(400);

    const badId = await request(app)
      .get('/api/projects/not-valid-id')
      .set(authHeader);
    expect(badId.status).toBe(400);
  });
});

