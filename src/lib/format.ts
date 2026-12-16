/** Formatação em português do Brasil. */
import type { ProjectConfig } from './schema.ts';

const FUSO = 'America/Sao_Paulo';

export function formatarBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const unidades = ['KB', 'MB', 'GB'];
  let valor = bytes / 1024;
  let i = 0;
  while (valor >= 1024 && i < unidades.length - 1) {
    valor /= 1024;
    i++;
  }
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unidades[i]}`;
}

export function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: FUSO });
}

export function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: FUSO, timeZoneName: 'short' });
}

export function formatarNumero(n: number): string {
  return n.toLocaleString('pt-BR');
}

export const ROTULO_STATUS: Record<ProjectConfig['status'], string> = {
  'em-desenvolvimento': 'Em desenvolvimento',
  experimental: 'Experimental',
  estavel: 'Estável',
  'em-manutencao': 'Em manutenção',
  descontinuado: 'Descontinuado',
};

export const ROTULO_ROADMAP: Record<ProjectConfig['roadmap'][number]['status'], string> = {
  planejado: 'Planejado',
  'em-analise': 'Em análise',
  'em-desenvolvimento': 'Em desenvolvimento',
  'em-testes': 'Em testes',
  concluido: 'Concluído',
};

/** Versão exibida sem o "v" inicial da tag. */
export function versaoDaTag(tag: string): string {
  return tag.replace(/^v(?=\d)/i, '');
}
