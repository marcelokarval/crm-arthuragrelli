import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlatformAdminsTable } from "@/components/admin/platform-admins/PlatformAdminsTable";
import type { PlatformAdminEntry } from "@/hooks/useAdminPlatformAdmins";

const reason = "Motivo sintético suficientemente longo para exigir leitura completa pelo teclado, sem dados reais.";
const entry: PlatformAdminEntry = {
  id: "synthetic-admin", user_id: "synthetic-user", user_email: null,
  user_name: "Conta sintética", granted_by: null, granted_by_email: null,
  granted_at: "2026-10-01T00:00:00Z", scope: "platform", mfa_required: true,
  reason, revoked_at: null, revoked_by: null, revoked_by_email: null, revoke_reason: null,
};
afterEach(cleanup);

describe("motivo longo da concessão administrativa", () => {
  it("revela o motivo integral com Tab e fecha com Escape, sem mutação", async () => {
    const user = userEvent.setup();
    render(<PlatformAdminsTable data={[entry]} />);
    await user.tab();
    const tip = await screen.findByRole("tooltip");
    expect(tip).toHaveTextContent(reason);
    expect(document.activeElement).toHaveAttribute("aria-describedby", tip.id);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
