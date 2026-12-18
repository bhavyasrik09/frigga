import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5174',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'node e2e/testBackendServer.cjs',
      url: 'http://127.0.0.1:5055/api/health',
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: 'npx vite --mode test --host 127.0.0.1 --port 5174 --strictPort',
      url: 'http://127.0.0.1:5174/login',
      reuseExistingServer: false,
      timeout: 60000,
    },
  ],
});

