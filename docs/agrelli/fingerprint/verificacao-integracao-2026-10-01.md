# Verificação da integração Fingerprint — 2026-10-01

**Estado final desta rodada: código local com gates unitários, tipos, lint e PostgreSQL aprovados. Não ativado no banco em uso.** A tela com dados preenchidos ainda não tem prova E2E visual. Não houve recuperação histórica, importação de dados reais, publicação ou promoção comercial.

## Resultado

| Gate | Resultado final |
| --- | --- |
| `pnpm typecheck` | Exit 0 |
| `TEST_LOAD_LOCAL_ENV=false pnpm test:unit --maxWorkers=8` | 803 arquivos aprovados; 8.440 testes aprovados e 1 expected fail; exit 0 |
| `pnpm test:db` | 194 arquivos aprovados; 1.537 testes aprovados, 1 expected fail e 1 skipped; exit 0 |
| Instalação e reaplicação do baseline | Ambas aprovadas, PostgreSQL 15 descartável |
| Repetição DB focada após ajustes de tipos/whitespace | 8 testes aprovados; install/update aprovados; exit 0 |
| Vitest isolado final de adaptadores, serviço, API e renderização | 5 arquivos, 24 testes aprovados; exit 0 |
| node:test do importador | 9 testes aprovados; exit 0 |
| ESLint geral | Exit 0; 0 erros e 360 avisos |
| ESLint final dos arquivos alterados após o lint geral | Exit 0, sem erros/avisos |
| Lints de canal e hierarquia de papel | Aprovados |
| Conferência de release | Aprovada, apenas leitura; nada publicado |
| `git diff --check`, links locais e tripla da migration | Aprovados |

As suítes amplas foram executadas até o fim, sem interrupção. Depois delas, foram regenerados os tipos e corrigida a precisão do timestamp legado; 24 testes unitários focados, 8 invariantes DB e 9 node:test foram executados novamente, além de typecheck e lint dos arquivos afetados. A migration não mudou semanticamente depois do DB completo. Não atribuir o skipped ou expected fail à cobertura do novo fluxo: os oito invariantes Fingerprint passaram normalmente.

## O que foi exercitado

- Replay concorrente gera um evento e um snapshot; mesma revisão retorna recibo duplicate.
- A→B→A é conflito explícito: revisão antiga não reativa silenciosamente contexto anterior.
- Origem deve corresponder à organização, request e horário do evento; sinais malformados/duplicados são recusados.
- Organização diferente não recebe registros; sessão sem membership e anon são recusados; acesso direto às tabelas é revogado.
- Adaptador real do código → source/jornada → snapshot → relatório validado: integração sintética no PostgreSQL. Falha de persistência reverte a transação, sem origem órfã.
- Limite da lista não reduz os totais da janela; nenhum Contact ou outbox comercial nasce do fluxo.
- API exige sessão/papel, rejeita tenant no input, sanitiza erro e retorna no-store.
- MCP usa organização do contexto e a mesma RPC/validação; mcp:read/agent. Registro da tool não prova agente habilitado nem avaliação semântica de um LLM.
- Renderização sintética cobre erro, vazio, lista truncada e false versus sinal ausente.
- Duas amostras reais anteriores, legado/V4 do mesmo evento, passaram offline pelo adaptador e DTO: 14 sinais e 21 métricas/janelas. [Resultado sem dados pessoais](verificacao-dto-amostras-2026-10-01.json). Não é amostra representativa do histórico.

## Falhas encontradas e reparadas no ciclo

1. Duplicidade de tradução introduzida na tela nova: removida.
2. Vínculo de origem insuficiente: a função agora exige request/horário além do tenant.
3. Saída IA validava só a versão: passou a validar o DTO e eliminar campos não declarados.
4. Varredura anon do baseline ocorria antes dos apêndices Agrelli: reposicionada no final, preservando migrations históricas.
5. Testes de servidor executavam em jsdom: ambiente Node explícito na leitura da Jornada e importação de leads. Nenhuma importação real de leads foi feita.
6. Enumeração de skills seguia links pessoais injetados por outro aplicativo: o distribuidor agora enumera diretórios reais do produto; teste sintético prova que não segue o link. Nenhuma skill pessoal foi modificada ou removida, e as verificações de conteúdo/espelho das skills do produto continuam ativas.
7. Textos da Jornada escapavam do tradutor: conectados ao tradutor existente, com entradas em espanhol. Sem alteração na semântica dos fatos de navegação.
8. Precisão de tempo legado: o uso de `time` perdia 428 ms na amostra real; agora `timestamp` numérico tem precedência e os formatos convergem. O invariante de integração verifica V4 e legado persistindo no mesmo evento, com revisão separada. [Comparação sem valores identificadores](verificacao-equivalencia-formatos-2026-10-01.json).
9. Paralelismo padrão produziu timeouts: a execução completa com concorrência limitada isolou falhas reais; depois dos reparos, a rodada final completa ficou verde.

Controle negativo: um plugin temporário do Vitest trocou `value == null` por `!value` apenas em memória. Três testes reprovaram, detectando a perda de false/zero. Sem a mutação, os 23 testes focados passaram. O código em disco não foi sabotado e o plugin temporário foi removido.

## Navegador e limites operacionais

No Chrome autenticado do CRM local, a navegação Jornada → Contexto da aquisição chegou à tela nova. A tela apresentou o alerta de leitura indisponível, em vez de fabricar total zero, pois esta tarefa não aplicou a migration ao banco ativo. Não houve overflow horizontal no viewport medido. [Evidência DOM/geométrica sanitizada](verificacao-browser-2026-10-01.json); não há screenshot nem prova visual de lista preenchida.

Falta validar a tela preenchida em E2E autenticado sintético com a migration disponível no ambiente correspondente. Aplicação no banco ativo depende da autorização operacional definida no AGENTS. Não se reiniciaram CP, CRM ou banco ativo.

O catálogo `lib/database.types.ts` foi regenerado com `public.ecr.aws/supabase/postgres-meta:v0.99.0`, imagem já presente na máquina, em modo `PG_META_GENERATE_TYPES=typescript` contra o banco descartável do harness. Nenhum pacote foi instalado e não se consultou o banco ativo. A saída foi apenas aditiva: tabelas/RPCs novas e campos de uma view de agenda já existentes no baseline, mas ausentes no catálogo antigo. Nenhum conteúdo anterior foi removido. O consumidor agora usa o tipo Database gerado junto com a validação Zod. O teste e a saída temporários de geração foram removidos.

Backfill retomável, armazenamento bruto/retencão, catálogo explícito de conexões, resolução de mídia e insights/coortes continuam pendentes. O importador local usa conexão administrativa; a nova RPC isolada aceita worker, mas o worker não recebeu escrita direta nas tabelas de origem. Não confundir essas capacidades.

## Evidências e limpeza

Logs completos, incluindo as tentativas reprovadas, foram movidos para `/home/usuario-local/Backup/Projetos/agrelli/_local/verification/fingerprint-2026-10-01/`, com diretório 0700 e arquivos 0600. O `manifest.json` usa quatro espaços e registra resultados e SHA-256 dos logs. Eles são evidência local, não conteúdo de release.

O harness removeu seus containers e volumes descartáveis. Os scripts temporários de validação, tradução e mutação foram removidos. Payloads e mudanças anteriores do workspace foram preservados. Não houve commit, push, deploy ou backup de banco.

Referências: [modelo](modelo-entrada-e-consumo-v1.md), [arquitetura](../../architecture/agrelli-fingerprint-context.md), [contrato](../fingerprint-context-contract.md).
