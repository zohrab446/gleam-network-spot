import { describe, expect, test } from "vitest";
import { canManageInstructorExam, InstructorExamInput, publicExamQuestions, scoreInstructorExam } from "./instructor-exams";
const questions = [{ q: "Doğru seçenek hangisi?", options: ["A", "B", "C", "D"], answer: 1 }, { q: "İkinci soru hangisi?", options: ["A", "B", "C", "D"], answer: 3 }];
const exam = { title: "Temel test", description: "", technology: "Python", level: "beginner", duration_minutes: 30, status: "draft", kind: "quiz", tasks: [], questions };
describe("instructor exams", () => {
  test("only approved instructors manage their own exams", () => {
    expect(canManageInstructorExam("a", ["egitmen"], "a")).toBe(true);
    expect(canManageInstructorExam("a", ["egitmen"], "b")).toBe(false);
    expect(canManageInstructorExam("a", ["ogrenci"], "a")).toBe(false);
    expect(canManageInstructorExam("a", ["sirket"], "a")).toBe(false);
    expect(canManageInstructorExam("a", ["admin"], "b")).toBe(true);
  });
  test("scores stored answer keys rather than client claims", () => {
    expect(scoreInstructorExam(questions, [1, 3])).toEqual({ correct: 2, score: 100 });
    expect(scoreInstructorExam(questions, [1, null])).toEqual({ correct: 1, score: 50 });
    expect(scoreInstructorExam(questions, [0, 0])).toEqual({ correct: 0, score: 0 });
    expect(() => scoreInstructorExam(questions, [1])).toThrow();
  });
  test("learners never receive the correct answer field", () => {
    expect(publicExamQuestions(questions)).toEqual(questions.map(({ q, options }) => ({ q, options })));
    expect(publicExamQuestions(questions).some(question => "answer" in question)).toBe(false);
  });
  test("a quiz requires questions and a project requires tasks", () => {
    expect(InstructorExamInput.safeParse(exam).success).toBe(true);
    expect(InstructorExamInput.safeParse({ ...exam, questions: [] }).success).toBe(false);
    expect(InstructorExamInput.safeParse({ ...exam, kind: "project", questions: [], tasks: ["Bir uygulama oluştur."] }).success).toBe(true);
    expect(InstructorExamInput.safeParse({ ...exam, kind: "project", tasks: [] }).success).toBe(false);
    expect(InstructorExamInput.safeParse({ ...exam, questions: [{ ...questions[0], answer: 4 }] }).success).toBe(false);
  });
});
