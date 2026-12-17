import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { humanAction } from "./turnstile-middleware";
import { APPLIED_EXAMS, PYTHON_EXAM_ID, PYTHON_QUIZ, scorePythonQuiz } from "./exams";

const AnswerInput = z.object({ answers: z.array(z.number().int().min(0).max(3).nullable()).length(PYTHON_QUIZ.length) });
const GithubInput = z.object({
  examId: z.enum(["personal-blog", "rest-api", "sales-analysis"]),
  githubUrl: z.string().trim().url().max(300).regex(/^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/, "Geçerli bir GitHub depo bağlantısı gir."),
});

export const getExamData = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [attempts, submissions] = await Promise.all([
    context.supabase.from("exam_attempts").select("id,exam_id,score,correct_count,total_questions,created_at").order("created_at", { ascending: false }).limit(100),
    context.supabase.from("exam_submissions").select("id,exam_id,github_url,status,created_at,updated_at").order("updated_at", { ascending: false }).limit(100),
  ]);
  if (attempts.error || submissions.error) throw new Error("Sınav kayıtları yüklenemedi.");
  return { attempts: attempts.data ?? [], submissions: submissions.data ?? [] };
});

export const submitExamAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, humanAction("submit_exam")])
  .inputValidator((input: unknown) => AnswerInput.parse(input))
  .handler(async ({ data, context }) => {
    const result = scorePythonQuiz(data.answers);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: attempt, error } = await supabaseAdmin.from("exam_attempts").insert({
      user_id: context.userId, exam_id: PYTHON_EXAM_ID, score: result.score,
      correct_count: result.correct, total_questions: PYTHON_QUIZ.length,
    }).select("id,exam_id,score,correct_count,total_questions,created_at").single();
    if (error) throw new Error("Sınav sonucu kaydedilemedi.");
    return attempt;
  });

export const submitAppliedExam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, humanAction("submit_applied_exam")])
  .inputValidator((input: unknown) => GithubInput.parse(input))
  .handler(async ({ data, context }) => {
    if (!APPLIED_EXAMS.some((exam) => exam.id === data.examId)) throw new Error("Uygulamalı sınav bulunamadı.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: submission, error } = await supabaseAdmin.from("exam_submissions").upsert({
      user_id: context.userId, exam_id: data.examId, github_url: data.githubUrl,
      status: "submitted", updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,exam_id" }).select("id,exam_id,github_url,status,created_at,updated_at").single();
    if (error) throw new Error("Proje teslimi kaydedilemedi.");
    return submission;
  });
