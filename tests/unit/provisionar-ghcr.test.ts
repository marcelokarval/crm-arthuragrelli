// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const file = ".github/workflows/provisionar-ghcr.yml";
const trio = "karval-crm,karval-worker,karval-scheduler";

// Exercita o Bash do próprio job com respostas locais. Nenhuma credencial ou rede.
function run(scenario: string, missing = trio) {
  const workflow = readFileSync(file, "utf8");
  const script = workflow.split("        run: |\n")[1]!.replace(/^          /gm, "");
  const temp = mkdtempSync(join(tmpdir(), "ghcr-test-"));
  try {
    const result = spawnSync("bash", ["-c", `
      function gh() { if [[ $CASE == stale ]]; then echo old; else echo "$GITHUB_SHA"; fi; }
      function docker() {
        case "$1" in
          login) cat >/dev/null ;;
          build) cat ;;
          tag) return 0 ;;
          push) echo "$2"; touch "$RUNNER_TEMP/$(basename "\${2%:*}")" ;;
          *) return 1 ;;
        esac
      }
      function curl() {
        local output name=\${!#}
        name=\${name##*/}
        while [[ $# -gt 0 && $1 != -o ]]; do shift; done
        [[ $# -ge 2 ]] || return 1
        output=$2
        if [[ -f $RUNNER_TEMP/$name || $name == karval-scheduler && $CASE != new ]]; then
          local visibility=private repo=$GITHUB_REPOSITORY
          case "$CASE" in
            denied) echo 403; return ;;
            ambiguous) echo '{}' > "$output"; echo 404; return ;;
            public) visibility=public ;;
            after) if [[ -f $RUNNER_TEMP/$name ]]; then visibility=public; fi ;;
            foreign) repo=outro/repo ;;
          esac
          printf '{"name":"%s","visibility":"%s","repository":{"full_name":"%s"}}' "$name" "$visibility" "$repo" > "$output"
          echo 200
        else
          echo '{"message":"Package not found."}' > "$output"
          echo 404
        fi
      }
      ${script}
    `], {
      encoding: "utf8", timeout: 5000,
      env: {
        NODE_ENV: "test", PATH: "/usr/bin:/bin", RUNNER_TEMP: temp, CASE: scenario, AUSENTES: missing,
        GH_TOKEN: "fixture", GITHUB_ACTOR: "marcelokarval", GITHUB_REPOSITORY_OWNER: "marcelokarval",
        GITHUB_REPOSITORY: "marcelokarval/crm-arthuragrelli", GITHUB_SHA: "1".repeat(40),
        GITHUB_RUN_ID: "25", GITHUB_RUN_ATTEMPT: "1",
      },
    });
    expect(result.error).toBeUndefined();
    return { status: result.status, pushes: result.stdout.split("\n").filter(s => s.startsWith("ghcr.io/")) };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

it("o provisionamento é manual, sem checkout, com exclusão mútua e sem código da aplicação", () => {
  const workflow = readFileSync(file, "utf8");
  expect(workflow.split("\non:\n")[1]!.split("\npermissions:")[0]!.match(/^  \S+:/gm)).toEqual(["  workflow_dispatch:"]);
  expect(workflow).toContain("concurrency: karval-ghcr");
  expect(workflow).toContain("FROM scratch");
  expect(workflow).not.toMatch(/uses:|git clone|:stable|:latest|secrets\./);
});

it("inicializa o trio uma vez, apenas com tags de provisionamento", () => {
  expect(run("new")).toEqual({ status: 0, pushes: trio.split(",").map(name =>
    ["ghcr.io", "marcelokarval", `${name}:bootstrap-25-1`].join("/")) });
});

it.each(["denied", "foreign", "public", "ambiguous", "changed"])("interrompe antes do primeiro envio: %s", scenario => {
  const result = run(scenario);
  expect(result.status).not.toBe(0);
  expect(result.pushes).toEqual([]);
});

it("pula pacote privado já vinculado quando a seleção foi reconfirmada", () => {
  const result = run("existing", "karval-crm,karval-worker");
  expect(result.status).toBe(0);
  expect(result.pushes).toHaveLength(2);
  expect(result.pushes.join()).not.toContain("scheduler");
});

it("recusa a execução se a main já avançou", () => {
  const result = run("stale", "karval-crm,karval-worker");
  expect(result.status).not.toBe(0);
  expect(result.pushes).toEqual([]);
});

it("para no primeiro pacote sem confirmação de privacidade após o envio", () => {
  const result = run("after", "karval-crm,karval-worker");
  expect(result.status).not.toBe(0);
  expect(result.pushes).toHaveLength(1);
});
