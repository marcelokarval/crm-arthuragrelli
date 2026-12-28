---
impacto: exige_acao
secao: corrigido
titulo: Restauração do banco interrompida em caso de erro SQL
---

O kit só disponibiliza o arquivo de backup depois que a exportação e a compactação terminam com sucesso. A restauração verifica o arquivo antes de aplicar o SQL e interrompe a operação no primeiro erro.

## Requer atenção

Use um banco vazio e isolado e reserve espaço temporário para o SQL descompactado. Confira dados, papéis e permissões antes de trocar a conexão da aplicação. O procedimento está em docs/runbooks/distribuicao-karval.md.
