# Identidade visual CyanCode

## Conceito

**Cyan** (a cor ciano, identidade do desenvolvedor) + **Code** (programação). O símbolo une **dois "C" concêntricos** — Cyan e Code — e um **cursor de texto** na abertura: o código sendo escrito. Slogan: *Transformando ideias em código.*

## Arquivos (`public/brand/`, gerados por `npm run brand`)

| Arquivo | Uso |
|---|---|
| `cyancode-principal-{escuro,claro,mono,mono-branco}.svg/.png` | Logotipo principal (símbolo, nome e slogan). |
| `cyancode-horizontal-*.svg/.png` | Versão horizontal (cabeçalhos, assinaturas). |
| `cyancode-simbolo-*.svg/.png` | Símbolo independente (ícones, avatares). |
| `cyancode-icone-512.png` | Ícone quadrado com fundo. |
| `cyancode-og.png` | Imagem de compartilhamento (1200×630). |
| `public/favicon.svg`, `favicon.ico` (16/32/48), `apple-touch-icon.png` | Favicons. |

`escuro` = para fundos escuros; `claro` = para fundos claros; `mono` = preto; `mono-branco` = branco. PNGs com fundo transparente. O texto dos SVGs está convertido em contornos (não depende de fonte instalada).

## Paleta

| Elemento | Escuro | Claro | Observação |
|---|---|---|---|
| Destaque / botões | `#00BCD4` | `#006D77` | Ciano puro em fundo branco teria contraste 2,2:1 (reprovado); `#006D77` tem 6,1:1. |
| Ciano luminoso | `#00E5FF` | `#00ACC1` (símbolo) | Hover, brilho e detalhes. |
| Fundo | `#0B1120` | `#FFFFFF` | |
| Superfícies | `#111827` | `#FFFFFF` / `#F1F5F9` | |
| Texto | `#F8FAFC` (18:1) | `#0B1120` (18,8:1) | |
| Texto secundário | `#94A3B8` (7,3:1) | `#475569` (7,6:1) | |

Todas as combinações de texto atendem WCAG AA (verificado por axe nos dois temas). Botão primário escuro: texto `#0B1120` sobre `#00BCD4` (8,2:1).

## Tipografia e estilo

- **Ubuntu** (400, 500, 700), servida pelo próprio portal; alternativas do sistema como reserva.
- Cantos arredondados (8–12 px), bordas finas, sombras suaves.
- Brilho ciano apenas em foco/hover e no hero; animações curtas, desativadas com `prefers-reduced-motion`.
- O cursor do símbolo pisca no cabeçalho e no hero (também desativado com movimento reduzido).

## Projetos

Cada projeto pode definir `cores.primaria` (faixa e degradê do topo da página) e `cores.fundoLogo`, preservando os componentes e o tema CyanCode.
