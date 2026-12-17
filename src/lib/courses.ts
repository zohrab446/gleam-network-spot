export type CourseLevel = "beginner" | "intermediate" | "advanced";
export type CourseAccess = "free" | "pro";
export type CourseStatus = "draft" | "published";

export type CourseRecord = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: string;
  instructor_name: string;
  level: CourseLevel;
  access: CourseAccess;
  status: CourseStatus;
  accent: string;
  created_at: string;
  updated_at: string;
};

export type ManagedLesson = {
  id: string;
  section_id: string;
  title: string;
  description: string;
  video_path: string;
  duration_seconds: number;
  position: number;
};

export type ManagedSection = {
  id: string;
  course_id: string;
  title: string;
  position: number;
  course_lessons: ManagedLesson[];
};

export type ManagedCourse = CourseRecord & { course_sections: ManagedSection[] };

export type CourseSummary = CourseRecord & {
  lessonCount: number;
  durationSeconds: number;
  enrolled: boolean;
  completedLessons: number;
  progressPercent: number;
};

export type CourseLesson = {
  id: string;
  section_id: string;
  title: string;
  description: string;
  duration_seconds: number;
  position: number;
};

export type CourseDetail = {
  course: CourseRecord;
  sections: Array<{
    id: string;
    course_id: string;
    title: string;
    position: number;
    lessons: CourseLesson[];
  }>;
  enrolled: boolean;
  completedLessonIds: string[];
  canWatch: boolean;
  hasPro: boolean;
  isManager: boolean;
};

export function courseProgress(completed: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((Math.max(0, completed) / total) * 100));
}

export function formatDuration(totalSeconds: number, english = false) {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours > 0) return `${hours}${english ? "h" : "s"} ${minutes}${english ? "min" : "dk"}`;
  return `${Math.max(1, minutes)}${english ? "min" : "dk"}`;
}

export function courseVideoPath(userId: string, courseId: string, lessonId: string) {
  return `${userId}/${courseId}/${lessonId}.mp4`;
}
