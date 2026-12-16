import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGINAS = [
  '',
  'projetos/',
  'projetos/multiscala/',
  'projetos/multiscala/versoes/',
  'projetos/multiscala/historico/',
  'projetos/multiscala/documentacao/',
  'projetos/multiscala/documentacao/guia-de-instalacao/',
  'projetos/multiscala/documentacao/regras-formais/',
  'downloads/',
  'documentacao/',
  'novidades/',
  'feedback/',
  'sobre/',
  'privacidade/',
];

for (const caminho of PAGINAS) {
  test.describe(`/${caminho}`, () => {
    for (const tema of ['claro', 'escuro'] as const) {
      test(`acessibilidade (axe, WCAG A/AA) — tema ${tema}`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem('cyancode-tema', t), tema);
        await page.goto(caminho);
        const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        const resumo = resultado.violations.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`);
        expect(resumo, resumo.join('\n')).toEqual([]);
      });
    }

    test('sem rolagem horizontal e com título, h1 único e idioma', async ({ page }) => {
      const resposta = await page.goto(caminho);
      expect(resposta?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
      await expect(page.locator('h1')).toHaveCount(1);
      expect(await page.title()).toContain('CyanCode');
      const transborda = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(transborda).toBeLessThanOrEqual(1);
      const semAlt = await page.locator('img:not([alt])').count();
      expect(semAlt).toBe(0);
    });
  });
}

test('página 404 personalizada', async ({ page }) => {
  const r = await page.goto('nao-existe/');
  expect(r?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página não encontrada');
});
