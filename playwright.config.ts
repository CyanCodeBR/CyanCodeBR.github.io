import { defineConfig, devices } from '@playwright/test';

/**
 * Testes de ponta a ponta contra o build de produção servido num SUBDIRETÓRIO (/CyanCode/),
 * reproduzindo a publicação no GitHub Pages. Execute antes: npm run build:e2e
 */
const PORTA = 4322;
export const BASE = '/CyanCode/';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORTA}${BASE}`,
    trace: 'retain-on-failure',
    locale: 'pt-BR',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npx astro preview --port ${PORTA}`,
    url: `http://localhost:${PORTA}${BASE}`,
    reuseExistingServer: !process.env.CI,
    env: { SITE_URL: `http://localhost:${PORTA}`, BASE_PATH: BASE },
    timeout: 60_000,
  },
});
