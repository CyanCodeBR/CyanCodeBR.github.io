/**
 * Verificação estrutural dos workflows do GitHub Actions (complementa o actionlint, quando disponível).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

interface Passo {
  uses?: string;
  run?: string;
  id?: string;
}
interface Job {
  'runs-on'?: string;
  needs?: string | string[];
  steps?: Passo[];
  outputs?: Record<string, string>;
  permissions?: unknown;
}
interface Workflow {
  name?: string;
  on?: unknown;
  permissions?: unknown;
  jobs?: Record<string, Job>;
}

const arquivos = [
  ...readdirSync('.github/workflows').map((f) => join('.github/workflows', f)),
  'docs/modelos/notificar-cyancode.yml',
];

describe.each(arquivos)('%s', (arquivo) => {
  const texto = readFileSync(arquivo, 'utf8');
  const wf = parse(texto) as Workflow;

  it('é YAML válido com nome, gatilhos e jobs', () => {
    expect(wf.name).toBeTruthy();
    expect(wf.on).toBeTruthy();
    expect(Object.keys(wf.jobs ?? {}).length).toBeGreaterThan(0);
  });

  it('declara permissões mínimas no nível do workflow', () => {
    expect(wf.permissions).toEqual({ contents: 'read' });
  });

  it('jobs têm runner, passos válidos e dependências existentes', () => {
    const jobs = wf.jobs ?? {};
    for (const [nome, job] of Object.entries(jobs)) {
      expect(job['runs-on'], nome).toBeTruthy();
      for (const passo of job.steps ?? []) {
        expect(!!passo.uses !== !!passo.run, `${nome}: cada passo usa "uses" OU "run"`).toBe(true);
        if (passo.uses) expect(passo.uses, nome).toMatch(/^[\w.-]+\/[\w.-]+@v\d+$/);
      }
      for (const dep of [job.needs ?? []].flat()) expect(Object.keys(jobs), `${nome} → needs ${dep}`).toContain(dep);
    }
  });

  it('referências a needs.<job>.outputs e steps.<id> existem', () => {
    const jobs = wf.jobs ?? {};
    for (const m of texto.matchAll(/needs\.([\w-]+)\.outputs\.([\w-]+)/g)) {
      expect(Object.keys(jobs[m[1]!]?.outputs ?? {}), m[0]).toContain(m[2]);
    }
    const ids = Object.values(jobs).flatMap((j) => (j.steps ?? []).map((s) => s.id).filter(Boolean));
    for (const m of texto.matchAll(/steps\.([\w-]+)\.outputs/g)) expect(ids, m[0]).toContain(m[1]);
  });

  it('não interpola dados controlados pelo evento diretamente em scripts (injeção)', () => {
    for (const job of Object.values(wf.jobs ?? {})) {
      for (const passo of job.steps ?? []) {
        expect(passo.run ?? '').not.toMatch(/\$\{\{\s*github\.event\./);
        expect(passo.run ?? '').not.toMatch(/\$\{\{\s*secrets\./);
      }
    }
  });
});
