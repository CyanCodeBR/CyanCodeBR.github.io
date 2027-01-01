import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { parse } from 'yaml';

const feedback = (parse(readFileSync('site.config.yaml', 'utf8')) as { feedback: { url: string; campos: { projeto: string; versao: string } } }).feedback;

test('tema: segue o sistema, alterna manualmente e persiste', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('');
  const fundo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await fundo()).toBe('rgb(11, 17, 32)');
  await page.getByRole('button', { name: 'Alternar tema claro/escuro' }).click();
  expect(await fundo()).toBe('rgb(255, 255, 255)');
  await page.reload();
  expect(await fundo()).toBe('rgb(255, 255, 255)');
  expect(await page.evaluate(() => localStorage.getItem('cyancode-tema'))).toBe('claro');
});

test('navegação por teclado: link "Pular para o conteúdo" é o primeiro foco', async ({ page, isMobile }) => {
  test.skip(isMobile, 'teclado físico');
  await page.goto('');
  await page.keyboard.press('Tab');
  const foco = page.locator(':focus');
  await expect(foco).toHaveText('Pular para o conteúdo');
  await expect(foco).toBeVisible();
});

test('menu móvel abre e fecha com o botão e com Esc', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'somente no celular');
  await page.goto('');
  const nav = page.getByRole('navigation', { name: 'Navegação principal' });
  await expect(nav).toBeHidden();
  const botao = page.getByRole('button', { name: 'Abrir menu' });
  await botao.click();
  await expect(nav).toBeVisible();
  await expect(page.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
});

test('catálogo: pesquisa e filtros', async ({ page }) => {
  await page.goto('projetos/');
  const cartoes = page.locator('[data-projeto]:visible');
  await expect(cartoes).toHaveCount(await page.locator('[data-projeto]').count()); // sem filtro, todos aparecem
  await page.getByLabel('Pesquisar', { exact: true }).fill('escala');
  await expect(cartoes).toHaveCount(1);
  await page.getByLabel('Pesquisar', { exact: true }).fill('inexistente-xyz');
  await expect(cartoes).toHaveCount(0);
  await expect(page.getByText('Nenhum projeto corresponde')).toBeVisible();
  await page.getByLabel('Pesquisar', { exact: true }).fill('');
  await page.getByLabel('Situação').selectOption('descontinuado');
  await expect(cartoes).toHaveCount(0);
  await page.getByLabel('Situação').selectOption('estavel');
  await expect(cartoes).toHaveCount(1);
});

test('galeria: amplia, navega e devolve o foco ao fechar', async ({ page }) => {
  await page.goto('projetos/multiscala/');
  const primeira = page.locator('[data-galeria] a[data-indice="0"]');
  await primeira.click();
  const dialogo = page.getByRole('dialog', { name: 'Imagem ampliada' });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.locator('[data-posicao]')).toHaveText(/^1 de \d+$/);
  await page.keyboard.press('ArrowRight');
  await expect(dialogo.locator('[data-posicao]')).toHaveText(/^2 de \d+$/);
  const img = dialogo.locator('img');
  await expect(img).toHaveJSProperty('complete', true);
  expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(primeira).toBeFocused();
});

test('download principal aponta para o executável do release estável no GitHub', async ({ page, request }) => {
  await page.goto('projetos/multiscala/');
  const botao = page.locator('#downloads a.botao-primario[download]');
  const href = await botao.getAttribute('href');
  expect(href).toMatch(/^https:\/\/github\.com\/SrLuther\/MultiScala\/releases\/download\/v\d+\.\d+\.\d+\/MultiScala-Planner-\d+\.\d+\.\d+-win-x64\.zip$/);
  const versao = await request.get('projetos/multiscala/versao.json');
  const dados = await versao.json();
  expect(dados.estavel.url).toBe(href);
  expect(dados.estavel.sha256).toMatch(/^[0-9a-f]{64}$/);
  expect(dados.links.paginaOficial).toBe('http://localhost:4322/CyanCode/projetos/multiscala/');
});

test('feedback sem formulário configurado não apresenta link funcional', async ({ page }) => {
  test.skip(feedback.url !== '', 'formulário configurado em site.config.yaml');
  await page.goto('feedback/');
  await expect(page.getByText('Em configuração.', { exact: true })).toBeVisible();
  expect(await page.locator('a[href*="docs.google.com/forms"]').count()).toBe(0);
  await page.goto('feedback/multiscala/');
  await expect(page.getByText('ainda está em configuração')).toBeVisible();
});

test('feedback configurado abre o formulário com projeto e versão pré-preenchidos', async ({ page }) => {
  test.skip(feedback.url === '', 'formulário ainda não configurado');
  // Nada sai para a internet: as navegações para o Google são interceptadas e registradas.
  const destinos: string[] = [];
  await page.route('https://docs.google.com/**', (rota) => {
    destinos.push(rota.request().url());
    return rota.fulfill({ status: 200, contentType: 'text/html', body: '<title>formulário</title>' });
  });

  await page.goto('feedback/');
  expect(await page.getByText('Em configuração.', { exact: true }).count()).toBe(0);

  await page.goto('projetos/multiscala/');
  const href = await page.getByRole('link', { name: /Enviar sugestão ou feedback/ }).first().getAttribute('href');
  const urlBotao = new URL(href ?? '');
  expect(urlBotao.origin + urlBotao.pathname).toBe(feedback.url);
  expect(urlBotao.searchParams.get(feedback.campos.projeto)).toBe('MultiScala');
  expect(urlBotao.searchParams.get(feedback.campos.versao)).toMatch(/^\d+\.\d+\.\d+$/);

  await page.goto('feedback/multiscala/?versao=1.1.0');
  await expect.poll(() => destinos.length).toBeGreaterThan(0);
  const urlApp = new URL(destinos.at(-1) ?? '');
  expect(urlApp.origin + urlApp.pathname).toBe(feedback.url);
  expect(urlApp.searchParams.get('usp')).toBe('pp_url');
  expect(urlApp.searchParams.get(feedback.campos.projeto)).toBe('MultiScala');
  expect(urlApp.searchParams.get(feedback.campos.versao)).toBe('1.1.0');
});

test('links internos respeitam o subdiretório', async ({ page }) => {
  await page.goto('');
  const hrefs = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThan(5);
  for (const h of hrefs) expect(h).toMatch(/^\/CyanCode\//);
});
