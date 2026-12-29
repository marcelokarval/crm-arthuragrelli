---
impacto: exige_acao
secao: corrigido
titulo: Restauração do banco interrompida em caso de erro SQL
---

O kit preserva backups iniciados no mesmo segundo e só disponibiliza cada dump depois que a exportação e a compactação terminam com sucesso. A restauração verifica o arquivo e interrompe a operação no primeiro erro SQL. Se a atualização do banco falhar, o kit mantém as imagens em execução.

## Requer atenção

Em kits anteriores, inclusive Karval, suspenda o agente e siga a primeira migração em docs/runbooks/distribuicao-karval.md antes de executar o atualizador. O diretório de backups precisa aceitar links físicos. Em caso de erro de schema, suspenda o agente e verifique se parte do SQL já foi aplicada. A guarda .karval-schema-pendente bloqueia novas tentativas até a revisão descrita no guia. Para restaurar, use um banco vazio e isolado e reserve espaço temporário para o SQL descompactado. Confira dados, papéis e permissões antes de trocar a conexão da aplicação.
