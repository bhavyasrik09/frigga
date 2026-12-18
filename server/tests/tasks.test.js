const { app, request, createAndAuthUser } = require('./testHelpers');

describe('Tasks and Bug Reporting API (/api/tasks)', () => {
  async function setupProjectWithMember() {
    const owner = await createAndAuthUser({ name: 'Owner' });
    const member = await createAndAuthUser({ name: 'Member' });
    const outsider = await createAndAuthUser({ name: 'Outsider' });

    const projRes = await request(app)
      .post('/api/projects')
      .set(owner.authHeader)
      .send({ name: 'DevTrack', key: 'DEV' });
    const project = projRes.body.data.project;

    await request(app)
      .post(`/api/projects/${project._id}/members`)
      .set(owner.authHeader)
      .send({ userId: member.user.id });

    return { owner, member, outsider, project };
  }

  test('10 & 13. Task creation and bug reporting generate sequential taskKeys and persist in DB', async () => {
    const { owner, member, outsider, project } = await setupProjectWithMember();

    // Non-member assignment blocked (400)
    const badAssign = await request(app)
      .post('/api/tasks')
      .set(owner.authHeader)
      .send({
        title: 'Assign to outsider',
        project: project._id,
        assignedTo: outsider.user.id,
      });
    expect(badAssign.status).toBe(400);

    // Standard task -> DEV-101
    const taskRes = await request(app)
      .post('/api/tasks')
      .set(owner.authHeader)
      .send({
        title: 'Build task list table',
        project: project._id,
        assignedTo: member.user.id,
        type: 'task',
        priority: 'medium',
      });
    expect(taskRes.status).toBe(201);
    expect(taskRes.body.data.task.taskKey).toBe('DEV-101');
    expect(taskRes.body.data.task.assignedTo._id).toBe(member.user.id);

    // Bug report -> DEV-102
    const bugRes = await request(app)
      .post('/api/tasks')
      .set(member.authHeader)
      .send({
        title: 'Filter resets search input',
        description: 'Search text clears on filter change',
        stepsToReproduce: '1. Search\n2. Change priority',
        environment: 'Chrome 131',
        project: project._id,
        type: 'bug',
        priority: 'critical',
      });
    expect(bugRes.status).toBe(201);
    expect(bugRes.body.data.task.taskKey).toBe('DEV-102');
    expect(bugRes.body.data.task.type).toBe('bug');
    expect(bugRes.body.data.task.stepsToReproduce).toContain('Change priority');
  });

  test('11 & 15. Task status updates succeed for assignee/creator and block unauthorized edits', async () => {
    const { owner, member, outsider, project } = await setupProjectWithMember();

    const created = await request(app)
      .post('/api/tasks')
      .set(owner.authHeader)
      .send({
        title: 'Kanban status test',
        project: project._id,
        assignedTo: member.user.id,
      });
    const taskId = created.body.data.task._id;

    // Assignee can transition status (200)
    const statusRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set(member.authHeader)
      .send({ status: 'in_progress' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.task.status).toBe('in_progress');

    // Non-creator member cannot modify title via PUT (403)
    const memberPut = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set(member.authHeader)
      .send({ title: 'Unauthorized title' });
    expect(memberPut.status).toBe(403);

    // Outsider cannot transition status (403)
    const outsiderPatch = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set(outsider.authHeader)
      .send({ status: 'done' });
    expect(outsiderPatch.status).toBe(403);
  });

  test('12 & 16c. Task filtering by status, priority, type, project, assignee, search, and validation', async () => {
    const { owner, member, project } = await setupProjectWithMember();

    await request(app).post('/api/tasks').set(owner.authHeader).send({
      title: 'Fix auth crash',
      project: project._id,
      type: 'bug',
      priority: 'critical',
      status: 'todo',
      assignedTo: member.user.id,
    });
    await request(app).post('/api/tasks').set(owner.authHeader).send({
      title: 'Add dark theme',
      project: project._id,
      type: 'feature',
      priority: 'low',
      status: 'done',
    });

    const filtered = await request(app)
      .get(
        `/api/tasks?project=${project._id}&type=bug&priority=critical&status=todo&assignedTo=${member.user.id}&search=auth`
      )
      .set(owner.authHeader);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.tasks).toHaveLength(1);
    expect(filtered.body.data.tasks[0].title).toBe('Fix auth crash');

    const projTasks = await request(app)
      .get(`/api/projects/${project._id}/tasks?status=done`)
      .set(member.authHeader);
    expect(projTasks.status).toBe(200);
    expect(projTasks.body.data.tasks).toHaveLength(1);

    const invalidTask = await request(app)
      .post('/api/tasks')
      .set(owner.authHeader)
      .send({ title: 'Hi', project: 'invalid-id', status: 'bad_status' });
    expect(invalidTask.status).toBe(400);
  });
});

