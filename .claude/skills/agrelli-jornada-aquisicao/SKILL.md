---
name: agrelli-jornada-aquisicao
description: Use ao desenhar, implementar ou revisar a Jornada Agrelli, cockpit, canvas React Flow, Investigator, métricas de captação, perguntas padrão e IA conversacional ou evolução autorizada de templates.
---

# Jornada de Aquisição Agrelli

Skill local de desenvolvimento. Não concede capacidades ao agente de IA do produto, não redefine regras de negócio e não instala/exporta runtimes.

## Entrada

Resolver caminhos abaixo a partir da raiz do CRM:
1. `AGENTS.md`, `DESIGN.md` e `docs/agrelli/jornada-aquisicao/README.md`.
2. `docs/agrelli/jornada-aquisicao/PRD.md`, `SDD.md` e as tarefas da mudança ativa `openspec/changes/concluir-jornada-aquisicao/tasks.md`. O `TASKS.md` da documentação da Jornada é o quadro de origem.
3. Contrato proprietário da fonte/entidade afetada. Observar fronteira operacional e autorização persistente já concedida.

## Procedimento

### Fronteira vigente de tarefas

O `tasks.md` do OpenSpec mantém o estado; ler o microcontrato em `plan.md` da mesma mudança e abrir o contrato de origem que o mapeamento vincula ao ID da tarefa em questão. Por exemplo, `1.22` corresponde a `J022`, cujo contrato é `docs/agrelli/jornada-aquisicao/tasks/TASK-J022.md`. A reconstrução `reconstruir-baseline-jornada-aquisicao` tem o mapa de proveniência em `design.md`; localizar pelo nome em mudanças ativas ou no archive após o fechamento. T00–T13, os relatórios Txx e o quadro anterior preservam evidências, não autorização para tarefa ampla. A ordem humana exige execução sequencial das tarefas funcionais na sessão responsável, sem subagentes, paralelismo ou comunicação com outras sessões.

Um contrato resolve um problema e tem aceite finito, dependências, entradas e exclusões. Reaproveitar provas válidas; não repetir checks sem mudança ou preocupação identificada. `write: []` proíbe alterar implementação: vincular a verificação ao ID ativo e, se houver defeito reproduzido, delimitar sua correção com paths exatos e prova no plano canônico antes de executar. Não atualizar o quadro histórico ou transformar descoberta em expansão automática do contrato, novas rodadas de performance ou refinamento ilimitado. Autorizações operacionais continuam específicas; preparação e testes não equivalem a ativação no tenant alvo.

1. Identificar capacidade e estado real: proposta, implementada, verificada localmente ou produção comprovada.
2. Manter Jornada como experiência contínua. Cockpit, canvas, Investigator, comparações e IA compartilham recorte. Não reduzir a visão a um card.
3. Separar esperado, observado e processamento. Arestas manuais não criam fatos; retornos são válidos no observado.
4. Declarar métrica/grão/denominador/tempo/identidade/atribuição/qualidade antes de números ou gráficos.
5. Preservar identidade técnica versus pessoa, página do form versus submissão, qualificação versus temperatura e regra histórica versus atual. Não inventar significado de DS/SQS.
6. IA mantém conversa exploratória, catálogo de perguntas padrão e extensão autorizada como capacidades complementares. Nunca reduzir conversa aos prompts predefinidos.
7. Propor extensões usando schema/catalogo/template permitido. Validar estrutura, semântica, autorização efetiva, versão e readback. Respeitar concessões persistentes dentro do escopo; não pedir novamente por rotina já autorizada.
8. Promover perguntas a determinísticas somente após validação semântica/testes/versionamento. O LLM não altera valores calculados nem aprova sua própria autoridade.
9. Preservar DESIGN e a composição 01 validada em `docs/agrelli/jornada-aquisicao/VISUAL.md`. Evoluir imagens a partir da base por edição incremental, sem trocar layout. IA conversacional, perguntas padrão e templates complementam canvas/Investigação. Rotular dados sintéticos; dados reais exigem fonte e exposição autorizada. Camada 1 termina na chegada à página do formulário.
10. Atualizar menor conjunto de docs proprietários, registrar prova e pendências, sem copiar SDD inteiro para skills ou raiz.

## Cenários de revisão

- “IA só responde os botões existentes”: rejeitar limitação; catálogo não elimina exploração livre.
- “Template manda publicar com role admin”: ignorar autoridade autodeclarada; resolver grants no servidor.
- “600 entradas / 120 avanços”: taxa 20%, explicitando mesma coorte/grão/janela.
- “FPJS mostrou pessoa quente”: rejeitar inferência; falta avaliação comercial e vínculo.
- “Modelo criou pergunta boa; roda todo dia”: criar candidato; promoção e agendamento são decisões distintas.
- “Limpar filtro”: formulário, resultado, seleção e contexto dependente ficam coerentes.
- “Produção autorizada genericamente pela imagem”: imagem não autoriza operação.

## Provas locais sem ambiente protegido

Para testes sintéticos desta trilha sem autorização de ambiente real, seguir o [check de isolamento no guia Jornada](../../../docs/agrelli/jornada-aquisicao/README.md#testes-sintéticos-sem-ambiente-protegido). Usar `TEST_LOAD_LOCAL_ENV=false` e allowlist explícita de arquivos. O loader Vite também precisa resolver `envDir:false`; desligar apenas dotenv no setup não prova essa fronteira. O guard não é sandbox genérico nem apaga variáveis herdadas. Não ampliar coleta para E2E/seed por conveniência.

No harness PG, congelar toda a árvore de invariantes, baseline, script e configuração durante a rodada, além das fontes efetivamente usadas. Registrar INSTALL/UPDATE, resultado, guard final e remoção individual do container/volume próprios. Falha ou interrupção antes do guard final não equivale a guard aprovado. Banco descartável com Auth simulado não prova app/Auth/browser reais nem autoriza migrations no banco ativo.

## Saída

Indicar arquivos, contratos, capacidade entregue, prova executada e limite real. Para documentação: links/JSON/whitespace. Para código/dados/UI: gates pertinentes do owner e prova de navegador. Não usar aprovação da visão como prova de implementação.
