import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import GlobalError from "@/app/global-error";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/lib/ui/fonts", () => ({
  inter: { variable: "fixture-inter" },
  plexMono: { variable: "fixture-mono" },
}));

function documentOfError() {
  return new DOMParser().parseFromString(
    renderToStaticMarkup(
      <GlobalError
        error={Object.assign(new Error("Fixture"), { digest: "fixture-digest" })}
        reset={() => {}}
      />,
    ),
    "text/html",
  );
}

describe("erro global independente do layout raiz", () => {
  it("mantém um landmark principal, identificação e ações na mesma base analítica", () => {
    const doc = documentOfError();
    expect(doc.querySelectorAll("main")).toHaveLength(1);
    expect(doc.body.getAttribute("data-visual-mode")).toBe("analytic");
    expect(doc.querySelector("h1")?.textContent).toBe("Algo deu errado");
    expect(doc.body.textContent).toContain("fixture-digest");
    expect([...doc.querySelectorAll("button")].map((button) => button.textContent)).toEqual([
      "Copiar ID",
      "Tentar de novo",
    ]);
  });

  it.each([
    ["light", false, "light"],
    ["dark", false, "dark"],
    ["system", true, "dark"],
    ["system", false, "light"],
    ["invalid", true, "dark"],
  ])("aplica preferência %s antes da hidratação", (stored, systemDark, expected) => {
    const doc = documentOfError();
    const script = doc.querySelector("head script")?.textContent;
    expect(script).toBeTruthy();
    // Executa somente o bootstrap estático do próprio componente, sem scripts
    // de páginas, ambiente do app ou armazenamento real.
    new Function("document", "window", "localStorage", script!)(
      doc,
      { matchMedia: () => ({ matches: systemDark }) },
      { getItem: () => stored },
    );
    expect(doc.documentElement.dataset.theme).toBe(expected);
  });

  it.each([
    ["storage", "dark"],
    ["media", "light"],
    ["both", "light"],
  ])("continua exibindo o fallback quando %s está indisponível", (unavailable, expected) => {
    const doc = documentOfError();
    const script = doc.querySelector("head script")!.textContent!;
    const run = () => new Function("document", "window", "localStorage", script)(
      doc,
      { matchMedia: () => {
        if (unavailable !== "storage") throw new Error("API indisponível");
        return { matches: true };
      } },
      { getItem: () => {
        if (unavailable !== "media") throw new Error("Storage indisponível");
        return "system";
      } },
    );
    expect(run).not.toThrow();
    expect(doc.documentElement.dataset.theme).toBe(expected);
  });
});
