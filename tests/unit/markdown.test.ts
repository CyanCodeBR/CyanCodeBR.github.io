import { describe, expect, it } from 'vitest';
import { dividirChangelog, renderizarMarkdown, resolverCaminho } from '../../src/lib/markdown.ts';

const ctx = { repo: { nomeCompleto: 'o/r', branch: 'v1.0.0' }, caminhoArquivo: 'docs/guia/LEIA.md', paginasPortal: new Map([['docs/OUTRO.md', '/portal/doc/outro/']]) };

describe('sanitização', () => {
  it('remove scripts, eventos e URLs javascript:', () => {
    const { html } = renderizarMarkdown('<script>alert(1)</script>\n\n<img src="x.png" onerror="alert(1)">\n\n[x](javascript:alert(1))\n\n<iframe src="https://e.com"></iframe>', ctx);
    expect(html).not.toMatch(/<script|onerror|javascript:|<iframe/i);
  });
  it('mantém tabelas, código e listas do GFM', () => {
    const { html } = renderizarMarkdown('| a | b |\n|---|---|\n| 1 | 2 |\n\n```js\nconst x = 1;\n```\n\n- [x] feito');
    expect(html).toContain('<table>');
    expect(html).toContain('class="tabela-rolavel"');
    expect(html).toContain('<pre tabindex="0">');
    expect(html).toContain('type="checkbox"');
  });
  it('não permite ids arbitrários que colidam com a página', () => {
    const { html } = renderizarMarkdown('<div id="conteudo">x</div>');
    expect(html).not.toContain('id="conteudo"');
  });
});

describe('links', () => {
  it('resolve caminhos relativos', () => {
    expect(resolverCaminho('docs/guia/LEIA.md', '../img/a.png')).toBe('docs/img/a.png');
    expect(resolverCaminho('docs/LEIA.md', '/README.md')).toBe('README.md');
    expect(resolverCaminho('README.md', './docs/x.md')).toBe('docs/x.md');
  });
  it('reescreve links e imagens relativos para o GitHub na referência sincronizada', () => {
    const { html } = renderizarMarkdown('[a](../../CHANGELOG.md#topo) ![i](img/f.png)', ctx);
    expect(html).toContain('href="https://github.com/o/r/blob/v1.0.0/CHANGELOG.md#topo"');
    expect(html).toContain('src="https://raw.githubusercontent.com/o/r/v1.0.0/docs/guia/img/f.png"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
  it('aponta para a página do portal quando o documento também é publicado', () => {
    const { html } = renderizarMarkdown('[o](../OUTRO.md#s)', ctx);
    expect(html).toContain('href="/portal/doc/outro/#s"');
  });
  it('mantém âncoras locais', () => {
    expect(renderizarMarkdown('[x](#secao)', ctx).html).toContain('href="#secao"');
  });
});

describe('estrutura', () => {
  it('extrai o h1 como título, coleta h2/h3 e converte avisos do GitHub', () => {
    const r = renderizarMarkdown('# Título\n\n## Instalação\n\n### Passo\n\n> [!WARNING]\n> Cuidado aqui.');
    expect(r.titulo).toBe('Título');
    expect(r.html).not.toContain('<h1');
    expect(r.titulos).toEqual([
      { nivel: 2, texto: 'Instalação', id: 'instalação' },
      { nivel: 3, texto: 'Passo', id: 'passo' },
    ]);
    expect(r.html).toContain('class="aviso aviso-warning"');
    expect(r.html).toContain('Atenção');
    expect(r.html).not.toContain('[!WARNING]');
  });
  it('divide o changelog por versão ignorando blocos de código', () => {
    const md = '# Changelog\n\n## [1.1.0] - 2026-12-16\n### Adicionado\n- x\n```\n## [falso]\n```\n## [1.0.0] - 2026-12-01\n- y';
    const s = dividirChangelog(md);
    expect(s.map((x) => x.versao)).toEqual(['1.1.0', '1.0.0']);
    expect(s[0]?.corpo).toContain('## [falso]');
  });
});
