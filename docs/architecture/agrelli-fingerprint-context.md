# Contexto Fingerprint: conexões implementadas

Estado registrado para o recorte v1: código local e nenhuma aplicação da 0244 ao banco ativo demonstrada por este registro. Evidências e limites em [modelo de entrada](../agrelli/fingerprint/modelo-entrada-e-consumo-v1.md). Aplicar a [fase operacional vigente](../agrelli/fase-1-escopo-recuperacao-e-sequencia.md); no FP360, o CP fornece evidência explícita de chegada e replay do evento não cria outra chegada.

```mermaid
flowchart TD
    Provider[Fingerprint Server API legado ou V4] --> Adapter[normalizeEvent e buildFingerprintContext]
    Adapter --> Import[Importador local: transação por lote]
    Import --> Existing[source_records + visitor_identities + fingerprint_observations + journey]
    Import --> Store[store_fingerprint_context_v1]
    Existing --> Store
    Store --> Event[fingerprint_events: uma identidade por evento]
    Store --> Snap[fingerprint_context_snapshots: contexto versionado]
    Event --> Query[agrelli_fingerprint_report_v1]
    Snap --> Query
    Query --> Validate[readFingerprintReport: contrato validado]
    Validate --> UI[Jornada: Contexto da aquisição]
    Validate --> API[GET /api/v1/acquisition/fingerprint]
    Validate --> MCP[crm_fingerprint_report]
    MCP --> Runtime[Catálogo e runtime de ferramentas IA]
```

## Papéis e ausência de duplicação semântica

`fingerprint_observations` admite múltiplas fontes/revisões e observações de cache. Sua unicidade inclui `source_record_id`. A tabela nova `fingerprint_events` fixa outro grão: organização + environment + request HMAC, independente de quantidade de fontes. Não representa outra visita. Os snapshots guardam sinais e contexto completos para cada revisão; não são somados como eventos. O código antigo de Jornada continua com a própria projeção por ocorrência. Não se somam métricas dessas duas leituras.

A identidade técnica continua em `visitor_identities`; os HMACs do evento são referências de correlação, não outro cadastro humano. O vínculo de origem exige organização, request e horário coincidentes. A transação local grava as projeções antiga e nova juntas. Não há sincronização por cron nem materialização duplicada de contadores.

## Checklist do sistema vivo

| Elemento | Artefato concreto |
| --- | --- |
| Entrada | `scripts/agrelli-import-fingerprint-local.mjs`: Server API; modo apply-local explícito |
| Validação/minimização | `normalizeEvent`, `lib/agrelli/fingerprint/event-model.mjs`; sem texto livre de tags/PII |
| Persistência/recibo | migration 0244; source_record_id, event_id, snapshot_id, duplicate; transação e rollback |
| Consumidor | RPC de relatório; limites de janela e linhas; tenant da sessão/contexto |
| Saída | `lib/agrelli/fingerprint/report.ts`, contrato fingerprint.report.v1 validado |
| Tela e porta | `/app/journey` → `/app/journey/fingerprint`; erro, vazio e lista |
| IA | `lib/mcp/tools/acquisition.ts`, catálogo e agregador de tools; habilitação do agente continua explícita |
| Diagnóstico | erro sanitizado na borda, recibo SQL e resumo do importador; profiler offline com estados dos campos |
| Anti-regressão | testes adaptadores/API/MCP, invariantes DB de replay/concorrência/isolamento/rollback |
| Retorno | atualizar leitura na tela; corrigir adaptador e reprocessar fonte autorizada; snapshot antigo reaparecendo gera conflito |

## Fronteiras restantes

Não há receiver webhook em produção, backfill retomável, inventário completo do corpus, armazenamento bruto autorizado, cadastro explícito de conexão por credencial, comparação de coortes nem persistência de insights. A consulta SQL é calculada no momento, sem materialized view; desempenho sobre o corpus real ainda precisa de medição. A migração depende de aplicação pelo fluxo operacional autorizado.


## Evolução 360 aditiva

A [primeira trilha 360](../agrelli/fingerprint/entrega-360-2026-10-02.md) implementa uma entrada local separada, corpo criptografado privado, extração versionada, dimensões e chegadas com evidência. O [mapa próprio](agrelli-fingerprint-360.architecture.json) registra as novas arestas. As fronteiras restantes descritas acima são o retrato do v1; a autorização de preservação privada está reconciliada no contrato atual. Os dois relatórios têm DTOs próprios. Isso não comprova ativação no banco em uso.
