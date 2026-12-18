const { app, request, createAndAuthUser } = require('./testHelpers');

describe('Comments, Activity History, and Dashboard Stats APIs', () => {
  test('14 & 15. Comment creation, activity tracking, moderation permissions, and dashboard stats', async () => {
    const owner = await createAndAuthUser({ name: 'Owner' });
    const dev = await createAndAuthUser({ name: 'Developer' });
    const outsider = await createAndAuthUser({ name: 'Outsider' });

    const projRes = await request(app)
      .post('/api/projects')
      .set(owner.authHeader)
      .send({ name: 'Discussion Hub', key: 'DISC' });
    const projectId = projRes.body.data.project._id;

    await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set(owner.authHeader)
      .send({ userId: dev.user.id });

    const taskRes = await request(app)
      .post('/api/tasks')
      .set(owner.authHeader)
      .send({
        title: 'Investigate comment timeline',
        project: projectId,
        type: 'bug',
        priority: 'high',
      });
    const taskId = taskRes.body.data.task._id;

    // Empty comment rejected (400)
    const emptyCmt = await request(app)
      .post(`/api/tasks/${taskId}/comments`)
      .set(dev.authHeader)
      .send({ content: '   ' });
    expect(emptyCmt.status).toBe(400);

    // Outsider blocked from commenting (403)
    const outsiderCmt = await request(app)
      .post(`/api/tasks/${taskId}/comments`)
      .set(outsider.authHeader)
      .send({ content: 'Unauthorized note' });
    expect(outsiderCmt.status).toBe(403);

    // Member posts comment (201)
    const devCmt = await request(app)
      .post(`/api/tasks/${taskId}/comments`)
      .set(dev.authHeader)
      .send({ content: 'Reproduced locally and adding fix.' });
    expect(devCmt.status).toBe(201);
    expect(devCmt.body.data.comment.author.name).toBe('Developer');
    expect(devCmt.body.data.comment.author.password).toBeUndefined();

    // Activity history includes task_created and comment_added
    const taskActs = await request(app)
      .get(`/api/tasks/${taskId}/activities?page=1&limit=10`)
      .set(dev.authHeader);
    expect(taskActs.status).toBe(200);
    const actions = taskActs.body.data.activities.map((a) => a.action);
    expect(actions).toContain('task_created');
    expect(actions).toContain('comment_added');

    // Dashboard stats reflect isolated DB counts
    const statsRes = await request(app).get('/api/dashboard/stats').set(dev.authHeader);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totalProjects).toBe(1);
    expect(statsRes.body.data.totalTasks).toBe(1);
    expect(statsRes.body.data.openBugs).toBe(1);

    // Project owner can moderate/delete dev's comment (200)
    const delCmt = await request(app)
      .delete(`/api/comments/${devCmt.body.data.comment._id}`)
      .set(owner.authHeader);
    expect(delCmt.status).toBe(200);
  });
});

