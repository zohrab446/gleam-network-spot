import { describe, expect, test } from "vitest";
import { PYTHON_QUIZ, scorePythonQuiz } from "./exams";

describe("server-side exam scoring", () => {
  test("all canonical correct answers score 100", () => {
    expect(scorePythonQuiz(PYTHON_QUIZ.map((question) => question.answer))).toEqual({ correct: 8, score: 100 });
  });

  test("unanswered and incorrect answers earn no points", () => {
    const answers = PYTHON_QUIZ.map((question, index) => index < 4 ? question.answer : null);
    expect(scorePythonQuiz(answers)).toEqual({ correct: 4, score: 50 });
    expect(scorePythonQuiz(Array(PYTHON_QUIZ.length).fill(0))).toEqual({ correct: 1, score: 13 });
  });
});
