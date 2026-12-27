// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import {
  createSavedViewAuthority,
  createRequestSavedViewAuthority,
  type SavedViewAuthoritySources,
} from "./authority";
vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
const org = "10000000-0000-4000-8000-000000000001";
const actor = "10000000-0000-4000-8000-000000000002";
const session = "10000000-0000-4000-8000-000000000003";
const context = "10000000-0000-4000-8000-000000000004";
const turn = "10000000-0000-4000-8000-000000000005";
const other = "20000000-0000-4000-8000-000000000001";
const now = "2026-10-02T20:00:00.000Z",
  expires = "2026-10-02T21:00:00.000Z";
function fixture() {
  const controller = new AbortController();
  const role = vi
    .fn<SavedViewAuthoritySources["role"]>()
    .mockResolvedValue({ ok: true, user: { id: actor }, org: { orgId: org } });
  const getUser = vi.fn().mockResolvedValue({ data: { user: { id: actor } }, error: null });
  const getClaims = vi
    .fn()
    .mockResolvedValue({ data: { claims: { sub: actor, session_id: session } }, error: null });
  const client = vi.fn().mockResolvedValue({ auth: { getUser, getClaims } });
  const issuance = {
    organization_id: org,
    actor_id: actor,
    context_run_id: context,
    turn_id: turn,
    expires_at: expires,
  };
  const issuer = {
    readCurrent: vi.fn().mockResolvedValue(issuance),
    readIssued: vi.fn().mockResolvedValue(issuance),
  };
  const sources: SavedViewAuthoritySources = {
    role,
    client,
    issuer,
    signal: controller.signal,
    // Seam mínimo de fixture. Não prova cancelamento físico nem budget de runtime.
    wait: (_signal, operation) => operation(),
    now: () => now,
  };
  return { controller, sources, role, getUser, getClaims, client, issuer, issuance };
}
beforeEach(() => vi.clearAllMocks());

describe("emissão request-bound, sem grant ou persistência", () => {
  it("emite nonce server-owned e revalida fontes antes/depois da emissão T09", async () => {
    const f = fixture(),
      authority = createSavedViewAuthority(f.sources);
    const invocation = await authority.issueInvocation();
    expect(Object.isFrozen(invocation)).toBe(true);
    expect(invocation).toMatchObject({
      organization_id: org,
      actor_id: actor,
      session_id: session,
      context_run_id: context,
      turn_id: turn,
      executor: "journey_assistant",
    });
    expect(invocation.nonce).toMatch(/^[0-9a-f-]{36}$/);
    expect(f.role).toHaveBeenCalledTimes(2);
    expect(f.getUser).toHaveBeenCalledTimes(2);
    expect(f.getUser.mock.invocationCallOrder[0]).toBeLessThan(
      f.getClaims.mock.invocationCallOrder[0]!,
    );
    expect(await authority.revalidate(invocation)).toBe(invocation);
    expect(f.issuer.readIssued).toHaveBeenCalledWith(
      { organization_id: org, actor_id: actor, session_id: session },
      context,
      turn,
    );
    expect(f.role).toHaveBeenCalledTimes(4);
  });
  it("cópia JSON, nonce copiado e contexto de outra factory não certificam emissão", async () => {
    const f = fixture(),
      authority = createSavedViewAuthority(f.sources);
    const invocation = await authority.issueInvocation();
    for (const forged of [JSON.parse(JSON.stringify(invocation)), { ...invocation }, {}, null])
      await expect(authority.revalidate(forged)).rejects.toThrow("forbidden");
    await expect(createSavedViewAuthority(f.sources).revalidate(invocation)).rejects.toThrow(
      "forbidden",
    );
    expect(f.issuer.readIssued).not.toHaveBeenCalled();
  });
  it.each([{}, { status: "active", access_mode: "full" }, { status: "ended" }, false])(
    "recusa qualquer support, inclusive full: %j",
    async (support) => {
      const f = fixture();
      f.role.mockResolvedValue({ ok: true, user: { id: actor, support }, org: { orgId: org } });
      await expect(createSavedViewAuthority(f.sources).issueInvocation()).rejects.toThrow(
        "forbidden",
      );
      expect(f.client).not.toHaveBeenCalled();
      expect(f.issuer.readCurrent).not.toHaveBeenCalled();
    },
  );
  it.each([401, 403, 500])("falha do guard %i não emite contexto", async (status) => {
    const f = fixture();
    f.role.mockResolvedValue({ ok: false, response: { status } });
    await expect(createSavedViewAuthority(f.sources).issueInvocation()).rejects.toThrow(
      status >= 500 ? "unavailable" : "forbidden",
    );
    expect(f.client).not.toHaveBeenCalled();
  });
  it("getUser ausente/erro/ator divergente impede leitura de claims", async () => {
    for (const response of [
      { data: { user: null }, error: null },
      { data: { user: { id: actor } }, error: new Error("protegido") },
      { data: { user: { id: other } }, error: null },
    ]) {
      const f = fixture();
      f.getUser.mockResolvedValue(response);
      await expect(createSavedViewAuthority(f.sources).issueInvocation()).rejects.toThrow(
        "forbidden",
      );
      expect(f.getClaims).not.toHaveBeenCalled();
    }
  });
  it("claims exigem sub correlacionado, session UUID e ausência de erro", async () => {
    for (const response of [
      { data: null, error: null },
      { data: { claims: { sub: other, session_id: session } }, error: null },
      { data: { claims: { sub: actor, session_id: "forged" } }, error: null },
      { data: { claims: { sub: actor } }, error: null },
      { data: { claims: { sub: actor, session_id: session } }, error: new Error("protegido") },
    ]) {
      const f = fixture();
      f.getClaims.mockResolvedValue(response);
      await expect(createSavedViewAuthority(f.sources).issueInvocation()).rejects.toThrow(
        "forbidden",
      );
      expect(f.issuer.readCurrent).not.toHaveBeenCalled();
    }
  });
  it("revogação antes do final bloqueia revalidação", async () => {
    const f = fixture(),
      authority = createSavedViewAuthority(f.sources);
    const invocation = await authority.issueInvocation();
    f.role.mockResolvedValue({ ok: false, response: { status: 403 } });
    await expect(authority.revalidate(invocation)).rejects.toThrow("forbidden");
    expect(f.issuer.readIssued).not.toHaveBeenCalled();
  });
  it.each(["actor", "org", "session"])(
    "troca coerente de %s entre fresh/final não herda contexto",
    async (kind) => {
      const f = fixture(),
        authority = createSavedViewAuthority(f.sources);
      const invocation = await authority.issueInvocation();
      if (kind === "actor") {
        f.role.mockResolvedValue({ ok: true, user: { id: other }, org: { orgId: org } });
        f.getUser.mockResolvedValue({ data: { user: { id: other } }, error: null });
        f.getClaims.mockResolvedValue({
          data: { claims: { sub: other, session_id: session } },
          error: null,
        });
      } else if (kind === "org")
        f.role.mockResolvedValue({ ok: true, user: { id: actor }, org: { orgId: other } });
      else
        f.getClaims.mockResolvedValue({
          data: { claims: { sub: actor, session_id: other } },
          error: null,
        });
      await expect(authority.revalidate(invocation)).rejects.toThrow("forbidden");
    },
  );
  it("suporte ou revogação surgindo durante IO da emissão é recusado no fresh final", async () => {
    for (const revoked of [true, false]) {
      const f = fixture();
      f.issuer.readCurrent.mockImplementation(async () => {
        f.role.mockResolvedValue(
          revoked
            ? { ok: false, response: { status: 403 } }
            : {
                ok: true,
                user: { id: actor, support: { access_mode: "full" } },
                org: { orgId: org },
              },
        );
        return f.issuance;
      });
      await expect(createSavedViewAuthority(f.sources).issueInvocation()).rejects.toThrow(
        "forbidden",
      );
    }
  });
  it("emissão T09 precisa de owner/org válidos e TTL vivo", async () => {
    for (const delta of [
      { actor_id: other },
      { organization_id: other },
      { turn_id: "invalid" },
      { expires_at: now },
    ]) {
      const f = fixture();
      f.issuer.readCurrent.mockResolvedValue({ ...f.issuance, ...delta });
      await expect(createSavedViewAuthority(f.sources).issueInvocation()).rejects.toThrow(
        "forbidden",
      );
    }
  });
  it("readback da emissão não pode trocar contexto/turno nem renovar prazo", async () => {
    for (const delta of [
      { context_run_id: other },
      { turn_id: other },
      { expires_at: "2026-10-03T21:00:00.000Z" },
    ]) {
      const f = fixture(),
        authority = createSavedViewAuthority(f.sources);
      const invocation = await authority.issueInvocation();
      f.issuer.readIssued.mockResolvedValue({ ...f.issuance, ...delta });
      await expect(authority.revalidate(invocation)).rejects.toThrow("forbidden");
    }
  });
  it("expiração durante reautorização final não renova emissão", async () => {
    const f = fixture(),
      authority = createSavedViewAuthority(f.sources);
    const invocation = await authority.issueInvocation();
    f.issuer.readIssued.mockImplementation(async () => {
      f.sources.now = () => expires;
      return f.issuance;
    });
    await expect(authority.revalidate(invocation)).rejects.toThrow("forbidden");
  });
  it("mascara falha de fonte sem incluir mensagens protegidas", async () => {
    const f = fixture();
    f.issuer.readCurrent.mockRejectedValue(new Error("payload-protegido"));
    const authority = createSavedViewAuthority(f.sources);
    await expect(authority.issueInvocation()).rejects.toThrow(/^unavailable$/);
  });
  it("abort anterior e durante IO impede etapas posteriores", async () => {
    const f = fixture();
    f.controller.abort();
    await expect(createSavedViewAuthority(f.sources).issueInvocation()).rejects.toThrow(
      "unavailable",
    );
    expect(f.role).not.toHaveBeenCalled();
    const g = fixture();
    g.getUser.mockImplementation(async () => {
      g.controller.abort();
      return { data: { user: { id: actor } }, error: null };
    });
    await expect(createSavedViewAuthority(g.sources).issueInvocation()).rejects.toThrow(
      "unavailable",
    );
    expect(g.getClaims).not.toHaveBeenCalled();
    expect(g.issuer.readCurrent).not.toHaveBeenCalled();
  });
  it("nova request pode usar outra sessão sem vincular grant à sessão anterior", async () => {
    const f = fixture();
    const first = await createSavedViewAuthority(f.sources).issueInvocation();
    f.getClaims.mockResolvedValue({
      data: { claims: { sub: actor, session_id: other } },
      error: null,
    });
    const second = await createSavedViewAuthority(f.sources).issueInvocation();
    expect(first.session_id).not.toBe(second.session_id);
    expect(first.nonce).not.toBe(second.nonce);
    expect(first.actor_id).toBe(second.actor_id);
  });
  it("factory canônica fixa role agent sem bypass de plataforma e usa client canônico", async () => {
    const f = fixture();
    vi.mocked(requireRole).mockImplementation(f.role as never);
    vi.mocked(createClient).mockImplementation(f.client as never);
    const futureIssuance = { ...f.issuance, expires_at: "9999-12-31T23:59:59.999999Z" };
    f.issuer.readCurrent.mockResolvedValue(futureIssuance);
    const authority = createRequestSavedViewAuthority({
      requestId: "synthetic-request",
      signal: f.controller.signal,
      wait: f.sources.wait,
      issuer: f.issuer,
    });
    await authority.issueInvocation();
    expect(requireRole).toHaveBeenCalledWith("agent", {
      requestId: "synthetic-request",
      resource: "journey_saved_views",
      allowPlatformAdmin: false,
    });
    expect(createClient).toHaveBeenCalledTimes(2);
  });
});

it("CRUD humano revalida sem issuer T09; IA permanece indisponível", async () => {
  const f = fixture();
  const authority = createSavedViewAuthority({ ...f.sources, issuer: undefined });
  expect(await authority.freshHuman()).toEqual({
    organization_id: org,
    actor_id: actor,
    session_id: session,
  });
  expect(f.issuer.readCurrent).not.toHaveBeenCalled();
  await expect(authority.issueInvocation()).rejects.toThrow("unavailable");
  f.role.mockResolvedValue({
    ok: true,
    user: { id: actor, support: { access_mode: "full" } },
    org: { orgId: org },
  });
  await expect(authority.freshHuman()).rejects.toThrow("forbidden");
});
