import { describe, expect, it } from "vitest";
import { savedViewM3ClaimFingerprint } from "./m3-attempt-contract";
import { SAVED_VIEW_M3_VERSION } from "./m3-selection-contract";
import { isPostgresUnicodeText, savedViewM3PostgresClaimSchema } from "./m3-postgres-ingress";

describe("M3 PostgreSQL Unicode boundary", () => {
  it.each(["a\0b", "a\ud800b", "a\udfffb", "a\ud800", "a\ud800\ud800b"])(
    "rejects unsupported UTF-16 without replacement",
    protected_question => {
      expect(isPostgresUnicodeText(protected_question)).toBe(false);
      expect(savedViewM3PostgresClaimSchema.safeParse({
        contract_version: SAVED_VIEW_M3_VERSION, protected_question, selection: null,
      }).success).toBe(false);
    },
  );
  it.each(["a😀b", "a\u2028b", "a\u2029b", "a\u0001b", 'a"\\b', "ação", "a\t\n\r\b\fb"])(
    "preserves the accepted fingerprint bytes",
    protected_question => {
      const raw = { contract_version: SAVED_VIEW_M3_VERSION, protected_question, selection: null };
      const parsed = savedViewM3PostgresClaimSchema.parse(raw);
      expect(parsed.protected_question).toBe(protected_question);
      expect(savedViewM3ClaimFingerprint(parsed)).toEqual(savedViewM3ClaimFingerprint(raw));
    },
  );
});
