import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

export type FingerprintArtifactFidelity = "wire_bytes" | "semantic_json";
export type FingerprintArtifactApiFormat = "v3" | "v4";

export interface FingerprintArtifactMetadata {
  organizationId: string;
  connectionId: string;
}

export interface EncryptedFingerprintArtifact {
  ciphertextBase64: string;
  ivBase64: string;
  authTagBase64: string;
  keyVersion: string;
  wireSha256?: string;
  bodySha256: string;
  byteLength: number;
  fidelity: FingerprintArtifactFidelity;
  apiFormat: FingerprintArtifactApiFormat;
  metadata: FingerprintArtifactMetadata;
}

export interface EncryptFingerprintArtifactInput {
  body: Uint8Array;
  key: Uint8Array;
  keyVersion: string;
  organizationId: string;
  connectionId: string;
  fidelity: FingerprintArtifactFidelity;
  apiFormat: FingerprintArtifactApiFormat;
}

export interface DecryptFingerprintArtifactInput {
  envelope: EncryptedFingerprintArtifact;
  key: Uint8Array;
  organizationId: string;
  connectionId: string;
}

const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;
/** Limite por corpo de artefato: 10 MiB. Corpos maiores devem ser recusados pelo chamador. */
export const MAX_FINGERPRINT_ARTIFACT_BYTES = 10 * 1024 * 1024;

const FIDELITIES = new Set<FingerprintArtifactFidelity>([
  "wire_bytes",
  "semantic_json",
]);
const API_FORMATS = new Set<FingerprintArtifactApiFormat>(["v3", "v4"]);

function hasExactKeys(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => actual.includes(key));
}

function validIdentifier(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

function validateKey(key: unknown): Buffer {
  if (!(key instanceof Uint8Array) || key.byteLength !== KEY_BYTES) {
    throw new Error("fingerprint_artifact_invalid_input");
  }
  return Buffer.from(key);
}

function validateEncryptInput(input: unknown): asserts input is EncryptFingerprintArtifactInput {
  if (
    !hasExactKeys(input, [
      "body",
      "key",
      "keyVersion",
      "organizationId",
      "connectionId",
      "fidelity",
      "apiFormat",
    ]) ||
    !(input.body instanceof Uint8Array) ||
    input.body.byteLength > MAX_FINGERPRINT_ARTIFACT_BYTES ||
    !validIdentifier(input.keyVersion, 128) ||
    !validIdentifier(input.organizationId, 256) ||
    !validIdentifier(input.connectionId, 256) ||
    !FIDELITIES.has(input.fidelity as FingerprintArtifactFidelity) ||
    !API_FORMATS.has(input.apiFormat as FingerprintArtifactApiFormat)
  ) {
    throw new Error("fingerprint_artifact_invalid_input");
  }
  validateKey(input.key);
}

function sha256(body: Uint8Array): string {
  return createHash("sha256").update(body).digest("hex");
}

function additionalData(
  metadata: FingerprintArtifactMetadata,
  fidelity: FingerprintArtifactFidelity,
  apiFormat: FingerprintArtifactApiFormat,
  keyVersion: string,
): Buffer {
  // Array posicional e versão de domínio evitam ambiguidade e colisão de formato.
  return Buffer.from(
    JSON.stringify([
      "agrelli.fingerprint.payload_artifact.v1",
      metadata.organizationId,
      metadata.connectionId,
      fidelity,
      apiFormat,
      keyVersion,
    ]),
    "utf8",
  );
}

/**
 * Criptografa os bytes recebidos sem alterá-los. Não lê configuração nem persiste a chave.
 * O limite atual é 10 MiB por corpo; o chamador deve recusar corpos maiores antes de alocá-los.
 */
export function encryptFingerprintArtifact(
  input: EncryptFingerprintArtifactInput,
): EncryptedFingerprintArtifact {
  validateEncryptInput(input);

  const body = Buffer.from(input.body);
  const key = validateKey(input.key);
  const metadata = {
    organizationId: input.organizationId,
    connectionId: input.connectionId,
  };
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(
    additionalData(metadata, input.fidelity, input.apiFormat, input.keyVersion),
  );
  const ciphertext = Buffer.concat([cipher.update(body), cipher.final()]);
  const bodySha256 = sha256(body);

  return {
    ciphertextBase64: ciphertext.toString("base64"),
    ivBase64: iv.toString("base64"),
    authTagBase64: cipher.getAuthTag().toString("base64"),
    keyVersion: input.keyVersion,
    ...(input.fidelity === "wire_bytes" ? { wireSha256: bodySha256 } : {}),
    bodySha256,
    byteLength: body.byteLength,
    fidelity: input.fidelity,
    apiFormat: input.apiFormat,
    metadata,
  };
}

function decodeCanonicalBase64(value: unknown, maxBytes: number): Buffer {
  if (typeof value !== "string" || value.length > Math.ceil(maxBytes / 3) * 4 + 4) {
    throw new Error("fingerprint_artifact_decryption_failed");
  }
  if (value !== "" && !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u.test(value)) {
    throw new Error("fingerprint_artifact_decryption_failed");
  }
  const decoded = Buffer.from(value, "base64");
  if (decoded.byteLength > maxBytes || decoded.toString("base64") !== value) {
    throw new Error("fingerprint_artifact_decryption_failed");
  }
  return decoded;
}

function validateEnvelope(
  envelope: unknown,
  organizationId: unknown,
  connectionId: unknown,
): asserts envelope is EncryptedFingerprintArtifact {
  const keys = [
    "ciphertextBase64",
    "ivBase64",
    "authTagBase64",
    "keyVersion",
    "bodySha256",
    "byteLength",
    "fidelity",
    "apiFormat",
    "metadata",
  ];
  if (!hasExactKeys(envelope, keys) && !hasExactKeys(envelope, [...keys, "wireSha256"])) {
    throw new Error("fingerprint_artifact_decryption_failed");
  }
  const item = envelope;
  if (
    !validIdentifier(item.keyVersion, 128) ||
    !validIdentifier(organizationId, 256) ||
    !validIdentifier(connectionId, 256) ||
    !FIDELITIES.has(item.fidelity as FingerprintArtifactFidelity) ||
    !API_FORMATS.has(item.apiFormat as FingerprintArtifactApiFormat) ||
    !Number.isSafeInteger(item.byteLength) ||
    (item.byteLength as number) < 0 ||
    (item.byteLength as number) > MAX_FINGERPRINT_ARTIFACT_BYTES ||
    typeof item.bodySha256 !== "string" ||
    !/^[a-f0-9]{64}$/u.test(item.bodySha256) ||
    !hasExactKeys(item.metadata, ["organizationId", "connectionId"]) ||
    item.metadata.organizationId !== organizationId ||
    item.metadata.connectionId !== connectionId ||
    typeof item.ciphertextBase64 !== "string" ||
    item.ciphertextBase64.length !== Math.ceil((item.byteLength as number) / 3) * 4 ||
    typeof item.ivBase64 !== "string" ||
    typeof item.authTagBase64 !== "string"
  ) {
    throw new Error("fingerprint_artifact_decryption_failed");
  }
  if (item.fidelity === "wire_bytes") {
    if (typeof item.wireSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(item.wireSha256)) {
      throw new Error("fingerprint_artifact_decryption_failed");
    }
  } else if ("wireSha256" in item) {
    throw new Error("fingerprint_artifact_decryption_failed");
  }
}

/** Descriptografa para bytes. Todo erro de autenticação/estrutura é sanitizado e genérico. */
export function decryptFingerprintArtifact(
  input: DecryptFingerprintArtifactInput,
): Uint8Array {
  try {
    if (
      !hasExactKeys(input, ["envelope", "key", "organizationId", "connectionId"])
    ) {
      throw new Error("invalid");
    }
    validateEnvelope(input.envelope, input.organizationId, input.connectionId);
    const key = validateKey(input.key);
    const envelope = input.envelope;
    const ciphertext = decodeCanonicalBase64(
      envelope.ciphertextBase64,
      MAX_FINGERPRINT_ARTIFACT_BYTES,
    );
    const iv = decodeCanonicalBase64(envelope.ivBase64, IV_BYTES);
    const authTag = decodeCanonicalBase64(envelope.authTagBase64, TAG_BYTES);
    if (iv.byteLength !== IV_BYTES || authTag.byteLength !== TAG_BYTES) {
      throw new Error("invalid");
    }

    const decipher = createDecipheriv("aes-256-gcm", key, iv, {
      authTagLength: TAG_BYTES,
    });
    decipher.setAAD(
      additionalData(
        envelope.metadata,
        envelope.fidelity,
        envelope.apiFormat,
        envelope.keyVersion,
      ),
    );
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    const bodySha256 = sha256(plaintext);
    if (
      plaintext.byteLength !== envelope.byteLength ||
      bodySha256 !== envelope.bodySha256 ||
      (envelope.fidelity === "wire_bytes" && bodySha256 !== envelope.wireSha256)
    ) {
      throw new Error("invalid");
    }
    return Uint8Array.from(plaintext);
  } catch {
    throw new Error("fingerprint_artifact_decryption_failed");
  }
}
