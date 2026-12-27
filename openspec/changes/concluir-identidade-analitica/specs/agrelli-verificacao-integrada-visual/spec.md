## Purpose

Definir o alcance das provas residuais de apresentação, do piloto Inbox e da fronteira com a Jornada, com critérios verificáveis para o gate integrado F7.3.

## ADDED Requirements

### Requirement: PROVA-HARNESS — Admissão da validação

O responsável MUST verificar configuração, coleta, setup/imports, alvo e efeitos antes da execução. `envDir:false` e lista literal não isolam dados ou rede. Referências: SDD-10, HANDOFF-fidelidade-visual §9, `tests/setup/vitest.setup.ts` e `playwright.config.ts`; não abrir arquivos de ambiente.

Rule: BR-IA-HARNESS
Decision: approved

#### Scenario: Inventário suficiente para submeter o ensaio
Scenario ID: AC-IA-HARNESS-DELIMITADO
- **WHEN** o inventário identifica todos os arquivos/imports relevantes e prova que o ensaio pretendido não lê ambiente vivo nem dispara seed ou efeitos externos
- **THEN** descreve o comando literal, efeito esperado, destino, condição de parada e controle negativo para autorização específica; elaborar o inventário não executa o comando.

#### Scenario: Descoberta ou destino incerto suspende o ensaio
Scenario ID: AC-IA-HARNESS-INDETERMINADO
- **WHEN** configuração ampla, setup transitivo, identidade do destino ou efeitos não são delimitados
- **THEN** a execução não é admitida; não repetir discovery, usar o banco ativo ou presumir isolamento pela configuração.

### Requirement: PROVA-INBOX — Matriz funcional isolada do piloto

F5.4 MUST comprovar em matriz isolada busca, abas/unread, escopo/permissões, seleção/deep-link, retorno, rascunho, citação/mídia, bloqueio, envio de teste e realtime. Fronteira fechada conta apenas no seu alcance. SDD-08/10, matriz do piloto, `tests/e2e/inbox-tempo-real.spec.ts` e `tests/unit/analytic-inbox.vitest.config.mts`.

Rule: BR-IA-PROVA-INBOX
Decision: approved

#### Scenario: Fluxos complementares em fixture autorizada
Scenario ID: AC-IA-PROVA-INBOX-E2E
- **WHEN** contas sintéticas exercitam duas pertenças/permissões, um caso permitido e um bloqueado, com transporte de teste delimitado
- **THEN** o recibo distingue capacidades de cada papel, atualização realtime, envio permitido recebido só no destino controlado e bloqueio sem saída, vinculados a navegador, versão e fixture, sem escrita comercial real.

#### Scenario: Fixture visual ou usuário real não fecha F5.4
Scenario ID: AC-IA-PROVA-INBOX-INSUFICIENTE
- **WHEN** a prova tem somente mock/HTML, conversa vazia, sessão de cliente ou não mede realtime e envio controlado
- **THEN** anexar só a evidência pertinente e manter F5.4 aberta; não abrir conversas reais ou criar registros para preencher a matriz.

### Requirement: PROVA-MATRIZ — Regressões de apresentação ainda não cobertas

A revisão MUST qualificar as lacunas sem recontar a missão 24fd8667: overlays longos/aninhados, `action`+`cancel`, coarse, movimento reduzido, 200% quando exigido e superfícies autorizadas de onboarding/plataforma. Marca só exige diagnóstico se houver discrepância reproduzível. DESIGN §§3–9, SDD-10 e `tests/unit/analytic-external.vitest.config.mts`.

Rule: BR-IA-PROVA-MATRIZ
Decision: approved

#### Scenario: Ampliar amostra com uma diferença observável
Scenario ID: AC-IA-PROVA-MATRIZ-OBSERVAVEL
- **WHEN** um caso pertinente é reproduzido em estado e viewport comparáveis, com contexto autorizado
- **THEN** registrar medidas de foco/teclado, tema, limites de toque e overflow, ou, para marca, token vencedor no consumidor e no portal; mostrar controle próximo que não apresenta o defeito.

#### Scenario: Exceção de uma rodada não vira regra ou diagnóstico
Scenario ID: AC-IA-PROVA-MATRIZ-LIMITE
- **WHEN** só há HTML estático, recipiente estreito dentro de desktop, registro dos 150% ou aviso emitido pelo layout legado
- **THEN** essa evidência não certifica viewport móvel hidratado, 200%, perfil protegido, nem defeito da paleta Analítica; não revogar a dispensa histórica nem reabrir casos já aceitos sem deriva observada.

### Requirement: PROVA-SEAM — Consumo de prova da Jornada pelo domínio Visual

Visual MUST consumir a prova da Jornada por referência. J049–J055, catálogo configurado, run, isolamento e IA continuam com Jornada e não condicionam o aceite do estado visual vazio. Referências: TASKS Jornada, contrato analítico, `app/app/journey/page.tsx` e `tests/e2e/analytic-journey-local-origin.mjs`.

Rule: BR-IA-PROVA-SEAM
Decision: approved

#### Scenario: Recibo de domínio é comparável e reaproveitável
Scenario ID: AC-IA-PROVA-SEAM-RECEBIDO
- **WHEN** Jornada fornece os readbacks autorizados de catálogo, run, seleção e fatos (J023/J026–J031) e a amostra de navegador é compatível com o alvo, candidato e DTO
- **THEN** o relatório referencia o recibo e verifica a ligação visível entre o mesmo recorte, canvas e investigação; não recria catálogo/consultas e não anuncia M3 por inferência. Recibo de run sem essa ligação não prova integração alimentada.

#### Scenario: Catálogo vazio ou negação conserva os limites
Scenario ID: AC-IA-PROVA-SEAM-VAZIO
- **WHEN** só há `200/items0`, apresentação com fixture ou negação do guard
- **THEN** o relatório aceita apenas o estado visual comprovado e mantém integração alimentada atribuída à Jornada. A negativa e o vazio não são provas equivalentes. O aceite documental de `2.3` conserva somente o vazio histórico da rota autenticada; fixture rotulada e ausência de prova alimentada não alteram esse aceite.

### Requirement: PROVA-INTEGRAL — Fechamento rastreável de F7.3

O fechamento MUST ligar candidato, checks, matriz, revisão independente e entradas documentais ao alcance reivindicado. Build, lint, typecheck, suíte geral e browser têm denominadores diferentes. Considerar `package.json`, `docs/testing/user-journey-map.md` e `docs/agrelli/identidade-analitica/VALIDACAO.{md,json}`. As entradas de arquitetura precisam concordar sem alterar retrospectivamente o relato ou o contrato visual.

Rule: BR-IA-PROVA-INTEGRAL
Decision: approved

#### Scenario: Gate completo com recibos vinculados
Scenario ID: AC-IA-PROVA-INTEGRAL-CANDIDATO
- **WHEN** as provas pertinentes e os gates de regressão são executados no candidato exato, com revisão independente e concordância nas entradas documentais
- **THEN** o dossiê registra comandos, resultado, denominador e candidato, e reconcilia a projeção conjunta dos fragmentos, instruções, checklist e vitrine com suas fontes sucessoras. Na seção montada em memória, a presença de 03A não compensa uma alegação simultânea de 08A vigente. A disposição documental não atesta instalação nem gate geral.

#### Scenario: Resultado focal não suplanta suíte incompleta
Scenario ID: AC-IA-PROVA-INTEGRAL-PARCIAL
- **WHEN** há apenas sucesso focal, build anterior, `49/50` de reexecução ou anexo ausente
- **THEN** não registrar F7.3 como verde integral; preservar resultados originais, não somar recortes sobrepostos nem convertê-los em jornadas executadas.
