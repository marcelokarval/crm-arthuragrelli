import "@testing-library/jest-dom/vitest";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { AnalyticsWorkspaceClient } from "./AnalyticsWorkspaceClient";
import type { ComponentProps } from "react";
import type { AnalyticsWorkspace } from "./AnalyticsWorkspace";

const { received } = vi.hoisted(() => ({ received: vi.fn() }));
vi.mock("./AnalyticsWorkspace", () => ({
  AnalyticsWorkspace: (props: ComponentProps<typeof AnalyticsWorkspace>) => {
    received(props);
    return <div>{props.t("Jornada de aquisição")}</div>;
  },
}));
afterEach(() => {
  cleanup();
  received.mockClear();
});
const actorId = "22222222-2222-4222-8222-222222222222";
const organizationId = "11111111-1111-4111-8111-111111111111";
it("cria tradução no cliente e mantém callback estável no mesmo idioma", () => {
  const view = render(
    <AnalyticsWorkspaceClient organizationId={organizationId} actorId={actorId} locale="es" />,
  );
  expect(screen.getByText("Jornada de adquisición")).toBeTruthy();
  const first = received.mock.calls[0]![0];
  expect(first.actorId).toBe(actorId);
  expect(first.organizationId).toBe(organizationId);
  expect(first.locale).toBe("es");
  expect(Object.keys(first).sort()).toEqual(["actorId", "locale", "organizationId", "t"]);
  view.rerender(
    <AnalyticsWorkspaceClient organizationId={organizationId} actorId={actorId} locale="es" />,
  );
  expect(received.mock.calls.at(-1)![0].t).toBe(first.t);
  view.rerender(
    <AnalyticsWorkspaceClient organizationId={organizationId} actorId={actorId} locale="pt-BR" />,
  );
  expect(screen.getByText("Jornada de aquisição")).toBeTruthy();
  expect(received.mock.calls.at(-1)![0].t).not.toBe(first.t);
});
