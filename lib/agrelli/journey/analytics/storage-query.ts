import {
  JOURNEY_FILTERED_AGGREGATION_CTES,
  JOURNEY_ANALYTICS_AGGREGATE_PROJECTION,
} from "./aggregation-query";
/** Fixed server SQL only. Parameters 1..12 preserve T03/T04, 13 filters,
 * 14 factset, 15 digest, 16 finalization {run_id,query}. No SQL from callers. */
export const JOURNEY_RETAINED_SOURCE_CTES = `with recursive retained_inputs as materialized (
 select agrelli_journey.read_retained_inputs_v1($1::uuid,$14::uuid,$15::text) envelope
), source as materialized (select envelope->'source_document' doc from retained_inputs),
retained_observations as materialized (
 select o.* from retained_inputs,jsonb_to_recordset(envelope->'observations') as o(
 organization_id uuid,snapshot_id uuid,catalog_version text,dimension text,field text,availability text,
 value jsonb,reference text,ordinal integer,schema_path text,unit text,scope text,window_seconds integer,
 trust text,applicability text,reference_namespace text,identifier_key_version text,
 source_format text,projection text,projection_reason text,coverage jsonb)
), retained_attributions as materialized (
 select a.* from retained_inputs,jsonb_to_recordset(envelope->'attributions') as a(
 organization_id uuid,context_revision_id uuid,availability text,campaign_reference text,
 reference_namespace text,identifier_key_version text,trust text,projection text,projection_reason text)
), retained_lineage as materialized (
 select l.* from retained_inputs,jsonb_to_recordset(envelope->'lineage') as l(
 organization_id uuid,arrival_id uuid,event_id uuid,snapshot_id uuid,context_revision_id uuid,
 context_digest text,source_record_id uuid,extraction_run_id uuid,page_source_id uuid)
), retained_configuration as materialized (select envelope->'configuration' config from retained_inputs)`;
export const JOURNEY_FINALIZE_SQL =
  JOURNEY_RETAINED_SOURCE_CTES +
  JOURNEY_FILTERED_AGGREGATION_CTES +
  `
select agrelli_journey.finalize_run_v1($1::uuid,$14::uuid,$15::text,$16::jsonb,
 (${JOURNEY_ANALYTICS_AGGREGATE_PROJECTION}) || jsonb_build_object('integrity_ok',(select ok from integrity))) result`;
