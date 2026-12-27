# agrelli-vitrine-analitica Specification

## Purpose

Preservar a entrada canônica da vitrine e a distinção entre acervo de referências e demonstrações sintéticas, com sua fronteira pública exata.

## Requirements

### Requirement: VITRINE-ROTA — Catálogo canônico e abertura pública exata

O CRM MUST servir a vitrine pública em `/design-agrelli` e redirecionar a entrada histórica `/design` quando o guard existente permite alcançá-la, antes de montar filhos antigos. O catálogo não autoriza subrotas, tenant ou plataforma. Fontes: SDD-12, `docs/design-system/README.md`, `app/design/layout.tsx`, `app/design-agrelli/page.tsx`, `lib/auth/public-paths.ts` e `lib/auth/public-paths.test.ts`.

Rule: BR-IA-VITRINE-ROTA
Decision: approved

#### Scenario: Entrada pública e redirecionamento histórico
Scenario ID: AC-IA-VITRINE-ENTRADA
- **WHEN** o visitante pede `/design-agrelli` ou um usuário autorizado chega pela antiga `/design`
- **THEN** o primeiro caminho mostra o catálogo sem login; a entrada antiga converge para o catálogo antes de montar a árvore histórica.

#### Scenario: Caminho parecido não herda abertura
Scenario ID: AC-IA-VITRINE-EXATA
- **WHEN** um visitante sem sessão pede `/design-agrelli/private`, `/design-agrelli-extra` ou `/app/inbox`
- **THEN** a exceção exata da vitrine não abre essas rotas.

### Requirement: VITRINE-PROVENIENCIA — Demonstrações rotuladas e acervo inteligível

O catálogo MUST distinguir referência aprovada, complemento, ideia não selecionada e captura histórica. A composição 01 usa componentes reais e golden DTO rotulado como sintético; cursor/ação indisponível permanece explícito. DESIGN V01, HANDOFF-V07 e VISUAL da Jornada. Owners: `app/design-agrelli/gallery.json` e `app/design-agrelli/_components/journey-specimen.tsx`.

Rule: BR-IA-VITRINE-PROVENIENCIA
Decision: approved

#### Scenario: Referência e demonstração representam coisas diferentes
Scenario ID: AC-IA-VITRINE-ROTULO
- **WHEN** a vitrine abre a prancha 01 ou exercita as páginas de evidência do espécime
- **THEN** a prancha 01 é identificada como composição aprovada, o espécime usa dados sintéticos e a imagem 02 é complemento, não substituta da composição 01. Após as duas páginas sintéticas, outro cursor é indisponível.

#### Scenario: Demonstração não é ativação ou prova de produção
Scenario ID: AC-IA-VITRINE-SEM-EFEITO
- **WHEN** alguém usa o filtro/seleção na bancada ou abre um registro histórico da galeria
- **THEN** o comportamento é local à demonstração: não consulta/ativa motor ou IA, não envia mensagens, não semeia dados e não altera o estado de aprovação da referência.
