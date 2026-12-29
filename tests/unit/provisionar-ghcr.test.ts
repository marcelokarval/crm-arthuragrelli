// @vitest-environment node
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const file = "docs/runbooks/provisionar-ghcr.yml";
const trio = "karval-crm,karval-worker,karval-scheduler";

// Exercita o Bash do próprio job com respostas locais. Nenhuma credencial ou rede.
function run(scenario: string, missing = trio, ref = "refs/heads/main") {
  const workflow = readFileSync(file, "utf8").replaceAll("__ID_PRIVADO__", "12345");
  const jobs = workflow.split("        run: |\n").slice(1).map(step =>
    step.split("\n  inicializar:")[0]!.replace(/^          /gm, ""));
  expect(jobs).toHaveLength(2);
  const temp = mkdtempSync(join(tmpdir(), "ghcr-test-"));
  try {
    const result = spawnSync("bash", ["-c", `
      function gh() {
        if [[ $2 == */versions* ]]; then
          if [[ $CASE == untagged ]]; then echo '[{"metadata":{"container":{"tags":[]}}}]'
          else echo '[{"metadata":{"container":{"tags":["bootstrap-25-1"]}}}]'; fi
        elif [[ $2 == */commits/main ]]; then
          if [[ $CASE == stale ]]; then echo old; else echo "$GITHUB_SHA"; fi
        elif [[ $2 == repos/marcelokarval/reserva ]]; then
          if [[ $CASE == exposed || $CASE == changedVisibility && -e $RUNNER_TEMP/tagged ]]; then
            echo '{"id":12345,"visibility":"public","private":false}'
          else
            echo '{"id":12345,"visibility":"private","private":true}'
          fi
        else return 1; fi
      }
      function docker() {
        case "$1" in
          login) cat >/dev/null ;;
          build) [[ " $* " == *' --provenance=false '* ]] && cat ;;
          tag) touch "$RUNNER_TEMP/tagged" ;;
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
        if [[ $CASE == race && -e $RUNNER_TEMP/tagged ]]; then touch "$RUNNER_TEMP/$name"; fi
        if [[ $name == karval-scheduler && $CASE == hidden ]]; then
          echo '{"message":"Package not found."}' > "$output"
          echo 404
          return
        fi
        if [[ -f $RUNNER_TEMP/$name || $name == karval-scheduler && $CASE != new && $CASE != race ]]; then
          local visibility=private repo=marcelokarval/crm-arthuragrelli
          if [[ -f $RUNNER_TEMP/$name ]]; then repo=$GITHUB_REPOSITORY; fi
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
      set -e
      ( ${jobs[0]}\n )
      echo INICIO_ESCRITA
      ( ${jobs[1]}\n )
    `], {
      encoding: "utf8", timeout: 5000,
      env: {
        NODE_ENV: "test", PATH: "/usr/bin:/bin", RUNNER_TEMP: temp, CASE: scenario, AUSENTES: missing,
        GH_TOKEN: "fixture", GITHUB_ACTOR: "marcelokarval", GITHUB_REPOSITORY_OWNER: "marcelokarval",
        GITHUB_REPOSITORY: "marcelokarval/reserva", GITHUB_SHA: "1".repeat(40),
        GITHUB_REPOSITORY_ID: scenario === "wrongId" ? "1512904386" : "12345",
        GITHUB_RUN_ID: "25", GITHUB_RUN_ATTEMPT: "1", GITHUB_REF: ref,
      },
    });
    expect(result.error).toBeUndefined();
    const lines = result.stdout.split("\n");
    return {
      status: result.status,
      escrita: lines.includes("INICIO_ESCRITA"),
      consultas: lines.filter(s => s.endsWith(": GET HTTP 404")).map(s => s.split(":")[0]),
      pushes: lines.filter(s => s.startsWith("ghcr.io/")),
    };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

it("o provisionamento é manual, sem checkout, com exclusão mútua e sem código da aplicação", () => {
  expect(existsSync(".github/workflows/provisionar-ghcr.yml")).toBe(false);
  const workflow = readFileSync(file, "utf8");
  expect(workflow).toContain("github.event.repository.private == true");
  expect(workflow).toContain("github.repository_id == '__ID_PRIVADO__'");
  expect(workflow).toContain("github.actor_id == '46399382'");
  expect(workflow).toContain("github.repository_owner_id == '46399382'");
  expect(workflow).toContain("github.triggering_actor == 'marcelokarval'");
  expect(workflow).not.toContain("org.opencontainers.image.source");
  expect(workflow.split("\non:\n")[1]!.split("\npermissions:")[0]!.match(/^  \S+:/gm)).toEqual(["  workflow_dispatch:"]);
  expect(workflow).toContain("concurrency: karval-ghcr");
  expect(workflow).toContain("FROM scratch");
  expect(workflow).not.toMatch(/uses:|git clone|:stable|:latest|secrets\./);
});

it.each(["exposed", "wrongId", "changedVisibility"])("recusa origem sem confirmação privada: %s", scenario => {
  const result = run(scenario);
  expect(result.status).not.toBe(0);
  expect(result.pushes).toEqual([]);
});

it("consulta o registro com leitura antes de liberar a escrita e impede reexecução", () => {
  const [leitura, escrita] = readFileSync(file, "utf8").split("\n  inicializar:");
  expect(leitura).toContain("packages: read");
  expect(leitura).not.toContain("packages: write");
  expect(leitura).toContain("Package not found.");
  expect(escrita).toContain("needs: inventario");
  expect(escrita).toContain("github.run_attempt == '1'");
});

it("inicializa o trio uma vez, apenas com tags de provisionamento", () => {
  expect(run("new")).toEqual({ status: 0, escrita: true, consultas: trio.split(","), pushes: trio.split(",").map(name =>
    ["ghcr.io", "marcelokarval", `${name}:bootstrap-25-1`].join("/")) });
});

it.each(["refs/heads/Main", "refs/heads/MAIN", "refs/tags/main"])("recusa %s antes da consulta mesmo com o mesmo SHA", ref => {
  expect(run("new", trio, ref)).toEqual({ status: 1, escrita: false, consultas: [], pushes: [] });
});

it.each(["", "outro", "karval-crm,outro", "karval-worker,karval-crm", "karval-crm,karval-crm",
  "karval-crm,", "karval-crm, karval-worker", "karval-crm\n"])("recusa lista inválida antes de consultar ou liberar escrita: %j", missing => {
  expect(run("new", missing)).toEqual({ status: 1, escrita: false, consultas: [], pushes: [] });
});

it.each(["denied", "foreign", "public", "ambiguous", "changed"])("interrompe no inventário: %s", scenario => {
  const result = run(scenario);
  expect(result.status).not.toBe(0);
  expect(result.escrita).toBe(false);
  expect(result.pushes).toEqual([]);
});

it.each(["foreign", "public", "denied", "ambiguous"])("reconfere pacote fora da seleção antes de enviar: %s", scenario => {
  const result = run(scenario, "karval-crm,karval-worker");
  expect(result.status).not.toBe(0);
  expect(result.escrita).toBe(true);
  expect(result.pushes).toEqual([]);
});

it("bloqueia a retomada se um pacote do CRM fica invisível ao token da origem privada", () => {
  const result = run("hidden", "karval-crm,karval-worker");
  expect(result.status).not.toBe(0);
  expect(result.escrita).toBe(true);
  expect(result.pushes).toEqual([]);
});

it("com leitura temporária do pacote já vinculado ao CRM envia apenas os dois ausentes", () => {
  const result = run("existing", "karval-crm,karval-worker");
  expect(result.status).toBe(0);
  expect(result.consultas).toEqual(["karval-crm", "karval-worker"]);
  expect(result.pushes).toHaveLength(2);
  expect(result.pushes.join()).not.toContain("scheduler");
});

it("recusa a execução se a main já avançou", () => {
  const result = run("stale", "karval-crm,karval-worker");
  expect(result.status).not.toBe(0);
  expect(result.pushes).toEqual([]);
});

it("não envia se o nome for ocupado entre a conferência do trio e o push", () => {
  const result = run("race");
  expect(result.status).not.toBe(0);
  expect(result.pushes).toEqual([]);
});

it.each(["after", "untagged"])("para no primeiro pacote sem confirmação de privacidade ou tag: %s", scenario => {
  const result = run(scenario, "karval-crm,karval-worker");
  expect(result.status).not.toBe(0);
  expect(result.pushes).toHaveLength(1);
});
