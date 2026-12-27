import { describe, expect, it } from "vitest";
import { formatUtcMicroseconds, isPositiveMillisecondsBelow, parseUtcMicroseconds } from "./time";

describe("tempo UTC exato em microssegundos", () => {
  it("preserva diferenças de 1us, inclusive antes do epoch", () => {
    expect(parseUtcMicroseconds("1970-01-01T00:00:00Z")).toBe(0n);
    expect(parseUtcMicroseconds("1970-01-01T00:00:00.000001Z")).toBe(1n);
    expect(parseUtcMicroseconds("1969-12-31T23:59:59.999999Z")).toBe(-1n);
    expect(parseUtcMicroseconds("2000-01-01T00:00:00Z")).toBe(946684800000000n);
    expect(parseUtcMicroseconds("1900-01-01T00:00:00Z")).toBe(-2208988800000000n);
    expect(parseUtcMicroseconds("0000-01-01T00:00:00Z")).toBe(-62167219200000000n);
    expect(parseUtcMicroseconds("2026-10-01T00:00:00.123457Z") - parseUtcMicroseconds("2026-10-01T00:00:00.123456Z")).toBe(1n);
  });

  it("formas UTC compatíveis convergem sem arredondar", () => {
    for (const fraction of [".1", ".10", ".100", ".1000", ".10000", ".100000"]) {
      expect(formatUtcMicroseconds(parseUtcMicroseconds(`2000-02-29T12:34:56${fraction}Z`))).toBe("2000-02-29T12:34:56.100000Z");
    }
    expect(formatUtcMicroseconds(-1n)).toBe("1969-12-31T23:59:59.999999Z");
    expect(formatUtcMicroseconds(-1000001n)).toBe("1969-12-31T23:59:58.999999Z");
  });

  it("preserva extremos da faixa e regra gregoriana", () => {
    for (const value of ["0000-01-01T00:00:00.000000Z", "0000-02-29T00:00:00.000001Z", "0001-03-01T00:00:00.000001Z", "1900-03-01T00:00:00.000001Z", "2000-02-29T23:59:59.999999Z", "9999-12-31T23:59:59.999999Z"]) {
      expect(formatUtcMicroseconds(parseUtcMicroseconds(value))).toBe(value);
    }
    expect(() => formatUtcMicroseconds(parseUtcMicroseconds("9999-12-31T23:59:59.999999Z") + 1n)).toThrow();
    expect(() => formatUtcMicroseconds(parseUtcMicroseconds("0000-01-01T00:00:00Z") - 1n)).toThrow();
  });

  it.each([
    "2026-02-29T00:00:00Z", "1900-02-29T00:00:00Z", "2026-04-31T00:00:00Z",
    "2026-00-01T00:00:00Z", "2026-13-01T00:00:00Z", "2026-01-00T00:00:00Z",
    "2026-01-01T24:00:00Z", "2026-01-01T00:60:00Z", "2026-01-01T00:00:60Z",
    "2026-01-01T00:00:00.0000001Z", "2026-01-01T00:00:00+00:00",
    "2026-01-01T00:00:00.Z", "10000-01-01T00:00:00Z", "2026-01-01",
  ])("rejeita timestamp inválido/fora do contrato: %s", (value) => {
    expect(() => parseUtcMicroseconds(value)).toThrow("timestamp_invalid");
  });

  it("compara elapsed_ms decimal ao limite inteiro sem multiplicação float", () => {
    expect(isPositiveMillisecondsBelow(0.001, 2n)).toBe(true);
    expect(isPositiveMillisecondsBelow(0.001, 1n)).toBe(false);
    expect(isPositiveMillisecondsBelow(1.001, 1001n)).toBe(false);
    expect(isPositiveMillisecondsBelow(1.001, 1002n)).toBe(true);
    expect(isPositiveMillisecondsBelow(1e-7, 1n)).toBe(true);
    expect(isPositiveMillisecondsBelow(0, 1n)).toBe(false);
  });
});
