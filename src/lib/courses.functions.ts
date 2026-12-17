import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { humanAction } from "./turnstile-middleware";
import { courseProgress, type CourseDetail, type CourseRecord, type CourseSummary, type ManagedCourse } from "./courses";

const CourseInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(4000).default(""),
  category: z.string().trim().min(2).max(60),
  instructor_name: z.string().trim().min(2).max(100),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  access: z.enum(["free", "pro"]),
  status: z.enum(["draft", "published"]),
  accent: z.enum(["indigo", "blue", "green", "orange", "purple"]),
});

const SectionInput = z.object({
  id: z.string().uuid().optional(),
  course_id: z.string().uuid(),
  title: z.string().trim().min(2).max(140),
  position: z.number().int().min(1).max(1000),
});

const LessonInput = z.object({
  id: z.string().uuid(),
  section_id: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(3000).default(""),
  video_path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.mp4$/),
  duration_seconds: z.number().int().min(1).max(86400),
  position: z.number().int().min(1).max(1000),
});

type Ctx = { supabase: any; userId: string };

async function role(context: Ctx, value: "admin" | "egitmen") {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: value });
  if (error) throw new Error("Yetki kontrolü yapılamadı.");
  return data === true;
}

async function assertAdmin(context: Ctx) {
  if (!(await role(context, "admin"))) throw new Error("Bu işlem için admin yetkisi gerekiyor.");
}

async function assertInstructor(context: Ctx, courseId?: string) {
  const admin = await role(context, "admin");
  const instructor = await role(context, "egitmen");
  if (!admin && !instructor) throw new Error("Eğitim yayınlamak için onaylı eğitmen yetkisi gerekiyor.");
  if (courseId && !admin) {
    const { data, error } = await context.supabase.from("courses").select("owner_id").eq("id", courseId).maybeSingle();
    if (error || !data || data.owner_id !== context.userId) throw new Error("Yalnızca kendi eğitimlerini yönetebilirsin.");
  }
  return { admin };
}

async function isPro(context: Ctx) {
  const { data } = await context.supabase.from("profiles").select("is_pro,pro_expires_at").eq("id", context.userId).maybeSingle();
  return Boolean(data?.is_pro && (!data.pro_expires_at || new Date(data.pro_expires_at).getTime() > Date.now()));
}

async function adminClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function courseHasLessons(supabase: any, courseId: string) {
  const { data: sections } = await supabase.from("course_sections").select("id").eq("course_id", courseId);
  const ids = (sections ?? []).map((section: { id: string }) => section.id);
  if (!ids.length) return false;
  const { count } = await supabase.from("course_lessons").select("id", { count: "exact", head: true }).in("section_id", ids);
  return (count ?? 0) > 0;
}

async function lessonCourse(context: Ctx, lessonId: string) {
  const { data: lesson, error } = await context.supabase.from("course_lessons").select("*").eq("id", lessonId).maybeSingle();
  if (error || !lesson) throw new Error("Ders bulunamadı.");
  const { data: section } = await context.supabase.from("course_sections").select("*").eq("id", lesson.section_id).maybeSingle();
  if (!section) throw new Error("Ders bölümü bulunamadı.");
  const { data: course } = await context.supabase.from("courses").select("*").eq("id", section.course_id).maybeSingle();
  if (!course) throw new Error("Kurs bulunamadı.");
  return { lesson, section, course: course as CourseRecord };
}

async function canWatch(context: Ctx, course: CourseRecord) {
  const { data: manager } = await context.supabase.rpc("can_manage_course", { p_course: course.id });
  if (manager === true) return { allowed: true, manager: true, pro: true };
  if (course.status !== "published") return { allowed: false, manager: false, pro: false };
  const pro = await isPro(context);
  if (course.access === "pro" && !pro) return { allowed: false, manager: false, pro };
  const { data: enrollment } = await context.supabase.from("course_enrollments").select("course_id").eq("course_id", course.id).maybeSingle();
  return { allowed: Boolean(enrollment), manager: false, pro };
}

export const listCourseCatalog = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase
    .from("courses")
    .select("*,course_sections(id,course_lessons(id,duration_seconds))")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("Kurslar yüklenemedi.");
  const { data: enrollments } = await context.supabase.from("course_enrollments").select("course_id");
  const { data: completed } = await context.supabase.from("course_lesson_progress").select("lesson_id").limit(5000);
  const enrolled = new Set((enrollments ?? []).map((row: { course_id: string }) => row.course_id));
  const done = new Set((completed ?? []).map((row: { lesson_id: string }) => row.lesson_id));
  return (data ?? []).map((course: any): CourseSummary => {
    const lessons = (course.course_sections ?? []).flatMap((section: any) => section.course_lessons ?? []);
    const completedLessons = lessons.filter((lesson: { id: string }) => done.has(lesson.id)).length;
    const { course_sections: _sections, ...record } = course;
    return {
      ...record,
      lessonCount: lessons.length,
      durationSeconds: lessons.reduce((sum: number, lesson: { duration_seconds: number }) => sum + lesson.duration_seconds, 0),
      enrolled: enrolled.has(course.id),
      completedLessons,
      progressPercent: courseProgress(completedLessons, lessons.length),
    };
  });
});

export const listManagedCourses = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  let allowed = false;
  let admin = false;
  try {
    admin = (await assertInstructor(context)).admin;
    allowed = true;
  } catch { /* The manager renders an honest access state. */ }
  if (!allowed) return { allowed, admin, courses: [] as ManagedCourse[] };
  let query = context.supabase.from("courses").select("*,course_sections(*,course_lessons(*))").order("updated_at", { ascending: false }).limit(200);
  if (!admin) query = query.eq("owner_id", context.userId);
  const { data, error } = await query;
  if (error) throw new Error("Eğitimler yüklenemedi.");
  const courses = (data ?? []).map((course: any) => ({
    ...course,
    course_sections: (course.course_sections ?? []).sort((a: any, b: any) => a.position - b.position).map((section: any) => ({
      ...section,
      course_lessons: (section.course_lessons ?? []).sort((a: any, b: any) => a.position - b.position),
    })),
  })) as ManagedCourse[];
  return { allowed, admin, courses };
});

export const saveCourse = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => CourseInput.parse(input)).handler(async ({ data, context }) => {
  await assertInstructor(context, data.id);
  const supabase = await adminClient();
  if (data.status === "published") {
    if (!data.id || !(await courseHasLessons(supabase, data.id))) throw new Error("Yayınlamadan önce en az bir video dersi ekle.");
  }
  const { id, ...values } = data;
  if (id) {
    const { error } = await supabase.from("courses").update(values).eq("id", id);
    if (error) throw new Error("Kurs güncellenemedi.");
    return { id };
  }
  const { data: created, error } = await supabase.from("courses").insert({ ...values, owner_id: context.userId }).select("id").single();
  if (error) throw new Error("Kurs oluşturulamadı.");
  return { id: created.id as string };
});

export const deleteCourse = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  await assertInstructor(context, data.id);
  const supabase = await adminClient();
  const { data: sections } = await supabase.from("course_sections").select("id").eq("course_id", data.id);
  const ids = (sections ?? []).map((section: { id: string }) => section.id);
  const { data: lessons } = ids.length ? await supabase.from("course_lessons").select("video_path").in("section_id", ids) : { data: [] };
  const { error } = await supabase.from("courses").delete().eq("id", data.id);
  if (error) throw new Error("Kurs silinemedi.");
  const paths = (lessons ?? []).map((lesson: { video_path: string }) => lesson.video_path);
  if (paths.length) await supabase.storage.from("course-videos").remove(paths);
  return { ok: true };
});

export const saveCourseSection = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => SectionInput.parse(input)).handler(async ({ data, context }) => {
  await assertInstructor(context, data.course_id);
  const supabase = await adminClient();
  if (data.id) {
    const { data: existing } = await supabase.from("course_sections").select("course_id").eq("id", data.id).maybeSingle();
    if (!existing || existing.course_id !== data.course_id) throw new Error("Bölüm bu kursa ait değil.");
    const { error } = await supabase.from("course_sections").update({ title: data.title, position: data.position }).eq("id", data.id);
    if (error) throw new Error("Bölüm güncellenemedi.");
    return { id: data.id };
  }
  const { data: created, error } = await supabase.from("course_sections").insert({ course_id: data.course_id, title: data.title, position: data.position }).select("id").single();
  if (error) throw new Error("Bölüm eklenemedi.");
  return { id: created.id as string };
});

export const deleteCourseSection = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  const supabase = await adminClient();
  const { data: section } = await supabase.from("course_sections").select("course_id").eq("id", data.id).maybeSingle();
  if (!section) throw new Error("Bölüm bulunamadı.");
  await assertInstructor(context, section.course_id);
  const { data: lessons } = await supabase.from("course_lessons").select("video_path").eq("section_id", data.id);
  const { error } = await supabase.from("course_sections").delete().eq("id", data.id);
  if (error) throw new Error("Bölüm silinemedi.");
  const paths = (lessons ?? []).map((lesson: { video_path: string }) => lesson.video_path);
  if (paths.length) await supabase.storage.from("course-videos").remove(paths);
  return { ok: true };
});

export const saveCourseLesson = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => LessonInput.parse(input)).handler(async ({ data, context }) => {
  const supabase = await adminClient();
  const { data: section } = await supabase.from("course_sections").select("course_id").eq("id", data.section_id).maybeSingle();
  if (!section) throw new Error("Bölüm bulunamadı.");
  await assertInstructor(context, section.course_id);
  const { data: existing } = await supabase.from("course_lessons").select("video_path,section_id").eq("id", data.id).maybeSingle();
  if (existing) {
    const { data: oldSection } = await supabase.from("course_sections").select("course_id").eq("id", existing.section_id).maybeSingle();
    if (!oldSection || oldSection.course_id !== section.course_id) throw new Error("Ders başka bir kursa ait.");
  }
  const [ownerId, courseId, lessonFile] = data.video_path.split("/");
  if (courseId !== section.course_id || lessonFile !== `${data.id}.mp4`) throw new Error("Video yolu kurs veya dersle eşleşmiyor.");
  if (!existing || existing.video_path !== data.video_path) {
    if (ownerId !== context.userId) throw new Error("Video yalnızca kendi yüklemenden seçilebilir.");
  }
  const values = { section_id: data.section_id, title: data.title, description: data.description, video_path: data.video_path, duration_seconds: data.duration_seconds, position: data.position };
  const { error } = existing
    ? await supabase.from("course_lessons").update(values).eq("id", data.id)
    : await supabase.from("course_lessons").insert({ id: data.id, ...values });
  if (error) throw new Error("Video dersi kaydedilemedi.");
  return { id: data.id };
});

export const deleteCourseLesson = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  const supabase = await adminClient();
  const { data: lesson } = await supabase.from("course_lessons").select("section_id,video_path").eq("id", data.id).maybeSingle();
  if (!lesson) throw new Error("Ders bulunamadı.");
  const { data: section } = await supabase.from("course_sections").select("course_id").eq("id", lesson.section_id).maybeSingle();
  if (!section) throw new Error("Bölüm bulunamadı.");
  await assertInstructor(context, section.course_id);
  const { error } = await supabase.from("course_lessons").delete().eq("id", data.id);
  if (error) throw new Error("Ders silinemedi.");
  await supabase.storage.from("course-videos").remove([lesson.video_path]);
  return { ok: true };
});

export const getCourse = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ courseId: z.string().uuid() }).parse(input)).handler(async ({ data, context }): Promise<CourseDetail> => {
  const { data: course, error } = await context.supabase.from("courses").select("*").eq("id", data.courseId).maybeSingle();
  if (error || !course) throw new Error("Kurs bulunamadı veya erişimin yok.");
  const { data: sections } = await context.supabase.from("course_sections").select("*").eq("course_id", course.id).order("position").order("created_at");
  const sectionIds = (sections ?? []).map((section: { id: string }) => section.id);
  const { data: lessons } = sectionIds.length ? await context.supabase.from("course_lessons").select("id,section_id,title,description,duration_seconds,position").in("section_id", sectionIds).order("position").order("created_at") : { data: [] };
  const { data: enrollment } = await context.supabase.from("course_enrollments").select("course_id").eq("course_id", course.id).maybeSingle();
  const lessonIds = (lessons ?? []).map((lesson: { id: string }) => lesson.id);
  const { data: completed } = lessonIds.length ? await context.supabase.from("course_lesson_progress").select("lesson_id").in("lesson_id", lessonIds) : { data: [] };
  const access = await canWatch(context, course as CourseRecord);
  return {
    course: course as CourseRecord,
    sections: (sections ?? []).map((section: any) => ({ ...section, lessons: (lessons ?? []).filter((lesson: any) => lesson.section_id === section.id) })),
    enrolled: Boolean(enrollment),
    completedLessonIds: (completed ?? []).map((row: { lesson_id: string }) => row.lesson_id),
    canWatch: access.allowed,
    hasPro: access.pro,
    isManager: access.manager,
  };
});

export const getCourseLessonVideo = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ lessonId: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  const { lesson, course } = await lessonCourse(context, data.lessonId);
  const access = await canWatch(context, course);
  if (!access.allowed) throw new Error("Bu videoyu izlemek için önce kursa kaydol ve erişim koşullarını karşıla.");
  const supabase = await adminClient();
  const { data: signed, error } = await supabase.storage.from("course-videos").createSignedUrl(lesson.video_path, 3600);
  if (error || !signed?.signedUrl) throw new Error("Video şu anda açılamıyor.");
  return { url: signed.signedUrl, expiresIn: 3600 };
});

export const enrollCourse = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth, humanAction("course_enroll")]).inputValidator((input: unknown) => z.object({ courseId: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  const { data: course } = await context.supabase.from("courses").select("id,access,status").eq("id", data.courseId).maybeSingle();
  if (!course || course.status !== "published") throw new Error("Bu kurs kayda açık değil.");
  if (course.access === "pro" && !(await isPro(context))) throw new Error("Bu kurs için Pro üyelik gerekiyor.");
  const supabase = await adminClient();
  const { error } = await supabase.from("course_enrollments").upsert({ user_id: context.userId, course_id: data.courseId }, { onConflict: "user_id,course_id", ignoreDuplicates: true });
  if (error) throw new Error("Kurs kaydı oluşturulamadı.");
  return { ok: true };
});

export const completeCourseLesson = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth, humanAction("course_complete")]).inputValidator((input: unknown) => z.object({ lessonId: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  const { lesson, course } = await lessonCourse(context, data.lessonId);
  const access = await canWatch(context, course);
  if (!access.allowed) throw new Error("Dersi tamamlamak için önce kursa kaydol.");
  const supabase = await adminClient();
  const { error } = await supabase.from("course_lesson_progress").upsert({ user_id: context.userId, lesson_id: lesson.id }, { onConflict: "user_id,lesson_id", ignoreDuplicates: true });
  if (error) throw new Error("İlerleme kaydedilemedi.");
  return { ok: true };
});

export const listInstructors = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await assertAdmin(context);
  const supabase = await adminClient();
  const { data: roles } = await supabase.from("user_roles").select("user_id").eq("role", "egitmen").limit(500);
  const ids = (roles ?? []).map((row: { user_id: string }) => row.user_id);
  if (!ids.length) return [];
  const { data: profiles } = await supabase.from("profiles").select("id,email,username").in("id", ids);
  return (profiles ?? []).map((profile: any) => ({ id: profile.id, email: profile.email ?? "", username: profile.username ?? "Eğitmen" }));
});

export const addInstructor = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ email: z.string().trim().email().max(320) }).parse(input)).handler(async ({ data, context }) => {
  await assertAdmin(context);
  const supabase = await adminClient();
  const { data: profile } = await supabase.from("profiles").select("id,email,username").ilike("email", data.email).maybeSingle();
  if (!profile) throw new Error("Bu e-postayla kayıtlı bir kullanıcı bulunamadı.");
  const { error } = await supabase.from("user_roles").upsert({ user_id: profile.id, role: "egitmen" }, { onConflict: "user_id,role", ignoreDuplicates: true });
  if (error) throw new Error("Eğitmen yetkisi verilemedi.");
  return { id: profile.id, email: profile.email ?? data.email, username: profile.username ?? "Eğitmen" };
});

export const removeInstructor = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  await assertAdmin(context);
  const supabase = await adminClient();
  const { error } = await supabase.from("user_roles").delete().eq("user_id", data.userId).eq("role", "egitmen");
  if (error) throw new Error("Eğitmen yetkisi kaldırılamadı.");
  return { ok: true };
});
