---
impacto: exige_acao
secao: alterado
titulo: Imagens privadas Karval e publicação manual
---

O CRM, o worker e o agendador usam o registro privado da Karval. O kit confere a publicação do conjunto, baixa as imagens por digest e verifica as três no host antes de aplicar o schema.

## Requer atenção

Confirme a origem do código e autentique o Docker no registry.arthuragrelli.com com permissão de leitura. O Compose de produção exige os três digests gravados pelo kit. Para instalações antigas, inclusive no GHCR, siga a primeira migração em docs/runbooks/distribuicao-karval.md antes de executar o atualizador. Preserve o nome do projeto Compose e os volumes da instalação existente.
