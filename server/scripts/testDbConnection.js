const mongoose = require('mongoose');
const { connectDatabase, disconnectDatabase } = require('../config/database');

async function verifyConnection() {
  try {
    const result = await connectDatabase();
    await mongoose.connection.db.admin().ping();
    console.log(
      `[DB Test] Connection verified successfully (host: ${result.host}, db: ${result.name}).`
    );
    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    console.error(`[DB Test] Connection check failed: ${error.message}`);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

verifyConnection();

