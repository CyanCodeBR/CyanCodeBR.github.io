/** Linha do tempo de lançamentos de todos os projetos visíveis. */
import { projetosVisiveis, type Projeto } from './catalog.ts';
import type { Release } from './schema.ts';

export interface Novidade {
  projeto: Projeto;
  release: Release;
}

export function novidades(limite?: number): Novidade[] {
  const lista = projetosVisiveis()
    .flatMap((projeto) => projeto.releases.map((release) => ({ projeto, release })))
    .sort((a, b) => b.release.publicadoEm.localeCompare(a.release.publicadoEm));
  return limite ? lista.slice(0, limite) : lista;
}
