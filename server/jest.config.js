module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/envSetup.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/dbSetup.js'],
  testMatch: ['**/tests/**/*.test.js'],
  testTimeout: 30000,
  verbose: true,
};
