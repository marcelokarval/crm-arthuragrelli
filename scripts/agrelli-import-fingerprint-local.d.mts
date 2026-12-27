import type { PoolClient } from "pg";
/** Fronteira TypeScript do importador Node. O adaptador valida os campos em runtime. */
export interface NormalizedFingerprint {
    request: string;
    visitor: string;
    environment: string;
    occurred_at: string;
    [key: string]: unknown;
}
export function normalizeEvent(raw: unknown, hmac: (kind: string, value: unknown) => string, environment: string): NormalizedFingerprint | null;
export function persistEvent(client: PoolClient, event: NormalizedFingerprint, tenant: string, namespace: string, received: Date | string): Promise<"created" | "enriched" | "duplicate">;
export function persistFingerprintContext(client: PoolClient, raw: unknown, event: NormalizedFingerprint, tenant: string, namespace: string): Promise<{event_id: string; snapshot_id: string; duplicate: boolean}>;
