# Referência normativa do CRM — channels

Parte de [AGENTS.md](../../AGENTS.md); ler antes de atuar no escopo indicado na raiz. Não concede novas permissões. Paths em crases e comandos continuam relativos à raiz do repositório. Remissões herdadas a outras seções de AGENTS seguem sua tabela de leitura obrigatória.

Em Agrelli, seguir o [SDD de infraestrutura](../agrelli/infraestrutura/SDD.md) e o [runbook do develop](../runbooks/agrelli-develop.md). Os detalhes operacionais herdados abaixo documentam a base: não ativam WAHA/WaCalls, não substituem DataCrazy ou Chatwoot e não comprovam transferência ou admissão no [Hermes](../agrelli/plataforma/HERMES.md).

### WhatsApp e mensageria

- Agrelli não usa WAHA nem WaCalls. Não instalar, exigir credenciais ou ativar seus watchdogs/profiles para corrigir o develop. O health herdado pode mostrar WAHA `degraded/nao_configurado` sem contrariar essa decisão. DataCrazy atual e Chatwoot destino exigem contratos e prova de integração, não substituição improvisada de provider.

- Preservar contratos de canal; detalhes WAHA ficam no adaptador. NOWEB é o padrão documentado, WEBJS é exceção por necessidade funcional. Não inferir pairing, envio ou duas contas WORKING a partir de criação de sessão/QR.
- WAHA: servidor recebe hash SHA512 da chave; cliente usa plaintext em `X-Api-Key`; webhook verifica HMAC com comparação constante. Nunca expor a chave.
- Anti-ban: a base documenta throttle de 1 mensagem/1,2s, jitter até 800ms, campanha 1/5s, warm-up de 7–14 dias e janela por canal; validar políticas atuais antes de mudar. Nenhuma dessas regras autoriza envio externo.
- STOP usa a regra compartilhada `lib/opt-out/deteccao.ts` na ingestão e no agente; não bloquear palavras soltas dentro de frases comuns. Preservar testes PT/ES e distinção inequívoco/ambíguo.
- Mídia passa por Storage privado e URL assinada, não base64 inline. Assinar `message.any`, tratar `fromMe` sem duplicar e não vincular grupos `@g.us` como contatos; autor de grupo vem de `p.author`.
- `recover-stuck-messages` trata `sending` há mais de 5 minutos como falha e avisa a Central (`message_send_stuck`). Não reenvia e não falha `queued`, cujo retry pertence ao agent-engine.

