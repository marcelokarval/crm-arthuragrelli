import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import golden from "@/docs/agrelli/jornada-aquisicao/examples/analytics-golden-v1.json";
import { analyticsResultSchema } from "@/lib/agrelli/journey/analytics/contract";
import { AnalyticsCockpit } from "./AnalyticsCockpit";

afterEach(cleanup);

describe("semântica do cockpit", () => {
  it("mantém todas as ações de investigação dentro das definições acessíveis", () => {
    const { container } = render(
      <AnalyticsCockpit
        result={analyticsResultSchema.parse(golden.result)}
        labels={{}}
        locale="pt-BR"
        t={(text) => text}
        select={() => {}}
        canInvestigate
      />,
    );
    const actions = screen.getAllByRole("button", { name: /^Investigar:/ });
    expect(actions).toHaveLength(7);
    const invalid = [...container.querySelectorAll("dl > div > *")].filter(
      (element) => !["DT", "DD"].includes(element.tagName),
    );
    expect(invalid).toHaveLength(0);
    expect(actions.every((action) => action.closest("dd"))).toBe(true);
  });
});
