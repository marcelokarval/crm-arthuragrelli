---
impacto: exige_acao
secao: alterado
titulo: Imagens privadas Karval e publicação manual
---

O CRM, o worker e o agendador usam o registro privado da Karval. A instalação e a atualização conferem a disponibilidade das três imagens antes de aplicar o schema.

## Requer atenção

Confirme a origem do código e autentique o Docker no registry.arthuragrelli.com com permissão de leitura das imagens privadas. Revise as três referências de imagem e fixe a mesma versão publicada antes de atualizar. Preserve o nome do projeto Compose e os volumes da instalação existente. Consulte docs/runbooks/distribuicao-karval.md para a migração e o retorno à versão anterior.
