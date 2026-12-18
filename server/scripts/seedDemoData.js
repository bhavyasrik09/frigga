const mongoose = require('mongoose');
const env = require('../config/env');
const { User, Project, Task, Comment, Activity } = require('../models');

const DEMO_DB_NAME = process.env.DEMO_DB_NAME || 'devtrack_demo';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'DemoUser123!';

const DEMO_USERS = [
  { name: 'Alex Rivera', email: 'alex.rivera@devtrack-demo.example', role: 'admin' },
  { name: 'Maya Lin', email: 'maya.lin@devtrack-demo.example', role: 'manager' },
  { name: 'Jordan Patel', email: 'jordan.patel@devtrack-demo.example', role: 'developer' },
  { name: 'Samira Chen', email: 'samira.chen@devtrack-demo.example', role: 'developer' },
];

async function seedDemoDatabase(uriOverride) {
  const targetUri = (uriOverride || process.env.DEMO_MONGODB_URI || env.mongodbUri || '').trim();
  if (!targetUri) {
    throw new Error('Set DEMO_MONGODB_URI or MONGODB_URI in server/.env before running seed:demo.');
  }

  await mongoose.connect(targetUri, {
    dbName: DEMO_DB_NAME,
    serverSelectionTimeoutMS: 5000,
  });

  // Reset demo collections only inside the dedicated demo database.
  await Promise.all([
    Activity.deleteMany({}),
    Comment.deleteMany({}),
    Task.deleteMany({}),
    Project.deleteMany({}),
    User.deleteMany({}),
  ]);

  const users = [];
  for (const profile of DEMO_USERS) {
    const created = await User.create({
      ...profile,
      password: DEMO_PASSWORD,
    });
    users.push(created);
  }

  const [alex, maya, jordan, samira] = users;

  const projects = await Project.create([
    {
      name: 'DevTrack Core Platform',
      key: 'DTRK',
      description: 'Core issue tracking workflows, Kanban board, and workspace analytics.',
      owner: alex._id,
      members: [alex._id, maya._id, jordan._id, samira._id],
      status: 'active',
      startDate: new Date('2026-11-15'),
      dueDate: new Date('2026-12-30'),
      taskCounter: 4,
    },
    {
      name: 'Identity & Security Gateway',
      key: 'AUTH',
      description: 'JWT authentication, rate limiting, and NoSQL sanitization hardening.',
      owner: maya._id,
      members: [maya._id, alex._id, jordan._id],
      status: 'active',
      startDate: new Date('2026-11-20'),
      dueDate: new Date('2027-01-10'),
      taskCounter: 2,
    },
    {
      name: 'Release Automation Pipeline',
      key: 'RELS',
      description: 'CI test suites and production deployment templates for Render and Vercel.',
      owner: alex._id,
      members: [alex._id, samira._id],
      status: 'completed',
      startDate: new Date('2026-10-01'),
      dueDate: new Date('2026-12-05'),
      taskCounter: 2,
    },
  ]);

  const [coreProj, authProj, relsProj] = projects;

  const tasks = await Task.create([
    {
      title: 'Implement Kanban drag-and-drop column persistence',
      description: 'Persist column changes via PATCH /api/tasks/:id/status with optimistic rollback.',
      taskKey: 'DTRK-101',
      project: coreProj._id,
      createdBy: alex._id,
      assignedTo: jordan._id,
      type: 'feature',
      priority: 'high',
      status: 'done',
      dueDate: new Date('2026-12-18'),
      labels: ['frontend', 'kanban'],
    },
    {
      title: 'Quick search does not update when already on Tasks page',
      description: 'Topbar search query parameter must synchronize with TasksPage filter state.',
      taskKey: 'DTRK-102',
      project: coreProj._id,
      createdBy: samira._id,
      assignedTo: jordan._id,
      type: 'bug',
      priority: 'critical',
      status: 'in_progress',
      environment: 'Chrome 131 / Desktop',
      stepsToReproduce: '1. Open /tasks\n2. Type query in Topbar search\n3. Press Enter',
      dueDate: new Date('2026-12-20'),
      labels: ['bug', 'search'],
    },
    {
      title: 'Add Recharts priority donut chart to Dashboard',
      description: 'Visualize Low, Medium, High, and Critical counts returned by /api/dashboard/stats.',
      taskKey: 'DTRK-103',
      project: coreProj._id,
      createdBy: maya._id,
      assignedTo: samira._id,
      type: 'task',
      priority: 'medium',
      status: 'in_review',
      dueDate: new Date('2026-12-22'),
      labels: ['analytics', 'recharts'],
    },
    {
      title: 'Document REST API pagination parameters in README',
      description: 'Ensure page and limit query parameters are clearly documented for evaluators.',
      taskKey: 'DTRK-104',
      project: coreProj._id,
      createdBy: alex._id,
      assignedTo: alex._id,
      type: 'task',
      priority: 'low',
      status: 'todo',
      dueDate: new Date('2026-12-26'),
      labels: ['docs'],
    },
    {
      title: 'Enforce rate limiting on login and register endpoints',
      description: 'Configure express-rate-limit to mitigate brute-force authentication attempts.',
      taskKey: 'AUTH-101',
      project: authProj._id,
      createdBy: maya._id,
      assignedTo: jordan._id,
      type: 'feature',
      priority: 'high',
      status: 'done',
      labels: ['security', 'api'],
    },
    {
      title: 'Verify expired JWT returns 401 across protected endpoints',
      description: 'Confirm middleware returns 401 without exposing stack traces in production.',
      taskKey: 'AUTH-102',
      project: authProj._id,
      createdBy: samira._id,
      assignedTo: maya._id,
      type: 'bug',
      priority: 'high',
      status: 'todo',
      environment: 'Postman / Node 22',
      stepsToReproduce: '1. Sign token with expiresIn: -10\n2. Call GET /api/auth/me',
      labels: ['security', 'jwt'],
    },
    {
      title: 'Configure Vercel SPA fallback rewrites',
      description: 'Prevent 404 responses on nested React Router paths after page reload.',
      taskKey: 'RELS-101',
      project: relsProj._id,
      createdBy: alex._id,
      assignedTo: samira._id,
      type: 'task',
      priority: 'medium',
      status: 'done',
      labels: ['deployment', 'vercel'],
    },
    {
      title: 'Add Playwright end-to-end suite with isolated MongoMemoryServer',
      description: 'Cover all 11 core user workflows without touching production Atlas data.',
      taskKey: 'RELS-102',
      project: relsProj._id,
      createdBy: samira._id,
      assignedTo: samira._id,
      type: 'feature',
      priority: 'medium',
      status: 'done',
      labels: ['testing', 'playwright'],
    },
  ]);

  const bugTask = tasks[1];

  await Comment.create([
    {
      task: bugTask._id,
      author: samira._id,
      content: 'Reproduced on desktop Chrome when submitting a second search from the Topbar.',
    },
    {
      task: bugTask._id,
      author: jordan._id,
      content: 'Added a useEffect syncing querySearch from useSearchParams; ready for QA check.',
    },
  ]);

  await Activity.create([
    {
      project: coreProj._id,
      user: alex._id,
      action: 'project_created',
      description: 'Created project DTRK (DevTrack Core Platform)',
    },
    {
      project: coreProj._id,
      task: bugTask._id,
      user: samira._id,
      action: 'task_created',
      description: 'Created bug DTRK-102: Quick search does not update when already on Tasks page',
    },
    {
      project: coreProj._id,
      task: bugTask._id,
      user: jordan._id,
      action: 'status_changed',
      description: 'Changed DTRK-102 status from todo to in_progress',
    },
    {
      project: coreProj._id,
      task: bugTask._id,
      user: jordan._id,
      action: 'comment_added',
      description: 'Commented on DTRK-102',
    },
    {
      project: authProj._id,
      user: maya._id,
      action: 'project_created',
      description: 'Created project AUTH (Identity & Security Gateway)',
    },
  ]);

  console.log(
    `[Demo Seed] Populated database "${DEMO_DB_NAME}": ${users.length} users, ${projects.length} projects, ${tasks.length} tasks, 2 comments, 5 activities.`
  );
}

if (require.main === module) {
  seedDemoDatabase()
    .then(async () => {
      await mongoose.connection.close();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Demo Seed] Failed:', err.message);
      await mongoose.connection.close().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seedDemoDatabase };

