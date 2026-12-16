/**
 * Mídias dos projetos (projects/<slug>/media/**), importadas pelo Astro para otimização
 * automática (WebP, dimensões explícitas, carregamento tardio).
 */
import type { ImageMetadata } from 'astro';

const arquivos = import.meta.glob<ImageMetadata>('/projects/*/media/**/*.{png,jpg,jpeg,webp,avif,gif,svg}', {
  eager: true,
  import: 'default',
});

export function midia(slug: string, arquivo: string | undefined): ImageMetadata | null {
  if (!arquivo) return null;
  return arquivos[`/projects/${slug}/media/${arquivo}`] ?? null;
}
