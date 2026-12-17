import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { grantHrAccess, hrAdminClient, revokeHrAccess } from "./hr-access.server";

const mocks = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
const userId = "00000000-0000-4000-8000-000000000001";
function context(allowed: boolean, error: unknown = null) {
  const rpc = vi.fn().mockResolvedValue({ data: allowed, error });
  return { userId, supabase: { rpc } as unknown as SupabaseClient<Database>, rpc };
}

describe("admin-approved HR access", () => {
  beforeEach(() => vi.clearAllMocks());
  it("rejects granting access by an unapproved account before any private read or write", async () => {
    await expect(grantHrAccess(context(false), "hr@example.com")).rejects.toThrow("yalnızca admin");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("rejects removing access by non-admins", async () => {
    await expect(revokeHrAccess(context(false), userId)).rejects.toThrow("yalnızca admin");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("fails closed when the persisted admin check fails", async () => {
    await expect(hrAdminClient(context(true, new Error("unavailable")))).rejects.toThrow();
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("checks the signed-in caller's admin role", async () => {
    const ctx = context(true);
    await hrAdminClient(ctx);
    expect(ctx.rpc).toHaveBeenCalledWith("has_role", { _user_id: userId, _role: "admin" });
  });
  it("grants only the HR role to the registered account", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const ilike = vi.fn().mockReturnValue({ maybeSingle: vi.fn().mockResolvedValue({ data: { id: userId }, error: null }) });
    mocks.from.mockReturnValueOnce({ select: () => ({ ilike }) }).mockReturnValueOnce({ upsert });
    await expect(grantHrAccess(context(true), "hr_team@example.com")).resolves.toEqual({ ok: true });
    expect(ilike).toHaveBeenCalledWith("email", "hr\\_team@example.com");
    expect(upsert).toHaveBeenCalledWith({ user_id: userId, role: "sirket" }, { onConflict: "user_id,role", ignoreDuplicates: true });
  });
  it("does not create accounts when the email is not registered", async () => {
    mocks.from.mockReturnValue({ select: () => ({ ilike: () => ({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) }) }) });
    await expect(grantHrAccess(context(true), "missing@example.com")).rejects.toThrow("kayıtlı bir kullanıcı bulunamadı");
    expect(mocks.from).toHaveBeenCalledTimes(1);
  });
  it("removes only the HR role, preserving instructor and admin roles", async () => {
    const eq = vi.fn().mockReturnValueOnce({ eq: vi.fn().mockResolvedValue({ error: null }) });
    mocks.from.mockReturnValue({ delete: () => ({ eq }) });
    await revokeHrAccess(context(true), userId);
    expect(eq).toHaveBeenCalledWith("user_id", userId);
    expect(eq.mock.results[0]?.value.eq).toHaveBeenCalledWith("role", "sirket");
  });
});