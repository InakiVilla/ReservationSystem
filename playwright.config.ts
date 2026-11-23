import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

// The tests need the same Supabase URL and key as the app.
if (existsSync('.env.local')) process.loadEnvFile('.env.local')

export default defineConfig({
  testDir: 'tests/e2e',
  // The specs share one database, so they run one after another.
  workers: 1,
  fullyParallel: false,
  timeout: 90_000,
  webServer: {
    command: 'npm run dev -- -p 3001', // this worktree is the new UI; the old UI keeps :3000
    url: 'http://localhost:3001',
    reuseExistingServer: true,
  },
  use: { baseURL: 'http://localhost:3001' },
})
