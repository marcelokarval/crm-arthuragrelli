import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { JourneyRadarClient } from "./JourneyRadarClient";
import type { TechnicalRadarEntry } from "@/lib/agrelli/journey/persisted-read-model";

afterEach(cleanup);
const base: TechnicalRadarEntry = {
  visitorId: "technical-synthetic-1", deviceLabel: "Dispositivo sintético A", geoLabel: "US",
  firstSource: null, lastSource: null, campaignStatus: "não resolvida", creativeStatus: "não resolvido",
  vpn: false, bot: null, visitorFound: null, confidence: null, replayed: null,
  attributionQuality: "unknown", pages: ["/aplicacao-form-v2"], occurredAt: "2026-09-01T00:00:00Z",
  enrichmentRevision: null, enrichmentObservedAt: null, sourceReference: "synthetic", sourceSummary: "fonte única", category: "form",
};
it("filtros mantêm contagens da amostra e preservam contexto técnico", () => {
  render(<JourneyRadarClient visitors={[base, { ...base, visitorId: "technical-synthetic-2", deviceLabel: "Dispositivo sintético B", category: "residual" }]} />);
  const form = screen.getByRole("button", { name: "Página do formulário (1)" });
  fireEvent.click(form);
  expect(form.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("Dispositivo sintético A")).toBeTruthy();
  expect(screen.queryByText("Dispositivo sintético B")).toBeNull();
  expect(screen.getByText("VPN: não")).toBeTruthy();
  expect(screen.getByText("Replay: desconhecido")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Todos (2)" }));
  expect(screen.getByText("Dispositivo sintético B")).toBeTruthy();
});
it("filtro vazio anuncia ausência e mantém retorno à amostra", () => {
  render(<JourneyRadarClient visitors={[base]} />);
  fireEvent.click(screen.getByRole("button", { name: "Múltiplas observações (0)" }));
  expect(screen.getByText("Nenhuma identidade técnica neste filtro.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Todos (1)" }));
  expect(screen.getByRole("table").textContent).toContain("Dispositivo sintético A");
});
