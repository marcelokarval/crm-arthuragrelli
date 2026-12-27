# Delta de schema local — J002/J003

2026-10-03. Destino configurado em SUPABASE_DB_URL: 127.0.0.1:54322/postgres. Conexão direta autorizada retornou database=postgres, current_user=postgres e PostgreSQL15.8 (porta interna5432). Não houve escrita; consultas em BEGIN READ ONLY, com ROLLBACK e encerramento da conexão. A consulta usa a configuração do app, não comprova execução autenticada da API ou o pool já residente do Next. Nenhum segredo registrado.

## Permissões medidas

Login postgres: LOGIN, CREATEROLE, CREATEDB e BYPASSRLS; não SUPERUSER. agrelli_worker e agrelli_fingerprint_owner: NOLOGIN, sem superuser/bypassrls. postgres não é membro de nenhum dos dois. SET LOCAL ROLE agrelli_worker foi tentado dentro da transação de leitura e falhou com42501; SAVEPOINT/ROLLBACK preservaram a conexão. A aplicação usa justamente esse SET LOCAL ROLE antes das queries analíticas. BYPASSRLS do login não concede o direito de assumir esse papel.

## Objetos ausentes

Os objetos abaixo foram extraídos nominalmente dos CREATE TABLE/VIEW/FUNCTION das migrations e confrontados com pg_class/pg_proc no destino confirmado. Nenhum está presente. A comparação é nominal: não enumera todos os índices, constraints, triggers ou efeitos de GRANT; eles acompanham os arquivos completos num packet de ativação. Não usar este relatório como script de migration.

## 20261002200000_0246_agrelli_journey_source_facts.sql

SHA256: `e35ff79c9fa61a2b7b8ce15ff89473e7cb331c863037d87c5eace6653317d6f8`. 10 declarações nominais distintas, todas ausentes.

- `agrelli_journey.sites`
- `agrelli_journey.site_connection_bindings`
- `agrelli_journey.page_definitions`
- `agrelli_journey.page_versions`
- `agrelli_journey.record_page_version_v1`
- `agrelli_journey.arrival_page_sources`
- `agrelli_journey.reject_source_rewrite_v1`
- `agrelli_journey.publish_source_v1`
- `agrelli_analytics.journey_event_revisions_v1`
- `agrelli_journey.source_facts_v1`

## 20261002210000_0247_agrelli_journey_retained_runs.sql

SHA256: `ddc4c61a29ca08966f8693028dfdd10f87bbbfd9d3bb6cdacdd01c8388b968bb`. 14 declarações nominais distintas, todas ausentes.

- `agrelli_journey.analytics_configurations`
- `agrelli_journey.analytics_fact_sets`
- `agrelli_journey.analytics_runs`
- `agrelli_journey.analytics_cursors`
- `agrelli_journey.retained_time_v1`
- `agrelli_journey.read_configuration_v1`
- `agrelli_journey.capture_inputs_v1`
- `agrelli_journey.read_retained_inputs_v1`
- `agrelli_journey.finalize_run_v1`
- `agrelli_journey.read_run_v1`
- `agrelli_journey.read_run_context_v1`
- `agrelli_journey.create_cursor_v1`
- `agrelli_journey.read_cursor_v1`
- `agrelli_journey.purge_retained_v1`

## 20261002220000_0248_agrelli_journey_configuration_catalog.sql

SHA256: `de25e700cf502a8435627f3735f43821dad0fffd17d1d0eef54aa4ef66b04e8e`. 1 declarações nominais distintas, todas ausentes.

- `agrelli_journey.list_configurations_v1`

## 20261002230000_0249_agrelli_analytics_conversations.sql

SHA256: `d8610d4b3e011cf197b1e23de483a353387b1951d5eb2c521d5a30befbd2cbf0`. 10 declarações nominais distintas, todas ausentes.

- `agrelli_journey.analytics_conversations`
- `agrelli_journey.analytics_conversation_turns`
- `agrelli_journey.analytics_conversation_run_refs`
- `agrelli_journey.lock_conversation_runs_v1`
- `agrelli_journey.check_conversation_live_v1`
- `agrelli_journey.load_conversation_v1`
- `agrelli_journey.issue_conversation_turn_v1`
- `agrelli_journey.read_conversation_issuance_v1`
- `agrelli_journey.append_conversation_turn_v1`
- `agrelli_journey.purge_retained_v1`

## 20261003000000_0250_agrelli_saved_views.sql

SHA256: `f48e45f0cb3676f455a79d7d01dcbfc2a89a878a07dd35971124ae7a694c6c4e`. 12 declarações nominais distintas, todas ausentes.

- `agrelli_journey.saved_view_limits`
- `agrelli_journey.saved_views`
- `agrelli_journey.saved_view_versions`
- `agrelli_journey.saved_view_grants`
- `agrelli_journey.saved_view_operations`
- `agrelli_journey.saved_view_lock_v1`
- `agrelli_journey.saved_view_validate_v1`
- `agrelli_journey.saved_view_read_v1`
- `agrelli_journey.saved_view_issue_v1`
- `agrelli_journey.saved_view_commit_v1`
- `agrelli_journey.saved_view_discard_v1`
- `agrelli_journey.saved_view_final_v1`

## 20261003010000_0251_agrelli_journey_capture_observations.sql

SHA256: `44b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9`. 1 declarações nominais distintas, todas ausentes.

- `agrelli_journey.capture_inputs_v1`

## 20261003020000_0252_agrelli_journey_validation_gates.sql

SHA256: `f159e18d29ddd9727ad740efde3632dd04cda29ed91bd4708f93a1f1b7353dcc`. 6 declarações nominais distintas, todas ausentes.

- `agrelli_journey.validate_run_record_v1`
- `agrelli_journey.read_run_context_v1`
- `agrelli_journey.read_run_v1`
- `agrelli_journey.create_cursor_v1`
- `agrelli_journey.check_run_live_v1`
- `agrelli_journey.check_cursor_live_v1`

## 20261003030000_0253_agrelli_saved_view_call_history.sql

SHA256: `82016201c59a68cf0a96571db3ed2686d373e0ecec749847af492bc6dac3c9a8`. 16 declarações nominais distintas, todas ausentes.

- `agrelli_journey.analytics_turn_attempts`
- `agrelli_journey.analytics_tool_calls`
- `agrelli_journey.saved_view_ai_operations`
- `agrelli_journey.validate_tool_call_input_v1`
- `agrelli_journey.analytics_claim_turn_attempt_v1`
- `agrelli_journey.analytics_recover_turn_attempt_v1`
- `agrelli_journey.analytics_recover_turn_attempt_final_v1`
- `agrelli_journey.analytics_issue_tool_call_v1`
- `agrelli_journey.saved_view_version_read_v1`
- `agrelli_journey.saved_view_version_final_v1`
- `agrelli_journey.saved_view_ai_lookup_by_call_v1`
- `agrelli_journey.saved_view_ai_lookup_final_v1`
- `agrelli_journey.saved_view_ai_receipt_read_v1`
- `agrelli_journey.check_turn_attempt_live_v1`
- `agrelli_journey.check_tool_call_live_v1`
- `agrelli_journey.purge_tool_calls_on_expiry_v1`

## 20261003040000_0254_agrelli_saved_view_changes.sql

SHA256: `817b4f4eb3fb71a3761fcec12934e9e4ff054fa0602ebdd503872b7696717a29`. 21 declarações nominais distintas, todas ausentes.

- `agrelli_journey.m3_json_string_v1`
- `agrelli_journey.m3_claim_binding_v1`
- `agrelli_journey.analytics_claim_turn_attempt_v1`
- `agrelli_journey.analytics_claim_turn_attempt_v2`
- `agrelli_journey.analytics_recover_turn_attempt_v1`
- `agrelli_journey.analytics_recover_turn_attempt_v2`
- `agrelli_journey.analytics_recover_turn_attempt_final_v2`
- `agrelli_journey.validate_tool_call_input_v2`
- `agrelli_journey.analytics_issue_tool_call_v1`
- `agrelli_journey.analytics_issue_tool_call_v2`
- `agrelli_journey.saved_view_effective_manifests`
- `agrelli_journey.saved_view_manifest_put_v1`
- `agrelli_journey.saved_view_manifest_remove_v1`
- `agrelli_journey.m3_stable_json_v1`
- `agrelli_journey.m3_query_digest_v1`
- `agrelli_journey.saved_view_changed_artifact_v2`
- `agrelli_journey.saved_view_change_context_v2`
- `agrelli_journey.saved_view_change_v2`
- `agrelli_journey.saved_view_change_final_v2`
- `agrelli_journey.saved_view_committed_history_v2`
- `agrelli_journey.saved_view_committed_history_final_v2`

## Disposição

J002 encerra o inventário. J003 encerra o diagnóstico de permissão com resultado negativo; não concede grants. A configuração analisada não tem o motor de Jornada instalado e não permite que o login use seu papel contratado. Aplicar schema, conceder papéis, cadastrar páginas e inserir dados continuam operações separadas. Migrations0244/0245 previamente autorizadas não autorizam0246+.
