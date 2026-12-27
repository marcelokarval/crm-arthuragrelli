# Diagnóstico e correções delimitadas do boot — 2026-10-03

Owner: CRM Agrelli. Fonte: logs apresentados pelo proprietário e inspeção do
checkout/SDK instalado. Escopo autorizado: somente correções desses avisos.

## Causas e correções

- `withSentryConfig` importado da raiz estava depreciado. `next.config.ts` passa
  a importar de `@sentry/nextjs/config`, conforme o aviso do SDK instalado.
- O HMR de `127.0.0.1` era bloqueado porque `allowedDevOrigins` continha somente
  `10.0.0.10`. A lista agora permite LAN, `127.0.0.1` e `localhost` explicitamente.
  Escutar em `0.0.0.0` define a interface de rede, não a permissão de origem HMR.
- `SENTRY_DSN=off` era resolvido para `undefined`. O SDK Node instalado usa
  `options.dsn ?? process.env.SENTRY_DSN`, portanto recuperava `off` e emitia
  `Invalid Sentry Dsn`. O resolvedor mantém sua semântica; a fronteira de init
  agora fornece `dsn: ""` e `enabled: false` no opt-out, via helper comum no
  servidor, Edge e navegador. Não usar `undefined` para bloquear fallback de SDK.
- O aviso de ausência de chave de IA concluía que toda resposta seria ignorada
  a partir de variáveis da plataforma. O motor também resolve credenciais por
  organização. O aviso agora descreve somente a ausência de chave de plataforma,
  inclui OpenAI e deixa a decisão por capacidade para runtime. Roteamento de
  modelos e lookup de credenciais não foram modificados.

## Logs que não indicam falha do boot

Ausência de `OPENAI_API_KEY` ou do segredo de impersonação é aviso de capacidade
opcional, não falha do login ou da leitura analítica. Avisos de `lib/env.ts`
executam durante a importação; avaliação em contextos/bundles distintos pode
repeti-los. Duplicação não prova dois servidores e não deve ser atribuída
automaticamente ao React Strict Mode. Não foi introduzido cache global de avisos
que pudesse ocultar uma mudança válida de configuração durante HMR.

O GET de conversas comprova requisição recebida. Inbox consulta automaticamente
ao montar, recuperar foco, receber Realtime e pelo refetch de segurança de 45 s.
Uma aba já aberta pode reconectar após restart. O log apresentado não identifica
qual cliente disparou a consulta. Não foi alterado polling/Realtime nem adicionado
rastreio de IP, cookies ou identidade de usuário.

Uma primeira consulta de 1.880 ms (Next 560 ms, proxy 797 ms e aplicação 523 ms)
não estabelece desempenho estável de produção nem justifica refatorar a API.

## Verificação

Teste de regressão: [sentry-opt-out-runtime.test.ts](../../../tests/unit/sentry-opt-out-runtime.test.ts)
exercita o SDK instalado em processo isolado com ambiente sintético: opt-outs
`off`, `false`, `0`, sem DSN e sem envio habilitado; controle positivo preserva
DSN explícito. A suíte existente de política de comunidade continua aplicável.

Resultados da execução:

- Guard de isolamento Vitest: zero tentativas de leitura de arquivos protegidos.
- Suíte focada de opt-out e política de comunidade: 13 testes aprovados.
- `pnpm typecheck`: aprovado.
- ESLint nos sete arquivos TypeScript alterados/teste: aprovado.
- Handshake WebSocket no dev server existente em :3020: HTTP 101 para origens
  `127.0.0.1` e `localhost`; origem sintética não permitida rejeitada. A prova
  negativa gera um aviso esperado do Next para `unapproved.example`.
- Links locais e whitespace dos artefatos novos: verificados.

Não foi iniciado servidor adicional ou executado restart manual. O servidor
existente já incorporou a configuração de origens na prova. O teste Sentry
valida a configuração efetiva no SDK instalado em processo isolado; não é uma
captura de tráfego de todos os runtimes do navegador ou um novo boot completo.
