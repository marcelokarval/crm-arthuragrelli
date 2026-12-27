// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  decryptFingerprintArtifact,
  encryptFingerprintArtifact,
  MAX_FINGERPRINT_ARTIFACT_BYTES,
  type EncryptedFingerprintArtifact,
} from "./artifact";

const key = Uint8Array.from({ length: 32 }, (_, index) => index + 1);
const organizationId = "org-a";
const connectionId = "connection-a";

function encrypt(body: Uint8Array, fidelity: "wire_bytes" | "semantic_json" = "wire_bytes") {
  return encryptFingerprintArtifact({
    body,
    key,
    keyVersion: "fp-artifact-key-v1",
    organizationId,
    connectionId,
    fidelity,
    apiFormat: "v4",
  });
}

function decrypt(
  envelope: EncryptedFingerprintArtifact,
  overrides: Partial<{
    key: Uint8Array;
    organizationId: string;
    connectionId: string;
  }> = {},
) {
  return decryptFingerprintArtifact({
    envelope,
    key: overrides.key ?? key,
    organizationId: overrides.organizationId ?? organizationId,
    connectionId: overrides.connectionId ?? connectionId,
  });
}

describe("artefatos de payload Fingerprint", () => {
  it("faz roundtrip dos bytes UTF-8 sem modificar a entrada", () => {
    const source = new TextEncoder().encode('{"cidade":"São Paulo 🌇","ativo":true}');
    const before = Uint8Array.from(source);
    const envelope = encrypt(source);

    expect(decrypt(envelope)).toEqual(before);
    expect(source).toEqual(before);
    expect(envelope.byteLength).toBe(before.byteLength);
    expect(envelope.bodySha256).toMatch(/^[a-f0-9]{64}$/u);
    expect(envelope.wireSha256).toBe(envelope.bodySha256);
  });

  it("usa nonce novo por criptografia, inclusive para o mesmo corpo", () => {
    const body = new TextEncoder().encode("mesmo conteúdo");
    const first = encrypt(body);
    const second = encrypt(body);

    expect(first.ivBase64).not.toBe(second.ivBase64);
    expect(first.ciphertextBase64).not.toBe(second.ciphertextBase64);
  });

  it("vincula autenticação ao tenant, conexão, chave, versão e metadata", () => {
    const body = new TextEncoder().encode('{"ok":true}');
    const envelope = encrypt(body);
    const alteredKey = Uint8Array.from(key);
    alteredKey[0] = (alteredKey[0] ?? 0) ^ 0xff;
    const alteredVersion = { ...envelope, keyVersion: "fp-artifact-key-v2" };
    const alteredMetadata = {
      ...envelope,
      metadata: { ...envelope.metadata, connectionId: "connection-b" },
    };
    const alteredFormat = { ...envelope, apiFormat: "v3" as const };

    expect(() => decrypt(envelope, { organizationId: "org-b" })).toThrow(
      "fingerprint_artifact_decryption_failed",
    );
    expect(() => decrypt(envelope, { connectionId: "connection-b" })).toThrow(
      "fingerprint_artifact_decryption_failed",
    );
    expect(() => decrypt(envelope, { key: alteredKey })).toThrow(
      "fingerprint_artifact_decryption_failed",
    );
    expect(() => decrypt(alteredVersion)).toThrow("fingerprint_artifact_decryption_failed");
    expect(() => decrypt(alteredMetadata)).toThrow("fingerprint_artifact_decryption_failed");
    expect(() => decrypt(alteredFormat)).toThrow("fingerprint_artifact_decryption_failed");
  });

  it("rejeita adulteração de ciphertext, tag, hash e estrutura sem ecoar conteúdo", () => {
    const envelope = encrypt(new TextEncoder().encode("segredo-sentinela"));
    const ciphertext = Buffer.from(envelope.ciphertextBase64, "base64");
    ciphertext[0] = (ciphertext[0] ?? 0) ^ 1;
    const alteredCiphertext = {
      ...envelope,
      ciphertextBase64: ciphertext.toString("base64"),
    };
    const alteredTag = {
      ...envelope,
      authTagBase64: Buffer.alloc(16).toString("base64"),
    };
    const alteredHash = { ...envelope, bodySha256: "0".repeat(64) };
    const malformed = { ...envelope, extra: "unexpected" } as EncryptedFingerprintArtifact;

    for (const candidate of [alteredCiphertext, alteredTag, alteredHash, malformed]) {
      try {
        decrypt(candidate);
        throw new Error("deveria rejeitar envelope adulterado");
      } catch (error) {
        expect((error as Error).message).toBe("fingerprint_artifact_decryption_failed");
        expect((error as Error).message).not.toContain("segredo-sentinela");
      }
    }
  });

  it("aceita corpo vazio e recusa corpo acima do limite sem criptografar", () => {
    const emptyEnvelope = encrypt(new Uint8Array());
    expect(emptyEnvelope.byteLength).toBe(0);
    expect(emptyEnvelope.ciphertextBase64).toBe("");
    expect(decrypt(emptyEnvelope)).toEqual(new Uint8Array());

    const oversized = new Uint8Array(MAX_FINGERPRINT_ARTIFACT_BYTES + 1);
    expect(() => encrypt(oversized)).toThrow("fingerprint_artifact_invalid_input");
  });

  it("só calcula wireSha256 para fidelidade wire_bytes", () => {
    const body = new TextEncoder().encode('{ "nome": "Ada" }');
    const wire = encrypt(body, "wire_bytes");
    const semantic = encrypt(body, "semantic_json");

    expect(wire.wireSha256).toBe(wire.bodySha256);
    expect("wireSha256" in semantic).toBe(false);
    expect(semantic.bodySha256).toBe(wire.bodySha256);
    expect(decrypt(semantic)).toEqual(body);
  });

  it("rejeita chave e campos de entrada inválidos sem mostrar seus valores", () => {
    expect(() =>
      encryptFingerprintArtifact({
        body: new TextEncoder().encode("private-payload-marker"),
        key: new Uint8Array(31),
        keyVersion: "v1",
        organizationId,
        connectionId,
        fidelity: "wire_bytes",
        apiFormat: "v4",
      }),
    ).toThrow("fingerprint_artifact_invalid_input");
    expect(() =>
      encryptFingerprintArtifact({
        body: new Uint8Array(),
        key,
        keyVersion: "v1",
        organizationId,
        connectionId,
        fidelity: "wire_bytes",
        apiFormat: "v4",
        unexpected: "private-payload-marker",
      } as never),
    ).toThrow("fingerprint_artifact_invalid_input");
  });
});
