// Isolated test-only environment variables (never uses production/Atlas credentials).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'devtrack_isolated_test_jwt_secret_key_for_jest_only';
process.env.JWT_EXPIRES_IN = '1d';
process.env.CLIENT_URL = 'http://127.0.0.1:5174';
process.env.MONGODB_URI = '';
