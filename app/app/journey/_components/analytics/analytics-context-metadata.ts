import { z } from "zod";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "@/lib/agrelli/journey/analytics/time";
import { analyticsPageKey, type AnalyticsResult } from "@/lib/agrelli/journey/analytics/contract";
import {
  validateAnalyticsContextMetadata,
  type AnalyticsContextMetadata,
} from "@/lib/agent-engine/agent/analytics-contract";
import type { AnalyticsAnswerLabelsByRun } from "./analytics-answer-presentation";

/** Rótulos são dados do catálogo autorizado; não emprestar nomes do contexto A a B. */
export function conversationLabels(
  metadata: AnalyticsContextMetadata,
  results: readonly AnalyticsResult[],
): AnalyticsAnswerLabelsByRun {
  const unique = new Map<string, AnalyticsResult>();
  for (const result of results) {
    const previous = unique.get(result.run.run_id);
    if (previous && analyticsSnapshotIdentity(previous) !== analyticsSnapshotIdentity(result))
      throw new Error("unavailable");
    unique.set(result.run.run_id, result);
  }
  const parsed = validateAnalyticsContextMetadata(metadata, [...unique.values()]);
  return Object.fromEntries(
    parsed.runs.map((run) => [
      run.run_id,
      Object.fromEntries(run.pages.map(({ page, label }) => [analyticsPageKey(page), label])),
    ]),
  );
}
/** Uma referência não transforma um snapshot antigo em leitura autorizada. */
export function sameReferencedRun(expected: AnalyticsResult, actual: AnalyticsResult): boolean {
  return analyticsSnapshotIdentity(expected) === analyticsSnapshotIdentity(actual);
}
/** Ordem de arrays é semântica. Só normaliza representação temporal, UUIDs e chaves. */
export function analyticsSnapshotIdentity(value: unknown): string {
  return JSON.stringify(value, (key, item) => {
    if (typeof item === "string" && /^\d{4}-\d{2}-\d{2}T.*Z$/.test(item))
      return formatUtcMicroseconds(parseUtcMicroseconds(item));
    if (typeof item === "string" && /(^id$|_id$)/.test(key) && z.uuid().safeParse(item).success)
      return item.toLowerCase();
    return item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item;
  });
}
