// @vitest-environment node
import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Fingerprint360Report } from "@/lib/agrelli/fingerprint/360/report";
import { TechnicalProfile } from "./TechnicalProfile";
it("agrupa lacunas e preserva false, zero, unidade e referência sem quebrar com timestamp fora da faixa", () => {
  const item = {
    dimensions: {
      signal: [
        { field: "vpn", availability: "available", value: false },
        { field: "proxy", availability: "absent" },
        { field: "suspect_score", availability: "available", value: 0, unit: "milliseconds" },
        {
          field: "factory_reset.timestamp",
          availability: "available",
          value: 1e30,
          unit: "milliseconds",
        },
      ],
      network: [{ field: "v4.address", availability: "available", reference: "a".repeat(64) }],
    },
    coverage: { observed_paths: 1, mapped_paths: 0, restricted_paths: 1, pending_paths: 0 },
  } as unknown as Fingerprint360Report["items"][number];
  const html = renderToStaticMarkup(<TechnicalProfile item={item} idioma="pt-BR" />);
  expect(html).toContain("Não detectado (false)");
  expect(html).toContain("Não retornado");
  expect(html).toContain("1970-01-01T00:00:00.000Z");
  expect(html).toContain("Valor inválido");
  expect(html).toContain("Ver referência protegida");
  expect(html).toContain("Endereço de rede protegido");
  expect(html).toContain("com disponibilidade distinta");
});
