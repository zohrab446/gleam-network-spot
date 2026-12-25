import { queryOptions } from "@tanstack/react-query";
import { listInstructorExams, listInstructorExamResults } from "./instructor-exams.functions";
export const instructorExamsOptions = (managed = false, page = 0) => queryOptions({ queryKey: ["instructor-exams", managed, page], queryFn: () => listInstructorExams({ data: { managed, page } }) });
export const instructorResultsOptions = (page = 0) => queryOptions({ queryKey: ["instructor-results", page], queryFn: () => listInstructorExamResults({ data: { page } }) });
