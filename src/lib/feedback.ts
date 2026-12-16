/**
 * Links da Central de Sugestões e Feedback (Google Forms).
 * Nenhum endereço é inventado: sem URL configurada, devolve `null` e a interface mostra "em configuração".
 */
import type { SiteConfig } from './schema.ts';

export interface OpcoesFeedback {
  /** Texto da opção do projeto no campo "Projeto relacionado". */
  projeto?: string | undefined;
  /** Versão utilizada (campo opcional). */
  versao?: string | undefined;
}

export function feedbackConfigurado(cfg: SiteConfig['feedback']): boolean {
  return cfg.url !== '';
}

/** Monta o link do formulário, pré-preenchido quando os identificadores dos campos estiverem configurados. */
export function linkFeedback(cfg: SiteConfig['feedback'], opcoes: OpcoesFeedback = {}): string | null {
  if (!feedbackConfigurado(cfg)) return null;
  const url = new URL(cfg.url);
  const preencher: [string, string | undefined][] = [
    [cfg.campos.projeto, opcoes.projeto],
    [cfg.campos.versao, opcoes.versao],
  ];
  const validos = preencher.filter((p): p is [string, string] => p[0] !== '' && !!p[1]);
  if (validos.length > 0) {
    url.searchParams.set('usp', 'pp_url');
    for (const [campo, valor] of validos) url.searchParams.set(campo, valor);
  }
  return url.toString();
}
