import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getExamData, submitAppliedExam, submitExamAttempt } from "@/lib/exams.functions";

export const examOptions = queryOptions({ queryKey: ["exams"], queryFn: () => getExamData() });

export function useExams() {
  const query = useSuspenseQuery(examOptions);
  const client = useQueryClient();
  const attemptFn = useServerFn(submitExamAttempt);
  const submissionFn = useServerFn(submitAppliedExam);
  const invalidate = () => client.invalidateQueries({ queryKey: ["exams"] });
  const attempt = useMutation({ mutationFn: (answers: (number | null)[]) => attemptFn({ data: { answers } }), onSuccess: invalidate });
  const submission = useMutation({ mutationFn: (input: { examId: "personal-blog" | "rest-api" | "sales-analysis"; githubUrl: string }) => submissionFn({ data: input }), onSuccess: invalidate });
  return { ...query, attempt, submission };
}
