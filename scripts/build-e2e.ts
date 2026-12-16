/**
 * Build de produção num subdiretório (/CyanCode/), como no GitHub Pages, para os testes E2E.
 * Multiplataforma (evita a sintaxe VAR=valor, que não funciona no Windows).
 */
import { spawnSync } from 'node:child_process';

const r = spawnSync('npx', ['astro', 'build'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, SITE_URL: 'http://localhost:4322', BASE_PATH: '/CyanCode/', ASTRO_TELEMETRY_DISABLED: '1' },
});
process.exit(r.status ?? 1);
