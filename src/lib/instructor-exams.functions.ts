import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { humanAction } from "./turnstile-middleware";
import { canManageInstructorExam, ExamQuestionInput, InstructorExamInput, publicExamQuestions, scoreInstructorExam, participantDisplayName, type InstructorExam, WrittenAnswersInput, WrittenReviewInput, validateWrittenAnswers } from "./instructor-exams";

type Context = { supabase: SupabaseClient<Database>; userId: string };
async function permissions(context: Context, ownerId?: string) {
  const [admin, instructor] = await Promise.all([
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "egitmen" }),
  ]);
  if (admin.error || instructor.error) throw new Error("Yetki kontrolü yapılamadı.");
  const roles = [...(admin.data ? ["admin"] : []), ...(instructor.data ? ["egitmen"] : [])];
  return { allowed: canManageInstructorExam(context.userId, roles, ownerId), admin: admin.data === true };
}
async function requireManager(context: Context, id?: string) {
  const access = await permissions(context);
  if (!access.allowed) throw new Error("Onaylı eğitmen yetkisi gerekiyor.");
  if (id) {
    const { data, error } = await context.supabase.from("instructor_exams").select("owner_id").eq("id", id).maybeSingle();
    if (error || !data || !(await permissions(context, data.owner_id)).allowed) throw new Error("Bu sınavı yönetme yetkin yok.");
  }
  return access;
}

// Yalnızca requireManager sonrası çağrılır; eğitmenler başka sınavların profillerini okuyamaz.
async function withParticipantNames<T extends { user_id: string }>(rows: T[]) {
  const ids = [...new Set(rows.map(row => row.user_id))];
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profiles, error } = ids.length
    ? await supabaseAdmin.from("profiles").select("id,username,full_name").in("id", ids)
    : { data: [], error: null };
  if (error) throw new Error("Katılımcı adları yüklenemedi.");
  const byId = new Map(profiles.map(profile => [profile.id, profile]));
  return rows.map(row => {
    const profile = byId.get(row.user_id);
    return { ...row, participant_name: participantDisplayName(profile), participant_username: profile?.username ?? null };
  });
}

const IdInput = z.object({ id: z.string().uuid() });
export const listInstructorExams = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ page: z.number().int().min(0).max(100000).default(0), managed: z.boolean().default(false) }).parse(input))
  .handler(async ({ data, context }) => {
    const access = await permissions(context);
    if (data.managed && !access.allowed) return { allowed: false, exams: [] as InstructorExam[], hasNext: false };
    let query = context.supabase.from("instructor_exams").select("*").order("created_at", { ascending: false }).order("id");
    if (data.managed) { if (!access.admin) query = query.eq("owner_id", context.userId); }
    else query = query.eq("status", "published");
    const { data: exams, error } = await query.range(data.page * 20, data.page * 20 + 20);
    if (error) throw new Error("Eğitmen sınavları yüklenemedi.");
    return { allowed: access.allowed, exams: (exams ?? []).slice(0, 20) as InstructorExam[], hasNext: (exams ?? []).length > 20 };
  });
export const getInstructorExam = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), managed: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.managed) await requireManager(context, data.id);
    const { data: exam, error } = await context.supabase.from("instructor_exams").select("*").eq("id", data.id).maybeSingle();
    if (error || !exam || (!data.managed && exam.status !== "published")) throw new Error("Sınav bulunamadı veya yayında değil.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: key, error: keyError } = await supabaseAdmin.from("instructor_exam_keys").select("questions").eq("exam_id", data.id).single();
    if (keyError) throw new Error("Sorular yüklenemedi.");
    const questions = z.array(ExamQuestionInput).parse(key.questions);
    return { exam: exam as InstructorExam, questions: data.managed ? questions : publicExamQuestions(questions) };
  });
export const saveInstructorExam = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth, humanAction("save_instructor_exam")])
  .inputValidator((input: unknown) => InstructorExamInput.parse(input))
  .handler(async ({ data, context }) => {
    const access = await requireManager(context, data.id);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, questions, ...values } = data;
    const { data: saved, error } = await supabaseAdmin.rpc("save_instructor_exam", { p_id: id ?? "00000000-0000-0000-0000-000000000000", p_owner: context.userId, p_admin: access.admin, p_values: values, p_questions: questions });
    if (error || !saved) throw new Error("Sınav kaydedilemedi.");
    return { id: saved };
  });
export const submitInstructorExam = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth, humanAction("submit_instructor_exam")])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), version: z.string(), answers: z.array(z.number().int().min(0).max(3).nullable()).min(1).max(50) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: exam, error } = await context.supabase.from("instructor_exams").select("id,title,status,updated_at,kind").eq("id", data.id).maybeSingle();
    if (error || !exam || exam.status !== "published" || exam.kind !== "quiz") throw new Error("Sınav artık yayında değil.");
    if (exam.updated_at !== data.version) throw new Error("Sınav güncellendi. Kapatıp yeniden aç.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: key, error: keyError } = await supabaseAdmin.from("instructor_exam_keys").select("questions").eq("exam_id", data.id).single();
    if (keyError) throw new Error("Sınav değerlendirilemedi.");
    const questions = z.array(ExamQuestionInput).parse(key.questions);
    const result = scoreInstructorExam(questions, data.answers);
    const { data: saved, error: saveError } = await supabaseAdmin.from("instructor_exam_attempts").insert({ user_id: context.userId, exam_id: data.id, exam_title: exam.title, score: result.score, correct_count: result.correct, total_questions: questions.length }).select("id,exam_title,score,correct_count,total_questions,created_at").single();
    if (saveError) throw new Error("Sonuç kaydedilemedi.");
    return saved;
  });
export const listInstructorExamResults = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ page: z.number().int().min(0).max(100000) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: results, error } = await context.supabase.from("instructor_exam_attempts").select("id,exam_title,score,correct_count,total_questions,created_at").order("created_at", { ascending: false }).order("id").range(data.page * 20, data.page * 20 + 20);
    if (error) throw new Error("Sonuçlar yüklenemedi.");
    return { results: (results ?? []).slice(0, 20), hasNext: (results ?? []).length > 20 };
  });
export const listInstructorExamAttempts = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), page: z.number().int().min(0).max(100000) }).parse(input))
  .handler(async ({ data, context }) => {
    await requireManager(context, data.id);
    const { data: attempts, error } = await context.supabase.from("instructor_exam_attempts")
      .select("id,user_id,score,correct_count,total_questions,created_at")
      .eq("exam_id", data.id).order("created_at", { ascending: false }).order("id")
      .range(data.page * 20, data.page * 20 + 20);
    if (error) throw new Error("Sınava katılanlar yüklenemedi.");
    return { attempts: await withParticipantNames((attempts ?? []).slice(0, 20)), hasNext: (attempts ?? []).length > 20 };
  });

const ParticipantDirectory = z.object({
  total_count: z.number().int().nonnegative(),
  matching_count: z.number().int().nonnegative(),
  participants: z.array(z.object({
    user_id: z.string().uuid(),
    full_name: z.string().nullable(),
    username: z.string().nullable(),
    submission_count: z.number().int().nonnegative(),
    last_submitted_at: z.string(),
  })),
});
export const listInstructorExamParticipants = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), search: z.string().trim().max(120).default(""), page: z.number().int().min(0).max(100000) }).parse(input))
  .handler(async ({ data, context }) => {
    await requireManager(context, data.id);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: directory, error } = await supabaseAdmin.rpc("instructor_exam_participant_directory", {
      p_exam_id: data.id,
      p_search: data.search,
      p_offset: data.page * 12,
      p_limit: 12,
    });
    if (error) throw new Error("Katılımcı listesi yüklenemedi.");
    const parsed = ParticipantDirectory.parse(directory);
    return { ...parsed, participants: parsed.participants.map(participant => ({ ...participant, participant_name: participantDisplayName(participant) })) };
  });

export const submitInstructorProject = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth, humanAction("submit_instructor_project")])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), githubUrl: z.string().trim().max(300).url().regex(/^https:\/\/github\.com\/[^/?#]+\/[^/?#]+\/?$/) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: exam, error } = await context.supabase.from("instructor_exams").select("id,kind,status").eq("id", data.id).maybeSingle();
    if (error || !exam || exam.kind !== "project" || exam.status !== "published") throw new Error("Proje sınavı teslimlere açık değil.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: saveError } = await supabaseAdmin.from("instructor_exam_submissions").upsert({ exam_id: data.id, user_id: context.userId, github_url: data.githubUrl, status: "submitted", feedback: "", updated_at: new Date().toISOString() }, { onConflict: "exam_id,user_id" });
    if (saveError) throw new Error("Teslim kaydedilemedi.");
    return { ok: true };
  });
export const listInstructorProjectSubmissions = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), managed: z.boolean(), page: z.number().int().min(0).max(100000) }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.managed) await requireManager(context, data.id);
    let query = context.supabase.from("instructor_exam_submissions").select("id,user_id,github_url,status,feedback,updated_at").eq("exam_id", data.id).order("updated_at", { ascending: false }).order("id");
    if (!data.managed) query = query.eq("user_id", context.userId);
    const { data: submissions, error } = await query.range(data.page * 20, data.page * 20 + 20);
    if (error) throw new Error("Teslimler yüklenemedi.");
    const pageRows = (submissions ?? []).slice(0, 20);
    return { submissions: data.managed ? await withParticipantNames(pageRows) : pageRows.map(row => ({ ...row, participant_name: null, participant_username: null })), hasNext: (submissions ?? []).length > 20 };
  });
export const reviewInstructorProject = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth, humanAction("review_instructor_project")])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), examId: z.string().uuid(), feedback: z.string().trim().min(3).max(4000) }).parse(input))
  .handler(async ({ data, context }) => {
    await requireManager(context, data.examId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated, error } = await supabaseAdmin.from("instructor_exam_submissions").update({ status: "reviewed", feedback: data.feedback, updated_at: new Date().toISOString() }).eq("id", data.id).eq("exam_id", data.examId).select("id").maybeSingle();
    if (error || !updated) throw new Error("Geri bildirim kaydedilemedi.");
    return { ok: true };
  });

export const submitInstructorWritten = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth, humanAction("submit_instructor_written")])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), version: z.string(), answers: WrittenAnswersInput }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: exam, error } = await context.supabase.from("instructor_exams").select("id,title,status,updated_at,kind").eq("id", data.id).maybeSingle();
    if (error || !exam || exam.status !== "published" || exam.kind !== "quiz" || exam.updated_at !== data.version) throw new Error("Sınav güncellendi veya teslimlere kapalı. Yeniden aç.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: key, error: keyError } = await supabaseAdmin.from("instructor_exam_keys").select("questions").eq("exam_id", data.id).single();
    if (keyError) throw new Error("Sorular yüklenemedi.");
    const questions = z.array(ExamQuestionInput).parse(key.questions);
    validateWrittenAnswers(questions, data.answers);
    const { error: saveError } = await supabaseAdmin.from("instructor_written_submissions").insert({ exam_id: exam.id, exam_title: exam.title, user_id: context.userId, questions: publicExamQuestions(questions), answers: data.answers });
    if (saveError) throw new Error("Cevaplar kaydedilemedi.");
    return { ok: true };
  });
export const listInstructorWritten = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid().optional(), managed: z.boolean(), page: z.number().int().min(0).max(100000) }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.managed) { if (!data.id) throw new Error("Sınav gerekli."); await requireManager(context, data.id); }
    let query = context.supabase.from("instructor_written_submissions").select("id,exam_title,user_id,questions,answers,status,score,feedback,created_at").order("created_at", { ascending: false }).order("id");
    if (data.id) query = query.eq("exam_id", data.id);
    if (!data.managed) query = query.eq("user_id", context.userId);
    const { data: submissions, error } = await query.range(data.page * 20, data.page * 20 + 20);
    if (error) throw new Error("Klasik cevaplar yüklenemedi.");
    const pageRows = (submissions ?? []).slice(0, 20);
    return { submissions: data.managed ? await withParticipantNames(pageRows) : pageRows.map(row => ({ ...row, participant_name: null, participant_username: null })), hasNext: (submissions ?? []).length > 20 };
  });
export const reviewInstructorWritten = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth, humanAction("review_instructor_written")])
  .inputValidator((input: unknown) => WrittenReviewInput.parse(input))
  .handler(async ({ data, context }) => {
    await requireManager(context, data.examId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated, error } = await supabaseAdmin.from("instructor_written_submissions").update({ score: data.score, feedback: data.feedback, status: "reviewed", updated_at: new Date().toISOString() }).eq("id", data.id).eq("exam_id", data.examId).select("id").maybeSingle();
    if (error || !updated) throw new Error("Değerlendirme kaydedilemedi.");
    return { ok: true };
  });
