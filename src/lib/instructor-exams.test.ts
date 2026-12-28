import { describe, expect, test } from "vitest";
import { canManageInstructorExam, InstructorExamInput, publicExamQuestions, scoreInstructorExam, ExamQuestionInput, WrittenAnswersInput, WrittenReviewInput, validateWrittenAnswers, participantDisplayName, hasMoreExamParticipants } from "./instructor-exams";
const questions = [{ q: "Doğru seçenek hangisi?", options: ["A", "B", "C", "D"], answer: 1 }, { q: "İkinci soru hangisi?", options: ["A", "B", "C", "D"], answer: 3 }].map(question => ExamQuestionInput.parse(question));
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
    expect(publicExamQuestions(questions)).toEqual(questions.map(({ q, options, type }) => ({ q, options, type })));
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

describe("written exam questions", () => {
  const written = ExamQuestionInput.parse({ type: "written", q: "Closure kavramını açıklayın.", reference: "Private instructor note" });
  test("instructors can add written questions without choices", () => {
    expect(InstructorExamInput.safeParse({ ...exam, questions: [written, ...questions] }).success).toBe(true);
    expect(ExamQuestionInput.safeParse({ q: "Test sorusu", type: "multiple_choice" }).success).toBe(false);
  });
  test("reference answers remain private", () => {
    expect(publicExamQuestions([written])).toEqual([{ q: written.q, type: "written", options: [] }]);
  });
  test("written answers require manual grading, never an automatic zero", () => {
    expect(() => scoreInstructorExam([written], [null])).toThrow("eğitmen");
  });
  test("written submissions must match question types and contain text", () => {
    expect(() => validateWrittenAnswers([written, questions[0]!], ["Bir açıklama", 1])).not.toThrow();
    expect(() => validateWrittenAnswers([written], [0])).toThrow();
    expect(() => validateWrittenAnswers([written], [" "])).toThrow();
    expect(() => validateWrittenAnswers([written], [])).toThrow();
    expect(WrittenAnswersInput.safeParse(["x".repeat(10001)]).success).toBe(false);
  });
  test("instructor scores are integers between zero and one hundred", () => {
    const review = { id: "00000000-0000-4000-8000-000000000001", examId: "00000000-0000-4000-8000-000000000002", feedback: "İyi açıklama" };
    expect(WrittenReviewInput.safeParse({ ...review, score: 100 }).success).toBe(true);
    expect(WrittenReviewInput.safeParse({ ...review, score: 0 }).success).toBe(true);
    for (const score of [-1, 101, 50.5]) expect(WrittenReviewInput.safeParse({ ...review, score }).success).toBe(false);
  });
});

describe("exam participant names", () => {
  test("full name is preferred and username is the honest fallback", () => {
    expect(participantDisplayName({ full_name: "Ayse Naz Yilmaz", username: "aysenaz" })).toBe("Ayse Naz Yilmaz");
    expect(participantDisplayName({ full_name: null, username: "aysenaz" })).toBe("aysenaz");
    expect(participantDisplayName(null)).toBe("Adı belirtilmemiş");
  });
});

describe("exam participant directory", () => {
  test("pagination follows the filtered participant count", () => {
    expect(hasMoreExamParticipants(0, 24)).toBe(true);
    expect(hasMoreExamParticipants(1, 24)).toBe(false);
    expect(hasMoreExamParticipants(0, 0)).toBe(false);
  });
});
