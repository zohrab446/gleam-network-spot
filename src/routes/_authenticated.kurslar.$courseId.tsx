import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, Clock3, Crown, LoaderCircle, Lock, Play, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { completeCourseLesson, enrollCourse, getCourse, getCourseLessonVideo } from "@/lib/courses.functions";
import { courseProgress, formatDuration } from "@/lib/courses";
import { useLanguage, useT } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/kurslar/$courseId")({
  validateSearch: (search: Record<string, unknown>): { lesson?: string } => typeof search["lesson"] === "string" ? { lesson: search["lesson"] } : {},
  head: () => ({ meta: [
    { title: "Kurs — CodeQuest" },
    { name: "description", content: "CodeQuest video kursunu izle ve ders ilerlemeni kaydet." },
    { name: "robots", content: "noindex" },
  ] }),
  component: CourseDetailPage,
});

function CourseDetailPage() {
  const t = useT();
  const language = useLanguage();
  const { courseId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const qc = useQueryClient();
  const getFn = useServerFn(getCourse);
  const videoFn = useServerFn(getCourseLessonVideo);
  const enrollFn = useServerFn(enrollCourse);
  const completeFn = useServerFn(completeCourseLesson);
  const query = useQuery({ queryKey: ["course", courseId], queryFn: () => getFn({ data: { courseId } }) });
  const detail = query.data;
  const lessons = detail?.sections.flatMap((section) => section.lessons) ?? [];
  const selected = lessons.find((lesson) => lesson.id === search.lesson) ?? lessons.find((lesson) => !detail?.completedLessonIds.includes(lesson.id)) ?? lessons[0];
  const selectedIndex = selected ? lessons.findIndex((lesson) => lesson.id === selected.id) : -1;
  const videoQuery = useQuery({
    queryKey: ["course-video", selected?.id],
    enabled: Boolean(selected && detail?.canWatch),
    queryFn: () => videoFn({ data: { lessonId: selected!.id } }),
    staleTime: 30 * 60 * 1000,
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["course", courseId] }); qc.invalidateQueries({ queryKey: ["course-catalog"] }); };
  const enrollMutation = useMutation({ mutationFn: enrollFn, onSuccess: refresh });
  const completeMutation = useMutation({ mutationFn: completeFn, onSuccess: refresh });
  const completed = detail?.completedLessonIds.length ?? 0;
  const progress = courseProgress(completed, lessons.length);
  const selectLesson = (lessonId: string) => navigate({ search: (prev) => ({ ...prev, lesson: lessonId }) });

  if (query.isLoading) return <AppShell dashboard><div className="flex min-h-80 items-center justify-center"><LoaderCircle className="size-8 animate-spin text-primary" /></div></AppShell>;
  if (query.isError || !detail) return <AppShell dashboard><section className="card-surface mx-auto max-w-md p-8 text-center"><BookOpen className="mx-auto size-9 text-muted-foreground" /><h1 className="mt-3 text-lg">{t("Kurs açılamadı", "The course could not be opened")}</h1><p className="mt-2 text-xs text-muted-foreground">{query.error instanceof Error ? query.error.message : t("Kurs bulunamadı.", "Course not found.")}</p><Button asChild className="mt-4"><Link to="/kurslar">{t("Kurslara dön", "Back to courses")}</Link></Button></section></AppShell>;

  async function enroll() {
    try { await enrollMutation.mutateAsync({ data: { courseId } }); toast.success(t("Kursa kaydoldun. İyi dersler!", "You are enrolled. Enjoy the course!")); }
    catch (error) { toast.error(error instanceof Error ? error.message : t("Kayıt oluşturulamadı.", "Enrollment failed.")); }
  }

  async function complete() {
    if (!selected) return;
    try {
      await completeMutation.mutateAsync({ data: { lessonId: selected.id } });
      toast.success(t("Ders tamamlandı olarak kaydedildi.", "Lesson marked as complete."));
      const next = lessons[selectedIndex + 1];
      if (next) selectLesson(next.id);
    } catch (error) { toast.error(error instanceof Error ? error.message : t("İlerleme kaydedilemedi.", "Progress could not be saved.")); }
  }

  const level = detail.course.level === "beginner" ? t("Başlangıç", "Beginner") : detail.course.level === "intermediate" ? t("Orta", "Intermediate") : t("İleri", "Advanced");
  return <AppShell dashboard><div className="space-y-5">
    <div className="flex items-center gap-2 text-xs text-muted-foreground"><Link to="/kurslar" className="hover:text-primary">{t("Kurslar", "Courses")}</Link><span>/</span><span className="truncate" data-no-translate>{detail.course.title}</span></div>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.75fr)]"><main className="min-w-0 space-y-4">
      <section className="overflow-hidden rounded-2xl bg-foreground text-background"><div className="relative aspect-video bg-foreground">{detail.canWatch && selected ? videoQuery.isLoading ? <div className="flex size-full items-center justify-center"><LoaderCircle className="size-8 animate-spin" /></div> : videoQuery.isError ? <div className="flex size-full flex-col items-center justify-center p-6 text-center"><Lock className="size-8" /><p className="mt-3 text-xs">{videoQuery.error instanceof Error ? videoQuery.error.message : t("Video açılamadı.", "The video could not be opened.")}</p><Button variant="secondary" size="sm" className="mt-4" onClick={() => videoQuery.refetch()}>{t("Tekrar dene", "Try again")}</Button></div> : <video key={selected.id} className="size-full" controls preload="none" src={videoQuery.data?.url}>{t("Tarayıcın video oynatmayı desteklemiyor.", "Your browser does not support video playback.")}</video> : <div className="flex size-full flex-col items-center justify-center p-6 text-center"><Lock className="size-10 text-background/70" /><h2 className="mt-4 text-lg font-bold">{detail.course.access === "pro" && !detail.hasPro ? t("Bu kurs Pro üyelere özel", "This course is for Pro members") : t("İzlemek için kursa katıl", "Enroll to start watching")}</h2><p className="mt-2 max-w-md text-xs leading-5 text-background/70">{detail.course.access === "pro" && !detail.hasPro ? t("Pro üyeliğini başlatarak bu kurstaki video derslerine erişebilirsin.", "Start Pro membership to access this course's video lessons.") : t("Ücretsiz kaydını oluştur; ilerlemen hesabına kaydedilsin.", "Create your free enrollment and save your progress to your account.")}</p>{detail.course.access === "pro" && !detail.hasPro ? <Button asChild variant="secondary" className="mt-5"><Link to="/pro"><Crown />{t("Pro'ya Geç", "Go Pro")}</Link></Button> : <Button variant="secondary" className="mt-5" disabled={enrollMutation.isPending} onClick={enroll}>{enrollMutation.isPending ? t("Kaydediliyor…", "Enrolling…") : t("Kursa Başla", "Start Course")}<Play /></Button>}</div>}</div>{selected && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-background/15 px-4 py-3 text-[10px]"><span data-no-translate>{selected.title}</span><span>{formatDuration(selected.duration_seconds, language === "en")}</span></div>}</section>

      {selected && <section><p className="text-[10px] font-bold uppercase tracking-wider text-primary">{t("Video dersi", "Video lesson")}</p><div className="mt-1 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold" data-no-translate>{selected.title}</h1><div className="flex gap-2"><Button variant="outline" size="sm" disabled={selectedIndex <= 0} onClick={() => { const previous = lessons[selectedIndex - 1]; if (previous) selectLesson(previous.id); }}><ArrowLeft />{t("Önceki", "Previous")}</Button><Button size="sm" disabled={!detail.canWatch || completeMutation.isPending || detail.completedLessonIds.includes(selected.id)} onClick={complete}>{detail.completedLessonIds.includes(selected.id) ? <Check /> : null}{detail.completedLessonIds.includes(selected.id) ? t("Tamamlandı", "Completed") : completeMutation.isPending ? t("Kaydediliyor…", "Saving…") : lessons[selectedIndex + 1] ? t("Tamamla ve devam et", "Complete and continue") : t("Dersi tamamla", "Complete lesson")}{!detail.completedLessonIds.includes(selected.id) && <ArrowRight />}</Button></div></div>{selected.description && <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-muted-foreground" data-no-translate>{selected.description}</p>}</section>}

      <section className="card-surface p-5"><h2 className="text-xl font-extrabold" data-no-translate>{detail.course.title}</h2><div className="mt-3 flex flex-wrap gap-4 text-[10px] text-muted-foreground"><span className="flex items-center gap-1"><BookOpen className="size-3" />{lessons.length} {t("ders", "lessons")}</span><span className="flex items-center gap-1"><Clock3 className="size-3" />{formatDuration(lessons.reduce((sum, lesson) => sum + lesson.duration_seconds, 0), language === "en")}</span><span>{level}</span><span>{detail.course.access === "pro" ? "Pro" : t("Ücretsiz", "Free")}</span></div><div className="mt-4 flex items-center gap-3 rounded-xl bg-muted p-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><UserRound /></span><div><p className="text-xs font-bold" data-no-translate>{detail.course.instructor_name}</p><p className="mt-1 text-[10px] text-muted-foreground">{t("Onaylı eğitmen", "Approved instructor")}</p></div></div>{detail.course.description && <div className="mt-5"><h3 className="text-sm">{t("Kurs hakkında", "About this course")}</h3><p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-muted-foreground" data-no-translate>{detail.course.description}</p></div>}</section>
    </main>

    <aside className="min-w-0 space-y-4"><section className="card-surface p-4"><div className="flex items-center justify-between"><h2 className="text-sm">{t("Kurs ilerlemen", "Course progress")}</h2><span className="text-xl font-extrabold text-primary">%{progress}</span></div><p className="mt-1 text-[10px] text-muted-foreground">{completed} / {lessons.length} {t("ders tamamlandı", "lessons completed")}</p><Progress value={progress} className="mt-3 h-2" /></section>
      <section className="card-surface p-4"><h2 className="text-sm">{t("Kurs içeriği", "Course content")}</h2><p className="mt-1 text-[10px] text-muted-foreground">{detail.sections.length} {t("bölüm", "sections")} · {lessons.length} {t("ders", "lessons")}</p><div className="mt-3 space-y-2">{detail.sections.map((section) => <details key={section.id} open={section.lessons.some((lesson) => lesson.id === selected?.id) || detail.sections.length === 1} className="rounded-xl border border-border p-3"><summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold"><span data-no-translate>{section.position}. {section.title}</span><ChevronDown className="size-4 shrink-0" /></summary><div className="mt-3 space-y-1">{section.lessons.map((lesson) => { const done = detail.completedLessonIds.includes(lesson.id); return <button key={lesson.id} type="button" onClick={() => selectLesson(lesson.id)} className={`flex w-full items-center gap-2 rounded-lg p-2 text-left ${selected?.id === lesson.id ? "bg-primary-soft text-primary" : "hover:bg-muted"}`}><span className="shrink-0">{done ? <CheckCircle2 className="size-4 text-success" /> : detail.canWatch ? <Play className="size-4" /> : <Lock className="size-4 text-muted-foreground" />}</span><span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold" data-no-translate>{lesson.title}</span><span className="mt-0.5 block text-[9px] text-muted-foreground">{formatDuration(lesson.duration_seconds, language === "en")}</span></span></button>; })}</div></details>)}</div>{!lessons.length && <p className="py-6 text-center text-xs text-muted-foreground">{t("Bu kursta henüz video dersi yok.", "This course has no video lessons yet.")}</p>}</section>
    </aside></div>
  </div></AppShell>;
}
