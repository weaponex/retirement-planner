// Takes the landing page's screenshots (UX5): not part of the test suite.
// `npm run landing:shots` builds the app, opens the sample plan and saves
// three charts at desktop and phone widths into src/ui/landing/shots/.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'landingShots.spec.ts',
  use: {
    baseURL: 'http://localhost:4176/retirement-planner/',
    ...devices['Desktop Chrome'],
    ...(process.env.PW_CHANNEL && { channel: process.env.PW_CHANNEL }),
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4176 --strictPort',
    url: 'http://localhost:4176/retirement-planner/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
