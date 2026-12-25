import { z } from "zod";

export const ExamQuestionInput = z.object({
  q: z.string().trim().min(3).max(1000),
  options: z.array(z.string().trim().min(1).max(500)).length(4),
  answer: z.number().int().min(0).max(3),
});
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
export function canManageInstructorExam(userId: string, roles: readonly string[], ownerId?: string) {
  return roles.includes("admin") || (roles.includes("egitmen") && (ownerId === undefined || ownerId === userId));
}
export function publicExamQuestions(questions: readonly ExamQuestion[]) {
  return questions.map(({ q, options }) => ({ q, options }));
}
export function scoreInstructorExam(questions: readonly ExamQuestion[], answers: readonly (number | null)[]) {
  if (!questions.length || questions.length !== answers.length) throw new Error("Soru sayısı eşleşmiyor.");
  const correct = questions.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0);
  return { correct, score: Math.round(correct / questions.length * 100) };
}
