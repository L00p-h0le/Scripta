import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:4179' },
  globalSetup: './tests/start-vite.ts',
});
