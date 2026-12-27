# Design System — contrato Analítico e referências históricas

> **Versão:** v1.0 (lockada em 2026-04-28)
> **Status:** direção Sage histórica; Analítico é o padrão do tenant Agrelli no checkout.
> **Direção:** Soft-tech / calmo, anti-genérico
> **Stack visual:** Sage + Atkinson Hyperlegible + IBM Plex Mono + Aerada + Phosphor (duotone)

A identidade Analítica aprovada é definida no [DESIGN.md do CRM](../../DESIGN.md). As referências Sage abaixo preservam a origem; os contratos de interação e acessibilidade continuam aplicáveis. Para limites da implementação e retomada, consultar o [SDD Analítico](../agrelli/identidade-analitica/SDD.md); a vitrine não equivale a verificação de todas as superfícies autenticadas.

## Sistema vigente e catálogo único

O contrato proprietário é [DESIGN.md](../../DESIGN.md); o escopo e os gates estão no [SDD Analítico](../agrelli/identidade-analitica/SDD.md). Para novos pixels, consultar esse contrato antes das decisões Sage preservadas abaixo.

| Responsabilidade | Owner vigente |
| --- | --- |
| Paleta, tipografia, densidade, estados, ícones e motion | `DESIGN.md` |
| Tokens operacionais e escopo Analítico | `lib/ui/identidade-analitica.css` e demais folhas Analíticas em `lib/ui/` |
| Fontes compartilhadas | `lib/ui/fonts.ts` |
| Primitives reais | `components/ui/` |
| Catálogo navegável e exemplos sintéticos | `/design-agrelli`, `app/design-agrelli/` |
| Tokens/referências do laboratório | `app/design-agrelli/tokens.css`, `tokens.json` e `gallery.json`; não substituem o contrato operacional |

Em F7.2 (2026-10-02), o layout de `/design` passou a redirecionar a árvore inteira, incluindo subrotas resolvidas sob ele, para `/design-agrelli` antes de montar filhos históricos que dependem de `VariantProvider`. O guard de autenticação existente foi preservado. A rota anterior e suas subrotas continuam exigindo sessão; só o caminho exato `/design-agrelli` está liberado publicamente. O layout anterior não injeta mais o provider, CSS ou fontes exploratórias na entrada ativa.

O censo estático não encontrou imports funcionais de `app/design` fora da própria árvore; referências em documentação/comentários e exceções de testes continuam históricas. A página e o wrapper originais estão em `app/design/historical-showcase.tsx` e `historical-layout.tsx`, sem rota própria. Os arquivos `00–09`, assets, tokens, fontes e exemplos anteriores foram preservados; outras rotas demonstrativas `app/vitrine-*` permanecem e não são declaradas eliminadas. Não remover CSS, flags ou fontes globais por inferência a partir deste censo local.

Esta consolidação define uma entrada vigente para o catálogo; não comprova migração visual integral, navegador autenticado, instalação ou produção.

## Índice histórico

| # | Documento | O que cobre |
|---|-----------|-------------|
| 00 | [Overview](./00-overview.md) | Filosofia, princípios, referências |
| 01 | [Foundation Tokens](./01-foundation-tokens.md) | Spacing, radius, shadow, motion, z-index |
| 02 | [Paleta Sage](./02-palette-sage.md) | 22 stops com hex (light + dark), estados, contraste |
| 03 | [Tipografia](./03-typography.md) | Atkinson Hyperlegible, escala, IBM Plex Mono |
| 04 | [Densidade Aerada](./04-density-aerada.md) | Row 56 / gap 24, quando overrider |
| 05 | [Iconografia Phosphor](./05-iconography-phosphor.md) | Duotone, mapeamento por feature |
| 06 | [Componentes](./06-components.md) | shadcn customizado + componentes do produto |
| 07 | [Motion Language](./07-motion-language.md) | 4 tipos canônicos, curvas, durations |
| 08 | [Voz e Tom](./08-voice-and-tone.md) | PT-BR profissional calmo, microcopy |
| 09 | [Anti-patterns](./09-anti-patterns.md) | O que não fazer, com alternativas |

## Mapa histórico de decisões — direção Sage

| Decisão | Onde está canonizada | Quando consultar |
|---------|----------------------|------------------|
| Cor (hex, stop, estado) | `02-palette-sage.md` + `app/design/lib/tokens.ts` | Sempre que precisar referenciar uma cor |
| Spacing / radius / shadow | `01-foundation-tokens.md` + `app/design/lib/tokens.ts` | Toda vez que escrever CSS de layout |
| Tamanho/peso de texto | `03-typography.md` | Ao criar headers, body, dados, captions |
| Altura de linha de inbox / kanban / tabela | `04-density-aerada.md` | Ao desenhar listas e grids |
| Qual ícone usar para feature X | `05-iconography-phosphor.md` | Ao adicionar novo ícone |
| Variant/state de um componente shadcn | `06-components.md` | Antes de criar novo componente |
| Duração e curva de animação | `07-motion-language.md` | Toda vez que adicionar `transition` ou `animation` |
| Copy de erro/sucesso/empty | `08-voice-and-tone.md` | Ao escrever microcopy |
| "Posso usar X?" (Inter, gradient roxo, etc.) | `09-anti-patterns.md` | Quando em dúvida sobre uma escolha |

## Código histórico preservado

- `app/design/lib/tokens.ts` — tokens em TypeScript (cor, spacing, radius, shadow, motion)
- `app/design/lib/fonts.ts` — config das fontes via `next/font/google`
- `app/design/showcase.css` — CSS vars `.ds-*` do laboratório histórico
- `app/design/` — fontes, tokens e exemplos históricos; `/design` redireciona para `/design-agrelli`

## Versionamento

- **v1.0** (2026-04-28) — paleta Sage, tipografia Atkinson, densidade Aerada, iconografia Phosphor lockados.
- Mudanças de versão maior exigem PR + revisão do design owner. Patches (ajuste de hex em ±2 luminosidade, novos ícones, novos exemplos de microcopy) podem ir direto.
