# Packet de ativação do motor local — J020

> **Packet histórico do alvo Supabase local.** Os comandos e autorizações datados não se transferem ao DEV em PGlite. O recibo J021 citado no [guia da Jornada](README.md) cobre somente 0246/0247/0248/0251/0252 no alvo original; não prova catálogo configurado, execução, conversa, visões ou M3. Para o destino, seguir [paridade por capacidade](README.md#paridade-por-capacidade).

2026-10-03 · Preparado, não aplicado. Fecha somente preparação de schema/permissão para leitura analítica da primeira camada. Não fecha os marcos M1/M2/M3 do produto.

## Problema e destino

O CRM usa SUPABASE_DB_URL para seu pool; a configuração autorizada aponta para127.0.0.1:54322/postgres, PG15.8, login postgres. J002 não encontrou os objetos analíticos; J003 reproduziu42501 no SET LOCAL ROLE agrelli_worker. O pool residente e a API autenticada ainda precisam de prova J026/J027, depois da ativação autorizada. Não reiniciar app por inferência.

## Delta mínimo para o código atual do motor

Executar os arquivos completos abaixo, nessa ordem, somente após autorização específica e novo readback imediato de ausência/definições/permissões. Não aplicar baseline completo, reset ou o conjunto inteiro de migrations pendentes. A aplicação deve ser transacional e interromper ao primeiro erro; não usar install/update do harness no banco ativo.

| Arquivo proprietário | Por que é necessário | SHA256 |
| --- | --- | --- |
| `supabase/migrations/20261002200000_0246_agrelli_journey_source_facts.sql` | Catálogo e resolução de páginas/fontes privadas | `e35ff79c9fa61a2b7b8ce15ff89473e7cb331c863037d87c5eace6653317d6f8` |
| `supabase/migrations/20261002210000_0247_agrelli_journey_retained_runs.sql` | Configuração, factsets, runs e cursores retidos | `ddc4c61a29ca08966f8693028dfdd10f87bbbfd9d3bb6cdacdd01c8388b968bb` |
| `supabase/migrations/20261002220000_0248_agrelli_journey_configuration_catalog.sql` | Catálogo consumido pelo seletor da Jornada | `de25e700cf502a8435627f3735f43821dad0fffd17d1d0eef54aa4ef66b04e8e` |
| `supabase/migrations/20261003010000_0251_agrelli_journey_capture_observations.sql` | Versão aceita da captura de observações por evento | `44b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9` |
| `supabase/migrations/20261003020000_0252_agrelli_journey_validation_gates.sql` | Gates check_run_live/check_cursor_live exigidos pelo helper atual | `f159e18d29ddd9727ad740efde3632dd04cda29ed91bd4708f93a1f1b7353dcc` |

0252 é dependência funcional do helper atual, não benchmark; sem ela a retenção transacional chama funções inexistentes. 0251 preserva a correção aceita de captura e não ativa os experimentos D8/D9/C2. A inspeção de referências desses arquivos não encontrou dependência nas famílias de conversas ou visões salvas; leitura/publicação FP3600244/0245 já existente é pré-requisito.

## Papéis e método proposto

A conexão aprovada postgres possui CREATEROLE mas não membership owner/worker. Preparar um único apply controlado usando essa conexão e os arquivos oficiais existentes, sem outra instalação ou URL administrativa:

1. BEGIN e preflight saneado: banco/versão/objetos/roles iguais ao inventário, hashes dos cinco arquivos inalterados, nenhuma tabela de catálogo parcialmente criada por outra execução.
2. Conceder membership temporária de agrelli_fingerprint_owner ao executor postgres, estritamente dentro dessa transação, para criação/ownership dos objetos privados. Não habilitar LOGIN/SUPERUSER/BYPASSRLS no owner nem criar papel novo. Se a capacidade medida não for suficiente, ROLLBACK e informar; não buscar outra credencial.
3. Aplicar os cinco arquivos na ordem congelada. Registrar os efeitos reais, hashes, ordem e readbacks no receipt operacional local. Preservar o histórico existente de supabase_migrations: não reparar retroativamente0244/0245 nem marcar deltas não executados como aplicados. O histórico anterior não é prova exclusiva do schema; sua reconciliação com futuros usos de CLI permanece lacuna explícita, fora desta ativação manual limitada.
4. Retirar a membership temporária de agrelli_fingerprint_owner, que era ausente antes. Conceder somente agrelli_worker ao login postgres para o SET LOCAL ROLE usado pelo app. Efeito persistente proposto: `GRANT agrelli_worker TO postgres`. A membership owner não pode permanecer após commit.
5. Readback transacional de funções/tabelas/ACL e de ausência de membership owner; COMMIT somente se consistente. Depois conferir SET LOCAL ROLE worker numa conexão separada e funções privadas, sem invocar publicação/expurgo/configuração/escrita de dados.

Método local disponível conferido: /usr/bin/psql16.15, sem instalação, usando ON_ERROR_STOP=1 e uma transação sobre os arquivos proprietários, como a disciplina psql dos runners existentes (scripts/test-db.sh e scripts/test-update-com-dados.sh). Não rodar esses harnesses no banco ativo: apenas seguir seu mecanismo SQL com o destino aprovado. Credencial exclusivamente em memória/ambiente do processo filho; não colocar URL com senha em argv ou receipt. Esse packet não é execução comprovada. Não executar supabase db push cego, que incluiria os deltas excluídos. Membership temporária e permanente são parte explícita da futura autorização. Não retirar grants preexistentes ou corrigir outros papéis por conveniência.

## Efeitos que NÃO estão neste packet

Sem seeds, fixtures, contas, organizações, catálogos de páginas ou configurações de funil; sem importação histórica; sem Typeform/Contacts/Applications/leads/conversas comerciais; sem chamadas de IA, mensagens ou acesso a outros segredos. Conversa0249, visões0250, histórico0253 e alteraçõesM30254 continuam fora desse recorte e exigem preparação própria. Depois desse apply, o catálogo continuará vazio até J022/J023 e os dados até J024/J025. Isso deve ser informado antes da autorização.

Sem pull/install/novo runtime, reset, backup automático, restart, commit ou push. A operação não executa o importer ou refresh global. Capturas/provas frontend e dados reais possuem suas autorizações e destinos próprios.

## Gate restante

J020 prepara o delta, o método psql disponível e os efeitos exatos. J021 aguarda autorização específica para os cinco arquivos e as memberships temporária/permanente descritas. A autorização vigente cobriu leitura exclusiva de SUPABASE_DB_URL e consultas; não cobre este packet. O receipt de ativação manual não deve ser descrito como reparo do histórico SupabaseCLI; essa limitação permanece documentada.
