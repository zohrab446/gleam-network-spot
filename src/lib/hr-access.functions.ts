import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { humanAction } from "./turnstile-middleware";
import { grantHrAccess, hrAdminClient, revokeHrAccess } from "./hr-access.server";

export const listHrAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ page: z.number().int().min(0).max(10000) }).parse(input))
  .handler(async ({ data, context }) => {
    const client = await hrAdminClient(context);
    const { data: roles, error, count } = await client.from("user_roles").select("user_id", { count: "exact" }).eq("role", "sirket").order("user_id").range(data.page * 50, data.page * 50 + 49);
    if (error) throw new Error("İK hesapları yüklenemedi.");
    const ids = (roles ?? []).map((row) => row.user_id);
    if (!ids.length) return { accounts: [], hasMore: false };
    const { data: profiles, error: profileError } = await client.from("profiles").select("id,email,username").in("id", ids).order("id");
    if (profileError) throw new Error("İK hesapları yüklenemedi.");
    return { accounts: profiles ?? [], hasMore: (data.page + 1) * 50 < (count ?? 0) };
  });

export const approveHrAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, humanAction("approve_hr")])
  .inputValidator((input: unknown) => z.object({ email: z.string().trim().email().max(320) }).parse(input))
  .handler(({ data, context }) => grantHrAccess(context, data.email));

export const removeHrAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, humanAction("remove_hr")])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(({ data, context }) => revokeHrAccess(context, data.userId));