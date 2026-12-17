import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Context = { supabase: SupabaseClient<Database>; userId: string };

export async function hrAdminClient(context: Context) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || data !== true) throw new Error("İK yetkilerini yalnızca admin yönetebilir.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function grantHrAccess(context: Context, email: string) {
  const client = await hrAdminClient(context);
  const escaped = email.replace(/[\\%_]/g, "\\$&");
  const { data: profile, error: lookupError } = await client.from("profiles").select("id").ilike("email", escaped).maybeSingle();
  if (lookupError) throw new Error("Kullanıcı kontrol edilemedi.");
  if (!profile) throw new Error("Bu e-postayla kayıtlı bir kullanıcı bulunamadı.");
  const { error } = await client.from("user_roles").upsert({ user_id: profile.id, role: "sirket" }, { onConflict: "user_id,role", ignoreDuplicates: true });
  if (error) throw new Error("İK yetkisi verilemedi.");
  return { ok: true };
}

export async function revokeHrAccess(context: Context, userId: string) {
  const client = await hrAdminClient(context);
  const { error } = await client.from("user_roles").delete().eq("user_id", userId).eq("role", "sirket");
  if (error) throw new Error("İK yetkisi kaldırılamadı.");
  return { ok: true };
}