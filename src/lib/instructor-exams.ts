import { z } from "zod";

export const ExamQuestionInput = z.object({
  type: z.enum(["multiple_choice", "written"]).default("multiple_choice"),
  q: z.string().trim().min(3).max(1000),
  options: z.array(z.string().trim().max(500)).max(4).default([]),
  answer: z.number().int().min(0).max(3).optional(),
  reference: z.string().trim().max(4000).default(""),
}).superRefine((question, context) => {
  if (question.type === "multiple_choice" && (question.options.length !== 4 || question.options.some(option => !option) || question.answer === undefined))
    context.addIssue({ code: "custom", message: "Dört seçenek ve doğru cevap gerekli." });
});
export const WrittenAnswersInput = z.array(z.union([z.string().trim().max(10000), z.number().int().min(0).max(3), z.null()])).min(1).max(50);
export const WrittenReviewInput = z.object({ id: z.string().uuid(), examId: z.string().uuid(), score: z.number().int().min(0).max(100), feedback: z.string().trim().min(3).max(4000) });
export const InstructorExamInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(4000),
  technology: z.string().trim().min(2).max(60),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  duration_minutes: z.number().int().min(1).max(180),
  status: z.enum(["draft", "published"]),
  kind: z.enum(["quiz", "project"]),
  tasks: z.array(z.string().trim().min(3).max(1000)).max(50),
  questions: z.array(ExamQuestionInput).max(50),
}).superRefine((values, context) => {
  if (values.kind === "quiz" && !values.questions.length) context.addIssue({ code: "custom", path: ["questions"], message: "En az bir soru ekle." });
  if (values.kind === "project" && !values.tasks.length) context.addIssue({ code: "custom", path: ["tasks"], message: "En az bir görev ekle." });
});
export type InstructorExamValues = z.infer<typeof InstructorExamInput>;
export type ExamQuestion = z.infer<typeof ExamQuestionInput>;
export type InstructorExam = Omit<InstructorExamValues, "questions" | "id"> & { id: string; owner_id: string; question_count: number; updated_at: string };
export function participantDisplayName(profile: { full_name?: string | null; username?: string | null } | null | undefined) {
  return profile?.full_name?.trim() || profile?.username?.trim() || "Adı belirtilmemiş";
}
export function hasMoreExamParticipants(page: number, matchingCount: number) {
  return (page + 1) * 12 < matchingCount;
}
export function canManageInstructorExam(userId: string, roles: readonly string[], ownerId?: string) {
  return roles.includes("admin") || (roles.includes("egitmen") && (ownerId === undefined || ownerId === userId));
}
export function publicExamQuestions(questions: readonly ExamQuestion[]) {
  return questions.map(({ q, options, type }) => ({ q, options, type }));
}
export function scoreInstructorExam(questions: readonly { answer?: number | undefined; type?: string }[], answers: readonly (number | null)[]) {
  if (questions.some(question => question.type === "written")) throw new Error("Klasik sorular eğitmen tarafından değerlendirilir.");
  if (!questions.length || questions.length !== answers.length) throw new Error("Soru sayısı eşleşmiyor.");
  const correct = questions.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0);
  return { correct, score: Math.round(correct / questions.length * 100) };
}

export function validateWrittenAnswers(questions: readonly ExamQuestion[], answers: z.infer<typeof WrittenAnswersInput>) {
  if (!questions.some(question => question.type === "written") || questions.length !== answers.length) throw new Error("Klasik soru ve cevap sayısı eşleşmiyor.");
  questions.forEach((question, index) => {
    const answer = answers[index];
    if (question.type === "written" ? typeof answer !== "string" || !answer.trim() : answer !== null && typeof answer !== "number") throw new Error("Cevap türü geçersiz veya klasik cevap boş.");
  });
}
