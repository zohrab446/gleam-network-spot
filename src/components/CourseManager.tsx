import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, FileVideo, Pencil, Plus, ShieldCheck, Trash2, Upload, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { courseVideoPath, type ManagedCourse, type ManagedLesson } from "@/lib/courses";
import {
  addInstructor,
  deleteCourse,
  deleteCourseLesson,
  deleteCourseSection,
  listInstructors,
  listManagedCourses,
  removeInstructor,
  saveCourse,
  saveCourseLesson,
  saveCourseSection,
} from "@/lib/courses.functions";

const EMPTY_COURSE = {
  id: undefined as string | undefined,
  title: "",
  description: "",
  category: "",
  instructor_name: "",
  level: "beginner" as "beginner" | "intermediate" | "advanced",
  access: "free" as "free" | "pro",
  status: "draft" as "draft" | "published",
  accent: "indigo" as "indigo" | "blue" | "green" | "orange" | "purple",
};

const EMPTY_LESSON = { id: "", section_id: "", title: "", description: "", video_path: "", minutes: 10, position: 1 };
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

export function CourseManager() {
  const t = useT();
  const qc = useQueryClient();
  const { user } = useAuth();
  const listFn = useServerFn(listManagedCourses);
  const saveCourseFn = useServerFn(saveCourse);
  const deleteCourseFn = useServerFn(deleteCourse);
  const saveSectionFn = useServerFn(saveCourseSection);
  const deleteSectionFn = useServerFn(deleteCourseSection);
  const saveLessonFn = useServerFn(saveCourseLesson);
  const deleteLessonFn = useServerFn(deleteCourseLesson);
  const instructorsFn = useServerFn(listInstructors);
  const addInstructorFn = useServerFn(addInstructor);
  const removeInstructorFn = useServerFn(removeInstructor);
  const query = useQuery({ queryKey: ["managed-courses"], queryFn: () => listFn() });
  const instructorQuery = useQuery({ queryKey: ["instructors"], queryFn: () => instructorsFn(), enabled: Boolean(query.data?.admin) });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE);
  const [sectionTitle, setSectionTitle] = useState("");
  const [lessonForm, setLessonForm] = useState(EMPTY_LESSON);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [instructorEmail, setInstructorEmail] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const courses = query.data?.courses ?? [];
  const active = courses.find((course) => course.id === selectedId) ?? courses[0] ?? null;
  const lessonSection = active?.course_sections.find((section) => section.id === lessonForm.section_id) ?? active?.course_sections[0] ?? null;

  const refresh = () => qc.invalidateQueries({ queryKey: ["managed-courses"] });
  const courseMutation = useMutation({ mutationFn: saveCourseFn, onSuccess: refresh });
  const courseDeleteMutation = useMutation({ mutationFn: deleteCourseFn, onSuccess: refresh });
  const sectionMutation = useMutation({ mutationFn: saveSectionFn, onSuccess: refresh });
  const sectionDeleteMutation = useMutation({ mutationFn: deleteCourseSection, onSuccess: refresh });
  const lessonDeleteMutation = useMutation({ mutationFn: deleteLessonFn, onSuccess: refresh });
  const addInstructorMutation = useMutation({ mutationFn: addInstructorFn, onSuccess: () => qc.invalidateQueries({ queryKey: ["instructors"] }) });
  const removeInstructorMutation = useMutation({ mutationFn: removeInstructorFn, onSuccess: () => qc.invalidateQueries({ queryKey: ["instructors"] }) });
  const lessonMutation = useMutation({
    mutationFn: async (input: typeof EMPTY_LESSON & { file: File | null; course: ManagedCourse }) => {
      if (!user) throw new Error(t("Oturum bulunamadı.", "Session not found."));
      const id = input.id || crypto.randomUUID();
      let path = input.video_path;
      let uploaded = false;
      if (input.file) {
        if (input.file.type !== "video/mp4") throw new Error(t("Yalnızca MP4 video yükleyebilirsin.", "You can only upload MP4 videos."));
        if (input.file.size > MAX_VIDEO_BYTES) throw new Error(t("Video en fazla 500 MB olabilir.", "The video can be at most 500 MB."));
        path = courseVideoPath(user.id, input.course.id, id);
        const { error } = await supabase.storage.from("course-videos").upload(path, input.file, { contentType: "video/mp4", upsert: true });
        if (error) throw new Error(t("Video yüklenemedi. Bağlantını kontrol edip tekrar dene.", "The video could not be uploaded. Check your connection and try again."));
        uploaded = true;
      }
      if (!path) throw new Error(t("Bir MP4 video seç.", "Choose an MP4 video."));
      try {
        return await saveLessonFn({ data: { id, section_id: input.section_id, title: input.title, description: input.description, video_path: path, duration_seconds: Math.max(1, Math.round(input.minutes * 60)), position: input.position } });
      } catch (error) {
        if (uploaded && path !== input.video_path) await supabase.storage.from("course-videos").remove([path]);
        throw error;
      }
    },
    onSuccess: refresh,
  });

  function selectCourse(course: ManagedCourse) {
    setSelectedId(course.id);
    setLessonForm({ ...EMPTY_LESSON, section_id: course.course_sections[0]?.id ?? "", position: (course.course_sections[0]?.course_lessons.length ?? 0) + 1 });
    setVideoFile(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submitCourse(event: React.FormEvent) {
    event.preventDefault();
    try {
      const result = await courseMutation.mutateAsync({ data: courseForm });
      toast.success(courseForm.id ? t("Kurs güncellendi.", "Course updated.") : t("Kurs taslağı oluşturuldu.", "Course draft created."));
      setSelectedId(result.id);
      setCourseForm(EMPTY_COURSE);
    } catch (error) { toast.error(error instanceof Error ? error.message : t("Kurs kaydedilemedi.", "The course could not be saved.")); }
  }

  async function submitSection(event: React.FormEvent) {
    event.preventDefault();
    if (!active) return;
    try {
      await sectionMutation.mutateAsync({ data: { course_id: active.id, title: sectionTitle, position: active.course_sections.length + 1 } });
      setSectionTitle("");
      toast.success(t("Bölüm eklendi.", "Section added."));
    } catch (error) { toast.error(error instanceof Error ? error.message : t("Bölüm eklenemedi.", "The section could not be added.")); }
  }

  async function submitLesson(event: React.FormEvent) {
    event.preventDefault();
    if (!active || !lessonSection) return;
    try {
      await lessonMutation.mutateAsync({ ...lessonForm, section_id: lessonSection.id, position: lessonForm.position || lessonSection.course_lessons.length + 1, file: videoFile, course: active });
      if (lessonForm.video_path && videoFile) {
        const newPath = courseVideoPath(user!.id, active.id, lessonForm.id);
        if (newPath !== lessonForm.video_path) await supabase.storage.from("course-videos").remove([lessonForm.video_path]);
      }
      toast.success(t("Video dersi kaydedildi.", "Video lesson saved."));
      setLessonForm({ ...EMPTY_LESSON, section_id: lessonSection.id, position: lessonSection.course_lessons.length + (lessonForm.id ? 1 : 2) });
      setVideoFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (error) { toast.error(error instanceof Error ? error.message : t("Ders kaydedilemedi.", "The lesson could not be saved.")); }
  }

  function editLesson(lesson: ManagedLesson) {
    setLessonForm({ id: lesson.id, section_id: lesson.section_id, title: lesson.title, description: lesson.description, video_path: lesson.video_path, minutes: Math.max(1, Math.round(lesson.duration_seconds / 60)), position: lesson.position });
    setVideoFile(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  if (query.isLoading) return <p className="p-8 text-center text-sm text-muted-foreground">{t("Yükleniyor…", "Loading…")}</p>;
  if (!query.data?.allowed) return <section className="card-surface mx-auto max-w-md p-8 text-center"><ShieldCheck className="mx-auto size-8 text-muted-foreground" /><h1 className="mt-3 text-lg font-extrabold">{t("Eğitmen onayı gerekli", "Instructor approval required")}</h1><p className="mt-2 text-xs leading-5 text-muted-foreground">{t("Eğitim yayınlamak için admin tarafından verilen eğitmen yetkisi gerekiyor.", "Publishing courses requires instructor access granted by an admin.")}</p></section>;

  return <div className="space-y-6">
    <section className="cq-dashboard-hero cq-hero"><div className="relative z-10"><span className="rounded-full bg-hero-foreground/20 px-3 py-1 text-[10px] font-bold">{query.data.admin ? "Admin" : t("Onaylı Eğitmen", "Approved Instructor")}</span><h1 className="mt-3 text-3xl font-extrabold">{t("Eğitim Yönetimi", "Course Management")}</h1><p className="mt-2 max-w-2xl text-xs leading-5 text-hero-foreground/85">{t("Kursunu taslak olarak oluştur, bölümleri ve MP4 derslerini ekle, hazır olduğunda yayınla.", "Create a draft course, add sections and MP4 lessons, then publish it when ready.")}</p></div></section>

    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <form onSubmit={submitCourse} className="card-surface min-w-0 space-y-3 p-5"><h2 className="flex items-center gap-2 text-sm"><BookOpen className="size-4 text-primary" />{courseForm.id ? t("Kursu Düzenle", "Edit Course") : t("Yeni Kurs", "New Course")}</h2>
        <div><Label htmlFor="course-title">{t("Kurs başlığı", "Course title")}</Label><Input id="course-title" required minLength={3} value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} /></div>
        <div><Label htmlFor="course-description">{t("Açıklama", "Description")}</Label><Textarea id="course-description" rows={4} value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="course-category">{t("Kategori", "Category")}</Label><Input id="course-category" required value={courseForm.category} onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })} /></div>
          <div><Label htmlFor="course-instructor">{t("Eğitmen adı", "Instructor name")}</Label><Input id="course-instructor" required value={courseForm.instructor_name} onChange={(e) => setCourseForm({ ...courseForm, instructor_name: e.target.value })} /></div>
          <div><Label>{t("Seviye", "Level")}</Label><Select value={courseForm.level} onValueChange={(value) => setCourseForm({ ...courseForm, level: value as typeof courseForm.level })}><SelectTrigger aria-label={t("Seviye", "Level")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="beginner">{t("Başlangıç", "Beginner")}</SelectItem><SelectItem value="intermediate">{t("Orta", "Intermediate")}</SelectItem><SelectItem value="advanced">{t("İleri", "Advanced")}</SelectItem></SelectContent></Select></div>
          <div><Label>{t("Erişim", "Access")}</Label><Select value={courseForm.access} onValueChange={(value) => setCourseForm({ ...courseForm, access: value as typeof courseForm.access })}><SelectTrigger aria-label={t("Erişim", "Access")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="free">{t("Ücretsiz", "Free")}</SelectItem><SelectItem value="pro">Pro</SelectItem></SelectContent></Select></div>
          <div><Label>{t("Kapak rengi", "Cover color")}</Label><Select value={courseForm.accent} onValueChange={(value) => setCourseForm({ ...courseForm, accent: value as typeof courseForm.accent })}><SelectTrigger aria-label={t("Kapak rengi", "Cover color")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="indigo">Indigo</SelectItem><SelectItem value="blue">{t("Mavi", "Blue")}</SelectItem><SelectItem value="green">{t("Yeşil", "Green")}</SelectItem><SelectItem value="orange">{t("Turuncu", "Orange")}</SelectItem><SelectItem value="purple">{t("Mor", "Purple")}</SelectItem></SelectContent></Select></div>
        </div>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={courseForm.status === "published"} onChange={(e) => setCourseForm({ ...courseForm, status: e.target.checked ? "published" : "draft" })} />{t("Kurs yayında", "Course published")}</label>
        <div className="flex gap-2"><Button type="submit" disabled={courseMutation.isPending} className="flex-1">{courseMutation.isPending ? t("Kaydediliyor…", "Saving…") : courseForm.id ? t("Değişiklikleri Kaydet", "Save Changes") : t("Taslak Oluştur", "Create Draft")}</Button>{courseForm.id && <Button type="button" variant="outline" onClick={() => setCourseForm(EMPTY_COURSE)}>{t("Vazgeç", "Cancel")}</Button>}</div>
      </form>

      <section className="card-surface min-w-0 p-5"><h2 className="text-sm">{t("Kurslarım", "My courses")} ({courses.length})</h2>{!courses.length && <p className="py-8 text-center text-xs text-muted-foreground">{t("Henüz kurs oluşturmadın.", "You have not created a course yet.")}</p>}<ul className="mt-3 space-y-2">{courses.map((course) => <li key={course.id} className={`rounded-xl border p-3 ${active?.id === course.id ? "border-primary bg-primary-soft" : "border-border"}`}><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><button type="button" className="min-w-0 text-left" onClick={() => selectCourse(course)}><p className="truncate text-xs font-bold" data-no-translate>{course.title}</p><p className="mt-1 text-[10px] text-muted-foreground">{course.status === "published" ? t("Yayında", "Published") : t("Taslak", "Draft")} · {course.course_sections.reduce((sum, section) => sum + section.course_lessons.length, 0)} {t("ders", "lessons")}</p></button><div className="flex gap-1"><Button size="icon" variant="ghost" aria-label={t("Kursu düzenle", "Edit course")} onClick={() => setCourseForm({ id: course.id, title: course.title, description: course.description, category: course.category, instructor_name: course.instructor_name, level: course.level, access: course.access, status: course.status, accent: course.accent as typeof courseForm.accent })}><Pencil /></Button><Button size="icon" variant="ghost" aria-label={t("Kursu sil", "Delete course")} onClick={async () => { if (!confirm(t("Kurs, dersleri ve öğrenci ilerlemesiyle birlikte silinsin mi?", "Delete this course, its lessons and learner progress?"))) return; try { await courseDeleteMutation.mutateAsync({ data: { id: course.id } }); if (selectedId === course.id) setSelectedId(null); toast.success(t("Kurs silindi.", "Course deleted.")); } catch (error) { toast.error(error instanceof Error ? error.message : t("Silinemedi.", "Could not delete.")); } }}><Trash2 /></Button></div></div></li>)}</ul></section>
    </div>

    {active && <section className="card-surface min-w-0 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm" data-no-translate>{active.title}</h2><p className="mt-1 text-[10px] text-muted-foreground">{t("Bölüm ve video dersleri", "Sections and video lessons")}</p></div><span className="rounded-full bg-secondary px-3 py-1 text-[10px] font-bold">{active.status === "published" ? t("Yayında", "Published") : t("Taslak", "Draft")}</span></div>
      <form onSubmit={submitSection} className="mt-4 flex flex-col gap-2 rounded-xl bg-muted p-3 sm:flex-row sm:items-end"><div className="flex-1"><Label htmlFor="section-title">{t("Yeni bölüm adı", "New section title")}</Label><Input id="section-title" required minLength={2} value={sectionTitle} onChange={(e) => setSectionTitle(e.target.value)} /></div><Button type="submit" disabled={sectionMutation.isPending}><Plus />{t("Bölüm Ekle", "Add Section")}</Button></form>
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><div className="space-y-3">{active.course_sections.map((section) => <article key={section.id} className="rounded-xl border border-border p-3"><div className="flex items-center justify-between gap-2"><h3 className="text-xs font-bold" data-no-translate>{section.position}. {section.title}</h3><Button size="icon" variant="ghost" aria-label={t("Bölümü sil", "Delete section")} onClick={async () => { if (!confirm(t("Bölüm ve içindeki dersler silinsin mi?", "Delete this section and its lessons?"))) return; try { await sectionDeleteMutation.mutateAsync({ data: { id: section.id } }); toast.success(t("Bölüm silindi.", "Section deleted.")); } catch (error) { toast.error(error instanceof Error ? error.message : t("Silinemedi.", "Could not delete.")); } }}><Trash2 /></Button></div><ul className="mt-2 space-y-1">{section.course_lessons.map((lesson) => <li key={lesson.id} className="flex items-center gap-2 rounded-lg bg-muted p-2"><FileVideo className="size-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold" data-no-translate>{lesson.title}</p><p className="text-[9px] text-muted-foreground">{Math.round(lesson.duration_seconds / 60)} {t("dakika", "minutes")}</p></div><Button size="icon" variant="ghost" aria-label={t("Dersi düzenle", "Edit lesson")} onClick={() => editLesson(lesson)}><Pencil /></Button><Button size="icon" variant="ghost" aria-label={t("Dersi sil", "Delete lesson")} onClick={async () => { if (!confirm(t("Video dersi silinsin mi?", "Delete this video lesson?"))) return; try { await lessonDeleteMutation.mutateAsync({ data: { id: lesson.id } }); toast.success(t("Ders silindi.", "Lesson deleted.")); } catch (error) { toast.error(error instanceof Error ? error.message : t("Silinemedi.", "Could not delete.")); } }}><Trash2 /></Button></li>)}</ul>{!section.course_lessons.length && <p className="mt-2 text-[10px] text-muted-foreground">{t("Bu bölümde henüz ders yok.", "No lessons in this section yet.")}</p>}</article>)}</div>
        <form onSubmit={submitLesson} className="min-w-0 space-y-3 rounded-xl bg-muted p-4"><h3 className="flex items-center gap-2 text-xs font-bold"><Upload className="size-4 text-primary" />{lessonForm.id ? t("Video Dersini Düzenle", "Edit Video Lesson") : t("Video Dersi Ekle", "Add Video Lesson")}</h3>
          <div><Label>{t("Bölüm", "Section")}</Label><Select value={lessonSection?.id ?? ""} onValueChange={(value) => { const section = active.course_sections.find((item) => item.id === value); setLessonForm({ ...lessonForm, id: "", video_path: "", section_id: value, position: (section?.course_lessons.length ?? 0) + 1 }); }}><SelectTrigger aria-label={t("Bölüm", "Section")}><SelectValue placeholder={t("Önce bölüm ekle", "Add a section first")} /></SelectTrigger><SelectContent>{active.course_sections.map((section) => <SelectItem key={section.id} value={section.id}>{section.title}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="lesson-title">{t("Ders başlığı", "Lesson title")}</Label><Input id="lesson-title" required minLength={2} value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} /></div>
          <div><Label htmlFor="lesson-description">{t("Kısa açıklama", "Short description")}</Label><Textarea id="lesson-description" rows={3} value={lessonForm.description} onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })} /></div>
          <div><Label htmlFor="lesson-minutes">{t("Süre (dakika)", "Duration (minutes)")}</Label><Input id="lesson-minutes" type="number" min={1} max={1440} required value={lessonForm.minutes} onChange={(e) => setLessonForm({ ...lessonForm, minutes: Number(e.target.value) })} /></div>
          <div><Label htmlFor="lesson-video">{t("MP4 video", "MP4 video")}</Label><Input ref={fileRef} id="lesson-video" type="file" accept="video/mp4,.mp4" required={!lessonForm.video_path} onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)} /><p className="mt-1 text-[10px] text-muted-foreground">{lessonForm.video_path ? t("Mevcut videoyu korumak için dosya seçme. En fazla 500 MB.", "Leave the file empty to keep the current video. Up to 500 MB.") : t("Yalnızca MP4, en fazla 500 MB.", "MP4 only, up to 500 MB.")}</p></div>
          <div className="flex gap-2"><Button type="submit" className="flex-1" disabled={!lessonSection || lessonMutation.isPending}>{lessonMutation.isPending ? t("Video yükleniyor…", "Uploading video…") : lessonForm.id ? t("Dersi Kaydet", "Save Lesson") : t("Dersi Yükle", "Upload Lesson")}</Button>{lessonForm.id && <Button type="button" variant="outline" onClick={() => { setLessonForm({ ...EMPTY_LESSON, section_id: lessonSection?.id ?? "", position: (lessonSection?.course_lessons.length ?? 0) + 1 }); setVideoFile(null); if (fileRef.current) fileRef.current.value = ""; }}>{t("Vazgeç", "Cancel")}</Button>}</div>
        </form>
      </div>
    </section>}

    {query.data.admin && <section className="card-surface p-5"><h2 className="flex items-center gap-2 text-sm"><UserCheck className="size-4 text-primary" />{t("Eğitmen Onayları", "Instructor Approvals")}</h2><p className="mt-1 text-xs text-muted-foreground">{t("Kayıtlı kullanıcıya e-posta adresiyle eğitmen yetkisi ver.", "Grant instructor access to a registered user by email.")}</p><form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={async (event) => { event.preventDefault(); try { await addInstructorMutation.mutateAsync({ data: { email: instructorEmail } }); setInstructorEmail(""); toast.success(t("Eğitmen yetkisi verildi.", "Instructor access granted.")); } catch (error) { toast.error(error instanceof Error ? error.message : t("Yetki verilemedi.", "Could not grant access.")); } }}><Input type="email" required aria-label={t("Eğitmen e-postası", "Instructor email")} placeholder={t("kullanici@ornek.com", "user@example.com")} value={instructorEmail} onChange={(e) => setInstructorEmail(e.target.value)} /><Button type="submit" disabled={addInstructorMutation.isPending}>{t("Eğitmen Yap", "Make Instructor")}</Button></form><ul className="mt-4 space-y-2">{(instructorQuery.data ?? []).map((instructor) => <li key={instructor.id} className="flex items-center gap-3 rounded-xl border border-border p-3"><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold" data-no-translate>{instructor.username}</p><p className="truncate text-[10px] text-muted-foreground" data-no-translate>{instructor.email}</p></div><Button size="sm" variant="outline" onClick={async () => { try { await removeInstructorMutation.mutateAsync({ data: { userId: instructor.id } }); toast.success(t("Eğitmen yetkisi kaldırıldı.", "Instructor access removed.")); } catch (error) { toast.error(error instanceof Error ? error.message : t("Yetki kaldırılamadı.", "Could not remove access.")); } }}>{t("Yetkiyi Kaldır", "Remove Access")}</Button></li>)}</ul></section>}
  </div>;
}
