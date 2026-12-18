const os = require('os');
const path = require('path');

// Isolated test-only environment variables (never uses Atlas or production secrets).
process.env.NODE_ENV = 'test';
process.env.PORT = '5055';
process.env.CLIENT_URL = 'http://127.0.0.1:5174';
process.env.JWT_SECRET = 'devtrack_isolated_e2e_jwt_secret_key_only';
process.env.JWT_EXPIRES_IN = '1d';
process.env.MONGODB_URI = '';
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(
  __dirname,
  '../../server/node_modules/.cache/mongodb-memory-server'
);

const serverDir = path.resolve(__dirname, '../../server');
const mongoose = require(path.join(serverDir, 'node_modules/mongoose'));
const { MongoMemoryServer } = require(path.join(serverDir, 'node_modules/mongodb-memory-server'));
const app = require(path.join(serverDir, 'app'));

let mongoServer;
let httpServer;

async function start() {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri, {
    runtimeAdapters: { os },
  });

  httpServer = app.listen(5055, '127.0.0.1', () => {
    console.log('[E2E Backend] Isolated test server listening on http://127.0.0.1:5055');
  });
}

async function shutdown() {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.connection.close().catch(() => {});
  if (mongoServer) {
    await mongoServer.stop();
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start().catch((err) => {
  console.error('[E2E Backend] Failed to start:', err);
  process.exit(1);
});

