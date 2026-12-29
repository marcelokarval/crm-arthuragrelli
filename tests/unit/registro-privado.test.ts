// @vitest-environment node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const workflow = readFileSync(".github/workflows/publish-image.yml", "utf8");
const script = workflow.split("\n  promover-stable:")[1]!.split("\n  imagens-ok:")[0]!
  .split("        run: |\n").at(-1)!.replace(/^          /gm, "");

// Exercita o Bash do job com respostas da API de distribuição v2, sem rede.
function run(scenario: string) {
  const result = spawnSync("bash", ["-c", `
    function gh() {
      case "$2" in
        */releases/*) [[ $CASE != draft ]] && echo true || echo false ;;
        */commits/main) [[ $CASE != moved ]] && echo "$GITHUB_SHA" || echo changed ;;
        */commits/v2.0.0) echo "$GITHUB_SHA" ;;
        *) return 1 ;;
      esac
    }
    function docker() {
      case "$1" in
        load|tag) return 0 ;;
        push) echo "push $2"; if [[ $CASE == partial && $2 == *worker:* ]]; then return 1; fi
          printf '2.0.0: digest: sha256:%064d size: 123\\n' "$(id_imagem "$2")" ;;
        buildx)
          if [[ $3 == create ]]; then
            if [[ $* == *:trio-* ]]; then echo "confirm $*"; else echo "promote $*"; fi
            return
          fi
          if [[ $CASE == drift && $4 == *:stable || $CASE == changed && $4 == *scheduler:2.0.0 ]]; then printf 'sha256:%064d\\n' 2
          else printf 'sha256:%064d\\n' "$(id_imagem "$4")"; fi ;;
        *) return 1 ;;
      esac
    }
    function id_imagem() {
      case "$1" in *worker:*) echo 2 ;; *scheduler:*) echo 3 ;; *) echo 1 ;; esac
    }
    function curl() {
      local url=\${!#} out= auth=no
      while (( $# )); do
        case "$1" in
          -o) out=$2; shift ;;
          @-) grep -q '^Authorization: Basic ' || return 1; auth=yes ;;
        esac
        shift
      done
      if [[ $auth == no ]]; then
        if [[ $CASE == public && $url == */karval-worker/* || $CASE == stable && $url == */manifests/stable ]]; then echo 200; else echo 401; fi
      elif [[ $url == */v2/ ]]; then
        if [[ $CASE == login ]]; then echo 401; else echo '{}' > "$out"; echo 200; fi
      elif [[ $url == */karval-scheduler/manifests/2.0.0 ]]; then
        case "$CASE" in
          exists) echo 200; return ;;
          denied) echo 403; return ;;
          ambiguous) echo '{}' > "$out"; echo 404; return ;;
          timeout) return 28 ;;
          *) echo '{"errors":[{"code":"NAME_UNKNOWN"}]}' > "$out"; echo 404 ;;
        esac
      elif [[ $url == */manifests/trio-* && $CASE == occupied ]]; then echo 200
      elif [[ $url == */manifests/2.0.0 || $url == */manifests/trio-* ]]; then
        echo '{"errors":[{"code":"MANIFEST_UNKNOWN"}]}' > "$out"; echo 404
      else return 1; fi
    }
    ${script}
  `], { encoding: "utf8", timeout: 10000, env: {
    NODE_ENV: "test", PATH: "/usr/bin:/bin", CASE: scenario, TAG: "v2.0.0", REGISTRY: "registry.example",
    GITHUB_SHA: "1".repeat(40), GITHUB_REPOSITORY: "marcelokarval/crm-arthuragrelli",
    GITHUB_REF: "refs/heads/main", REGISTRY_USER: "fixture", REGISTRY_PASSWORD: "fixture",
  }});
  expect(result.error).toBeUndefined();
  return { status: result.status, log: result.stdout, error: result.stderr };
}

it("o CRM não provisiona pacotes no GHCR", () => {
  expect(existsSync(".github/workflows/provisionar-ghcr.yml")).toBe(false);
  expect(workflow).not.toMatch(/packages: write|ghcr\.io/);
});

it("só a publicação manual transfere candidatos, sempre cifrados, depois do boot local do app", () => {
  const builds = workflow.split("\n  promover-stable:")[0]!;
  expect(builds).not.toMatch(/download-artifact|secrets\.|cache-to:/);
  expect(builds).toContain("vars.CRM_ARTIFACT_CERT_PEM");
  expect(builds).toContain("openssl cms -encrypt");
  expect(builds).toMatch(/uses: actions\/upload-artifact@v4\n +if: github.event_name == 'workflow_dispatch'/);
  expect(builds).toMatch(/path: .*\.tar\.cms$/m);
  expect(builds).not.toMatch(/path: .*\.tar$/m);
  const boot = builds.split("\n  imagem-do-app-sobe:")[1]!;
  expect(boot).toContain("karval-crm:candidate");
  expect(boot.indexOf("*exportar")).toBeGreaterThan(boot.indexOf("docker run"));
  const publish = workflow.split("\n  promover-stable:")[1]!;
  expect(publish).toContain("secrets.CRM_ARTIFACT_KEY_PEM");
  expect(publish).toContain("openssl cms -decrypt");
});

it.each(["moved", "draft", "login", "public", "stable", "exists", "denied", "ambiguous", "timeout"])("interrompe antes do primeiro push: %s", scenario => {
  const result = run(scenario);
  expect(result.status).not.toBe(0);
  expect(result.log).not.toMatch(/push |promote /);
});

it("publica somente versões livres e promove depois dos três envios", () => {
  const result = run("ok");
  expect(result.status, result.error).toBe(0);
  expect(result.log.split("\n").filter(l => l.startsWith("push "))).toEqual(
    ["crm", "worker", "scheduler"].map(n => `push registry.example/karval-${n}:2.0.0`));
  expect(result.log.match(/promote /g)).toHaveLength(3);
  expect(result.log.indexOf("promote ")).toBeGreaterThan(result.log.lastIndexOf("push "));
  const digests = [1, 2, 3].map(i => `sha256:${String(i).padStart(64, "0")}`);
  const hash = createHash("sha256").update(["2.0.0", ...digests, ""].join("\n")).digest("hex");
  expect(result.log.indexOf("confirm ")).toBeGreaterThan(result.log.lastIndexOf("promote "));
  expect(result.log).toContain(`registry.example/karval-crm:trio-${hash} registry.example/karval-crm@${digests[0]}`);
});

it("recusa marcador existente antes de mover stable", () => {
  const result = run("occupied");
  expect(result.status).not.toBe(0);
  expect(result.log).not.toMatch(/promote |confirm /);
});

it.each(["partial", "changed"])("falha de envio ou digest da versão divergente impede a promoção: %s", scenario => {
  const result = run(scenario);
  expect(result.status).not.toBe(0);
  expect(result.log).toContain("push registry.example/karval-worker:2.0.0");
  expect(result.log).not.toMatch(/promote |confirm /);
});

it("interrompe no primeiro digest divergente", () => {
  const result = run("drift");
  expect(result.status).not.toBe(0);
  expect(result.log.match(/promote /g)).toHaveLength(1);
  expect(result.log).not.toContain("confirm ");
});
