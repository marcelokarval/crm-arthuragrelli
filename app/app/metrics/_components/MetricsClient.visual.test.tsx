import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MetricsClient } from "./MetricsClient";

const { metrics } = vi.hoisted(() => ({ metrics: vi.fn() }));
vi.mock("@/hooks/metrics/useAttendantMetrics", () => ({ useAttendantMetrics: metrics }));
vi.mock("@/hooks/team/useTeamMembers", () => ({ useTeamMembers: () => ({}) }));
vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (copy: string) => copy }));
vi.mock("./AtritoPanel", () => ({ AtritoPanel: () => null }));
afterEach(cleanup);

it("anuncia carregamento em um painel, sem apresentar métricas não calculadas", () => {
  metrics.mockReturnValue({ isLoading: true });
  const { container } = render(<MetricsClient canCompare={false} currentUserId="synthetic" />);
  expect(screen.getByRole("status").textContent).toBe("Carregando…");
  expect(screen.getByRole("status").closest('[data-ui="card"]')).not.toBeNull();
  expect(container.querySelector("table")).toBeNull();
});

it("anuncia falha em um painel, sem representar falha como zero", () => {
  metrics.mockReturnValue({ isError: true });
  const { container } = render(<MetricsClient canCompare={false} currentUserId="synthetic" />);
  expect(screen.getByRole("alert").textContent).toBe("Erro ao carregar métricas.");
  expect(screen.getByRole("alert").closest('[data-ui="card"]')).not.toBeNull();
  expect(container.querySelector("table")).toBeNull();
});
