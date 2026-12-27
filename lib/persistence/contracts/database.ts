// Contrato do serviço, sem dependência de driver nem de conexão no consumidor.
export type RequestContext = Readonly<{
  version: 1;
  requestId: string;
  actorId: string;
  organizationId: string;
  purpose: string;
  deadlineMs: number;
  idempotencyKey?: string;
  expectedRevision?: string;
}>;

export type DataResult =
  | { status: "ok"; requestId: string; data: unknown; revision: string; receipt?: string }
  | { status: "refused"; requestId: string; code: "denied" | "invalid" | "conflict" | "unavailable" }
  | { status: "uncertain"; requestId: string };

export type ReceiptResult = DataResult | { status: "pending"; requestId: string };

export interface DataPort {
  execute(operation: string, input: unknown, context: RequestContext): Promise<DataResult>;
  lookupReceipt(key: string, context: RequestContext): Promise<ReceiptResult>;
  close(): Promise<void>;
}

export type DatabaseIdentity = Readonly<{
  databaseId: string;
  schemaVersion: number;
  capabilities: readonly string[];
}>;

// A fábrica atesta uma base já preparada. Não inicializa armazenamento vazio.
export interface DatabaseSession extends DataPort {
  readonly identity: DatabaseIdentity;
}
