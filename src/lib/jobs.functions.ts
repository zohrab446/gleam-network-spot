import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Job } from "@/lib/career";

export const JobInput = z.object({
  company: z.string().trim().min(2).max(120),
  title: z.string().trim().min(3).max(120),
  location: z.string().trim().max(120).default(""),
  job_type: z.enum(["Tam zamanlı", "Yarı zamanlı", "Staj"]),
  description: z.string().trim().max(3000).default(""),
  requirements: z.array(z.object({ technology: z.string().trim().min(1).max(40), required: z.number().int().min(1).max(3) })).max(12).default([]),
  status: z.enum(["open", "closed"]).default("open"),
});

type Row = { id: string; owner_id: string; company: string; title: string; location: string; job_type: string; description: string; requirements: unknown; status: string };
const toJob = (r: Row): Job & { status: string; ownerId: string } => ({
  id: r.id, ownerId: r.owner_id, status: r.status, company: r.company, title: r.title, location: r.location, type: r.job_type, description: r.description,
  requirements: (Array.isArray(r.requirements) ? r.requirements : []).map((q: any) => ({ technology: String(q.technology), required: Number(q.required) || 1, proven: null, confidence: "Düşük" as const, source: "Henüz kanıt yok" })),
});

async function canManage(supabase: any, userId: string) {
  const [a, s] = await Promise.all([
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    supabase.rpc("has_role", { _user_id: userId, _role: "sirket" }),
  ]);
  return { admin: a.data === true, company: s.data === true };
}

export const listOpenJobs = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.from("job_postings").select("*").eq("status", "open").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error("İlanlar yüklenemedi.");
  return (data ?? []).map((r) => toJob(r as Row));
});

export const getJob = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i)).handler(async ({ data, context }) => {
  const { data: row } = await context.supabase.from("job_postings").select("*").eq("id", data.id).maybeSingle();
  return row ? toJob(row as Row) : null;
});

export const listManagedJobs = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const r = await canManage(context.supabase, context.userId);
  if (!r.admin && !r.company) return { allowed: false, admin: false, jobs: [] };
  let q = context.supabase.from("job_postings").select("*").order("created_at", { ascending: false }).limit(300);
  if (!r.admin) q = q.eq("owner_id", context.userId);
  const { data, error } = await q;
  if (error) throw new Error("İlanlar yüklenemedi.");
  return { allowed: true, admin: r.admin, jobs: (data ?? []).map((x) => toJob(x as Row)) };
});

export const saveJob = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((i: unknown) => JobInput.extend({ id: z.string().uuid().optional() }).parse(i)).handler(async ({ data, context }) => {
  const r = await canManage(context.supabase, context.userId);
  if (!r.admin && !r.company) throw new Error("İlan yönetmek için şirket veya admin yetkisi gerekiyor.");
  const { id, ...fields } = data;
  if (id) {
    let q = context.supabase.from("job_postings").update(fields).eq("id", id);
    if (!r.admin) q = q.eq("owner_id", context.userId);
    const { data: upd, error } = await q.select("id");
    if (error || !upd?.length) throw new Error("İlan güncellenemedi.");
  } else {
    const { error } = await context.supabase.from("job_postings").insert({ ...fields, owner_id: context.userId });
    if (error) throw new Error("İlan kaydedilemedi.");
  }
  return { ok: true };
});

export const deleteJob = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i)).handler(async ({ data, context }) => {
  const r = await canManage(context.supabase, context.userId);
  if (!r.admin && !r.company) throw new Error("Yetki yok.");
  let q = context.supabase.from("job_postings").delete().eq("id", data.id);
  if (!r.admin) q = q.eq("owner_id", context.userId);
  const { data: del, error } = await q.select("id");
  if (error || !del?.length) throw new Error("İlan silinemedi.");
  return { ok: true };
});
