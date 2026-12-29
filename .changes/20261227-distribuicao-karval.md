---
impacto: exige_acao
secao: alterado
titulo: Imagens privadas Karval e publicação manual
---

O CRM, o worker e o agendador usam o registro privado da Karval. O kit confere a publicação do conjunto, baixa as imagens por digest e verifica as três no host antes de aplicar o schema.

Se houver .env e .env.partial, confira a configuração e guarde o rascunho em local privado antes de retomar. Se a subida falhar após mudança do baseline, o agente bloqueia a reversão automática até a revisão do banco.

O kit confere a conexão do backup, os três serviços e o Caddy quando ativo. Se a guarda persistir, suspenda o agente e siga a retomada do kit. Se apenas o cron falhar após a liberação da guarda, repita a atualização na mesma tag sem --force.

## Requer atenção

Confirme a origem do código e autentique o Docker no registry.arthuragrelli.com com permissão de leitura. O Compose de produção exige os três digests gravados pelo kit. Para instalações antigas, inclusive no GHCR, siga a primeira migração em docs/runbooks/distribuicao-karval.md antes de executar o atualizador. Preserve o nome do projeto Compose e os volumes da instalação existente.
