const mongoose = require('mongoose');
const env = require('./env');

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;

  mongoose.connection.on('connected', () => {
    console.log(`[DB] Mongoose connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] Mongoose runtime error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] Mongoose disconnected.');
  });

  listenersRegistered = true;
}

function validateMongoUri(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is missing. Set MONGODB_URI in server/.env before starting.');
  }
  if (uri.includes('<username>') || uri.includes('<password>') || uri.includes('<cluster-url>')) {
    throw new Error(
      'MONGODB_URI still contains template placeholders. Replace them in server/.env.'
    );
  }
}

/**
 * Connects Mongoose to MongoDB Atlas using MONGODB_URI.
 * Throws immediately if MONGODB_URI is missing or the connection fails so callers never silently continue.
 */
async function connectDatabase(uriOverride) {
  const uri = (uriOverride !== undefined ? uriOverride : env.mongodbUri).trim();
  validateMongoUri(uri);
  registerConnectionListeners();

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    return {
      connected: true,
      host: conn.connection.host,
      name: conn.connection.name,
      state: getDatabaseState(),
    };
  } catch (error) {
    console.error(`[DB] Failed to connect to MongoDB: ${error.message}`);
    throw error;
  }
}

/**
 * Closes the active Mongoose connection gracefully during shutdown.
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

function getDatabaseState() {
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseState,
};
