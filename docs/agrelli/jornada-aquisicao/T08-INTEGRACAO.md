# T08-I — preparação da integração frontend

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Configuração, execução, evidências, filtros e reset precisam de provas delimitadas. Contratos delimitados: [J026](tasks/TASK-J026.md), [J027](tasks/TASK-J027.md), [J028](tasks/TASK-J028.md), [J032](tasks/TASK-J032.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: implementação candidata limitada aos sete arquivos desta fatia. A rota ainda não foi conectada a `AnalyticsWorkspace`; root é dono do wiring. Não constitui aceite de tela funcional, banco ativo, API em execução ou navegador.

## Fluxo e fronteiras

`AnalyticsWorkspace` recebe organização da página autenticada, tradutor, locale e opções confiáveis/minimizadas de campanhas quando disponíveis. Descobre configurações pelo catálogo tenant, exige seleção explícita e mostra labels de entradas/alvo e versão. Labels idênticos recebem referências de conexão/configuração com prefixo mínimo distintivo entre opções visíveis; nenhum nome comercial é inventado nem UUID solicitado para digitação. Uma única configuração também exige escolha.

Campos de período, data de conhecimento, fuso e modo começam vazios. As datas/horas são explicitamente UTC; o fuso da coorte é selecionado separadamente. Origem e janela/política são lidas da configuração, nunca presumidas. O AST existente mantém filtros após alteração de período e executa nova consulta através do callback real; limpeza também executa nova consulta.

O cliente faz POST em `/api/v1/acquisition/journey/analytics` para `list_configurations`, `read_configuration`, `execute`, `evidence` e `episode_facts`. Bodies não contêm organização, papel ou credenciais de autoridade. A organização da prop serve apenas para invalidação/verificação do envelope; autorização permanece no servidor por operação. Respostas usam wrapper HTTP canônico e schemas estritos browser-safe. Mensagens/detalhes arbitrários do backend não são apresentados.

Catálogo usa páginas de 25 itens e cursor UUID validado; não recalcula métricas. Configuração é relida antes de cada execução/refresh/aplicação de filtros. Evidências e fatos têm paginações independentes do contrato existente. Responses devem corresponder ao run, seleção, episódio e digests esperados; campanhas disponíveis devem corresponder ao namespace de organização/conexão. Comparação de timestamps preserva microssegundos e aceita representações equivalentes com três/seis casas.

AbortController e geração invalidam respostas atrasadas inclusive falhas. O catálogo possui cancelamento e geração independentes das consultas; iniciar uma análise não interrompe sua paginação. Leitura de configuração indisponível oferece retry explícito, inclusive para configuração única, sempre fazendo nova leitura autorizada e mantendo resultado anterior oculto. Troca de configuração/organização e nova execução ocultam dados anteriores. Revogação/expiração remove o envelope visível; recuperação exige nova leitura autorizada e nova execução. Mera mudança de campos não troca capability e não remonta o gate congelado. IA e histórico não recebem callbacks nesta fatia; o estado indisponível existente é honesto.

## Contratos consumidos

- `configuration-contract.ts`: SHA-256 `30132d947043f4c61dd65fdec0cad51197b176eb61709774a0ecf4c3fd3ddfc2`.
- `configuration-catalog-contract.ts`: SHA-256 `6370728a14c4953d4c4106a40b315e185c9e33bb4e955c49d108ab99e74d59b3`.
- `contract.ts`, `investigator-contract.ts` e `time.ts` existentes; nenhuma fonte server/SQL importada pelo cliente.
- Root confirmou T06-C + dispatcher `list_configurations` aceitos em revisão independente, com shape acordado. Isso não afirma aplicação no banco ativo.

## Prova local

Teste unitário/componente com `TEST_LOAD_LOCAL_ENV=false`, schemas reais e respostas HTTP sintéticas locais; CanvasLoader mockado apenas no teste. Casos: escolha sem default, período/fuso/modo, filtros/limpeza, catálogo paginado/sem configurações/sem permissão/indisponível, colisão de labels, namespaces, respostas inválidas, precisão temporal, aborts, troca de organização/configuração, atraso de evidência após novo run, revogação e refresh de expirado sem restaurar dados ocultos. Resultados e hashes finais são apresentados no freeze ao coordenador.

Não houve banco, browser, serviço, provedor, instalação, credenciais, dados reais ou mutação Git. P3, types, dicionário, page, shell, CSS, tokens e primitives preservados.

## Pendências de integração

1. Root conectar a página ao workspace e fornecer organização/locale/tradutor pelo fluxo autenticado existente.
2. Luna reconciliar os textos PT abaixo no dicionário ES após freeze desta fatia. Valores/dados de páginas, campanhas, versões e referências não são traduzidos.
3. T09-A: resposta futura terá blocks tipados de métricas por run e por entry_segment/page, mais cited_results. `answer.text` é fallback técnico e não deve ser exposto diretamente no produto. Renderer humano precisará label, unidade, numerador/denominador e separação entre context_run e proveniência, sem paths internos. Aguardar contrato T09 congelado; ContextPanel/P3 não alterados agora.
4. T07/T12: prova de navegador em ambiente explicitamente permitido. Não executar por reflexo `tests/e2e/agrelli-local-proof.mjs` legado (tenant antigo/provisionamento/pnpm dlx supabase), nem `playwright.config.ts` que inicia servidor e env.e2e. Root autorizará harness pertinente sem runtime paralelo, instalação/reset ou acesso a dados reais. Capturas devem usar dados sintéticos e destino documental UX aprovado.

## Textos PT da fatia para reconciliação de traduções

- "Carregando configurações analíticas"
- "Conexão"
- "Configuração"
- "Data de conhecimento em UTC"
- "Escolha uma configuração autorizada pelas páginas de entrada e pelo alvo. A escolha será validada novamente no servidor."
- "Escolher funil analítico"
- "Executar análise"
- "Fim exclusivo da coorte em UTC"
- "Funil analítico"
- "Fuso da coorte"
- "Informe datas e horas em UTC. O fuso da coorte é escolhido separadamente; os horários não usam o fuso do dispositivo."
- "Início da coorte em UTC"
- "Janela de alcance (ms)"
- "Modo de conhecimento"
- "Nenhuma configuração analítica disponível nesta página do catálogo."
- "Origem analítica"
- "Período da consulta analítica"
- "Política"
- "Preencha um período válido, posterior à origem analítica, e escolha fuso e modo de conhecimento."
- "Primeira página de configurações"
- "Próxima página de configurações"
- "Recarregar configurações"
- "Selecione um fuso"
- "Selecione um modo de conhecimento"
- "Selecione uma configuração"
- "Validando configuração selecionada"
- "Verificar acesso às configurações"

- "Validar configuração novamente"
