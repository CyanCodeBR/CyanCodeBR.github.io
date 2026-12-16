import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { carregarConfigsProjetos, carregarSite, ErroDeConfiguracao, montarProjeto } from '../../src/lib/catalog.ts';
import { linkFeedback } from '../../src/lib/feedback.ts';
import { projectSchema, siteConfigSchema } from '../../src/lib/schema.ts';

const base = { url: '', campos: { projeto: '', versao: '' } };

describe('links de feedback', () => {
  it('sem formulário configurado não gera link', () => {
    expect(linkFeedback(base, { projeto: 'X' })).toBeNull();
  });
  it('gera link pré-preenchido com projeto e versão', () => {
    const cfg = { url: 'https://docs.google.com/forms/d/e/ABC/viewform', campos: { projeto: 'entry.1', versao: 'entry.2' } };
    const u = new URL(linkFeedback(cfg, { projeto: 'Multi Scala', versao: '1.0.0' })!);
    expect(u.searchParams.get('usp')).toBe('pp_url');
    expect(u.searchParams.get('entry.1')).toBe('Multi Scala');
    expect(u.searchParams.get('entry.2')).toBe('1.0.0');
  });
  it('sem identificador de campo, não pré-preenche', () => {
    const cfg = { url: 'https://docs.google.com/forms/d/e/ABC/viewform', campos: { projeto: '', versao: '' } };
    expect(linkFeedback(cfg, { projeto: 'X' })).toBe(cfg.url);
  });
});

describe('validação da configuração', () => {
  it('o modelo documentado de cadastro (projects/_modelo) é válido', () => {
    const r = projectSchema.safeParse(parse(readFileSync('projects/_modelo/project.yaml', 'utf8')));
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
  });
  it('a configuração real do portal é válida', () => {
    expect(() => carregarSite()).not.toThrow();
    expect(carregarConfigsProjetos().length).toBeGreaterThan(0);
  });
  it('rejeita formulário fora do Google Forms e campos mal formatados', () => {
    const r = siteConfigSchema.safeParse({ nome: 'a', slogan: 'b', descricao: 'c', github: { usuario: 'u' }, desenvolvedor: { nome: 'n' }, feedback: { url: 'https://exemplo.com/form', campos: { projeto: 'x', versao: '' } } });
    expect(r.success).toBe(false);
  });
  const minimo = { id: 'meu-app', nome: 'Meu App', slug: 'meu-app', resumo: 'r', descricao: 'd', categoria: 'c', status: 'estavel' };
  it('aceita um cadastro mínimo e aplica padrões', () => {
    const p = projectSchema.parse(minimo);
    expect(p.visivel).toBe(true);
    expect(p.destaque).toBe(false);
    expect(p.roadmap).toEqual([]);
  });
  it('rejeita status, slug e campos desconhecidos inválidos', () => {
    expect(projectSchema.safeParse({ ...minimo, status: 'pronto' }).success).toBe(false);
    expect(projectSchema.safeParse({ ...minimo, slug: 'Meu App', id: 'Meu App' }).success).toBe(false);
    expect(projectSchema.safeParse({ ...minimo, campoInventado: 1 }).success).toBe(false);
  });
  it('exige repositório para fontes repo: e para distribuição', () => {
    expect(projectSchema.safeParse({ ...minimo, changelog: 'repo:CHANGELOG.md' }).success).toBe(false);
    expect(projectSchema.safeParse({ ...minimo, distribuicao: { arquivoPrincipal: ['*.zip'], sistema: 'Windows' } }).success).toBe(false);
  });
  it('bloqueia caminhos com ".." nos documentos', () => {
    expect(projectSchema.safeParse({ ...minimo, documentacao: [{ slug: 'x', titulo: 'X', fonte: 'local:../../segredo.md' }] }).success).toBe(false);
  });
  it('o build falha com mensagem clara para cadastro inválido e pasta divergente', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cc-'));
    mkdirSync(join(dir, 'outro-nome'));
    writeFileSync(join(dir, 'outro-nome', 'project.yaml'), 'id: meu-app\nnome: X\nslug: meu-app\nresumo: r\ndescricao: d\ncategoria: c\nstatus: estavel\n');
    mkdirSync(join(dir, '_modelo'));
    expect(() => carregarConfigsProjetos(dir)).toThrow(ErroDeConfiguracao);
    expect(() => carregarConfigsProjetos(dir)).toThrow(/deve ser igual ao nome da pasta/);
  });
  it('projeto sem dados do GitHub não inventa versões nem downloads', () => {
    const p = montarProjeto(projectSchema.parse(minimo), null);
    expect(p.estavel).toBeNull();
    expect(p.downloads).toBeNull();
    expect(p.atualizadoEm).toBeNull();
  });
});
