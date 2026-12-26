import { defineConfig, devices } from '@playwright/test'

// Fixed ports, away from a local `pnpm dev` (3000) and the real backend (8080).
const BACKEND_PORT = 8099
const WEB_PORT = 3100
const NEXT_PORT = 3101

/**
 * E2E tests run against a fake backend that reads `content/` (e2e/fake-backend.mjs, #259):
 * no Docker, no Java. The pages come from the production build, behind a small proxy that plays
 * Caddy's part (e2e/edge.mjs): with `next dev`, tests spent most of their time waiting for pages
 * to compile. Run `next build` first; `pnpm test:e2e` does.
 */
export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    // Every page but login and signup needs a session (#279): specs run as the test student
    // (E2E_SESSION in fake-backend.mjs). A spec about a logged-out visitor clears the cookies.
    storageState: {
      cookies: [
        {
          name: 'JSESSIONID',
          value: 'e2e-eleve',
          domain: 'localhost',
          path: '/',
          expires: -1,
          httpOnly: true,
          secure: false,
          sameSite: 'Lax',
        },
      ],
      origins: [],
    },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Chromium with a phone viewport and touch, for swipes (#245). No WebKit.
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'node e2e/fake-backend.mjs',
      url: `http://localhost:${BACKEND_PORT}/api/chapitres/3e/mathematiques/theoreme-de-pythagore`,
      env: { FAKE_BACKEND_PORT: String(BACKEND_PORT) },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'node e2e/edge.mjs',
      url: `http://localhost:${WEB_PORT}`,
      env: {
        EDGE_PORT: String(WEB_PORT),
        NEXT_PORT: String(NEXT_PORT),
        API_INTERNAL_URL: `http://localhost:${BACKEND_PORT}`,
      },
      // Never a server left running: it would silently test an older build.
      reuseExistingServer: false,
    },
  ],
})
