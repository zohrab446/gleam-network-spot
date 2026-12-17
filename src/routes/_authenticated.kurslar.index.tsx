import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Clock3, GraduationCap, Play, Search, SlidersHorizontal } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { listCourseCatalog } from "@/lib/courses.functions";
import { courseProgress, formatDuration, type CourseSummary } from "@/lib/courses";
import { useLanguage, useT } from "@/lib/i18n";

const ACCENTS: Record<string, string> = {
  indigo: "from-primary to-accent",
  blue: "from-primary to-primary/70",
  green: "from-success to-primary",
  orange: "from-coin to-streak",
  purple: "from-accent to-primary",
};

export const Route = createFileRoute("/_authenticated/kurslar/")({
  validateSearch: (search: Record<string, unknown>): { q?: string; category?: string; level?: string; access?: string; sort?: string } => ({
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
    ...(typeof search["category"] === "string" ? { category: search["category"] } : {}),
    ...(typeof search["level"] === "string" ? { level: search["level"] } : {}),
    ...(typeof search["access"] === "string" ? { access: search["access"] } : {}),
    ...(typeof search["sort"] === "string" ? { sort: search["sort"] } : {}),
  }),
  head: () => ({ meta: [
    { title: "Video Kurslar — CodeQuest" },
    { name: "description", content: "Onaylı eğitmenlerin yayınladığı video kursları izle ve gerçek ilerlemeni takip et." },
    { property: "og:title", content: "Video Kurslar — CodeQuest" },
    { property: "og:description", content: "CodeQuest video kurslarıyla yeni teknolojiler öğren." },
  ] }),
  component: CoursesPage,
});

function CoursesPage() {
  const t = useT();
  const language = useLanguage();
  const navigate = useNavigate({ from: Route.fullPath });
  const rawSearch = Route.useSearch();
  const search = { q: rawSearch.q ?? "", category: rawSearch.category ?? "", level: rawSearch.level ?? "", access: rawSearch.access ?? "", sort: rawSearch.sort ?? "newest" };
  const listFn = useServerFn(listCourseCatalog);
  const query = useQuery({ queryKey: ["course-catalog"], queryFn: () => listFn() });
  const courses = query.data ?? [];
  const categories = [...new Set(courses.map((course) => course.category))].sort((a, b) => a.localeCompare(b, "tr"));
  const normalized = search.q.trim().toLocaleLowerCase("tr");
  const filtered = courses.filter((course) => {
    const matchesText = !normalized || `${course.title} ${course.description} ${course.instructor_name} ${course.category}`.toLocaleLowerCase("tr").includes(normalized);
    return matchesText && (!search.category || course.category === search.category) && (!search.level || course.level === search.level) && (!search.access || course.access === search.access);
  }).sort((a, b) => {
    if (search.sort === "title") return a.title.localeCompare(b.title, "tr");
    if (search.sort === "progress") return b.progressPercent - a.progressPercent;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
  const continuing = courses.filter((course) => course.enrolled && course.progressPercent < 100 && course.lessonCount > 0).slice(0, 3);
  const totalLessons = courses.reduce((sum, course) => sum + course.lessonCount, 0);
  const totalSeconds = courses.reduce((sum, course) => sum + course.durationSeconds, 0);
  const update = (key: "q" | "category" | "level" | "access" | "sort", value: string) => navigate({ search: (prev) => ({ ...prev, [key]: value }) });

  return <AppShell dashboard><div className="space-y-6">
    <section className="cq-dashboard-hero cq-hero overflow-hidden"><div className="relative z-10 grid items-center gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]"><div><span className="rounded-full bg-hero-foreground/20 px-3 py-1 text-[10px] font-bold">{t("Video Kurslar", "Video Courses")}</span><h1 className="mt-4 max-w-xl text-3xl font-extrabold leading-tight sm:text-4xl">{t("Uzmanlardan izle, kodla, ilerle.", "Learn from experts, code, and progress.")}</h1><p className="mt-3 max-w-xl text-xs leading-6 text-hero-foreground/85">{t("Onaylı eğitmenlerin adım adım video dersleriyle yeni teknolojiler öğren; kaldığın yeri ve tamamladıklarını takip et.", "Learn new technologies through step-by-step videos from approved instructors and track your real progress.")}</p><label className="mt-5 flex max-w-xl items-center gap-2 rounded-2xl bg-card p-2 text-card-foreground shadow-lg"><Search className="ml-2 size-4 shrink-0 text-muted-foreground" /><Input aria-label={t("Kurs ara", "Search courses")} value={search.q} onChange={(e) => update("q", e.target.value)} placeholder={t("Kurs, konu veya eğitmen ara…", "Search course, topic or instructor…")} className="border-0 bg-transparent shadow-none focus-visible:ring-0" /></label><div className="mt-5 flex flex-wrap gap-5 text-xs"><span><strong className="mr-1 text-lg">{courses.length}</strong>{t("yayında kurs", "published courses")}</span><span><strong className="mr-1 text-lg">{totalLessons}</strong>{t("video ders", "video lessons")}</span><span><strong className="mr-1 text-lg">{formatDuration(totalSeconds, language === "en")}</strong>{t("içerik", "of content")}</span></div></div><div className="hidden rounded-3xl border border-hero-foreground/20 bg-hero-foreground/10 p-5 lg:block"><div className="flex aspect-video items-center justify-center rounded-2xl bg-background/15"><span className="flex size-16 items-center justify-center rounded-full bg-card text-primary shadow-xl"><Play className="ml-1 size-7 fill-current" /></span></div><p className="mt-4 text-sm font-bold">{t("Kendi hızında öğren", "Learn at your own pace")}</p><p className="mt-1 text-[10px] text-hero-foreground/80">{t("Gerçek video dersleri ve kaydedilen ilerleme", "Real video lessons and saved progress")}</p></div></div></section>

    {continuing.length > 0 && <section><div className="mb-3 flex items-center gap-2"><Play className="size-4 text-primary" /><h2 className="text-base">{t("İzlemeye devam et", "Continue watching")}</h2></div><div className="grid gap-3 md:grid-cols-3">{continuing.map((course) => <Link key={course.id} to="/kurslar/$courseId" params={{ courseId: course.id }} className="card-surface flex min-w-0 items-center gap-3 p-3"><span className={`flex size-14 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-primary-foreground ${ACCENTS[course.accent] ?? ACCENTS["indigo"]}`}><Play className="size-5 fill-current" /></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold" data-no-translate>{course.title}</span><span className="mt-1 block text-[10px] text-muted-foreground">{course.completedLessons}/{course.lessonCount} {t("ders tamamlandı", "lessons completed")}</span><Progress value={course.progressPercent} className="mt-2 h-1.5" /><span className="mt-1 block text-[9px] text-muted-foreground">%{course.progressPercent}</span></span></Link>)}</div></section>}

    <section className="flex gap-2 overflow-x-auto pb-1" aria-label={t("Kurs kategorileri", "Course categories")}><Button size="sm" variant={!search.category ? "default" : "outline"} onClick={() => update("category", "")}>{t("Tümü", "All")}</Button>{categories.map((category) => <Button key={category} size="sm" variant={search.category === category ? "default" : "outline"} className="shrink-0" onClick={() => update("category", category)}><span data-no-translate>{category}</span></Button>)}</section>

    <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]"><aside className="card-surface h-fit p-4"><div className="flex items-center gap-2"><SlidersHorizontal className="size-4 text-primary" /><h2 className="text-sm">{t("Filtreler", "Filters")}</h2></div><div className="mt-4 space-y-4"><label className="block text-xs font-semibold">{t("Seviye", "Level")}<select className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3 text-xs" value={search.level} onChange={(e) => update("level", e.target.value)}><option value="">{t("Tüm seviyeler", "All levels")}</option><option value="beginner">{t("Başlangıç", "Beginner")}</option><option value="intermediate">{t("Orta", "Intermediate")}</option><option value="advanced">{t("İleri", "Advanced")}</option></select></label><label className="block text-xs font-semibold">{t("Erişim", "Access")}<select className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3 text-xs" value={search.access} onChange={(e) => update("access", e.target.value)}><option value="">{t("Tümü", "All")}</option><option value="free">{t("Ücretsiz", "Free")}</option><option value="pro">Pro</option></select></label><Button variant="outline" size="sm" className="w-full" onClick={() => navigate({ search: { q: "", category: "", level: "", access: "", sort: "newest" } })}>{t("Temizle", "Clear")}</Button></div></aside>
      <div className="min-w-0"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 text-base"><GraduationCap className="size-5 text-primary" />{t("Tüm Kurslar", "All Courses")}</h2><p className="mt-1 text-[10px] text-muted-foreground">{filtered.length} {t("kurs bulundu", "courses found")}</p></div><select aria-label={t("Kursları sırala", "Sort courses")} className="h-9 rounded-md border border-input bg-background px-3 text-xs" value={search.sort} onChange={(e) => update("sort", e.target.value)}><option value="newest">{t("En yeni", "Newest")}</option><option value="title">{t("Başlığa göre", "By title")}</option><option value="progress">{t("İlerlemeye göre", "By progress")}</option></select></div>
        {query.isLoading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map((course) => <CourseCard key={course.id} course={course} />)}{!filtered.length && <div className="card-surface col-span-full p-10 text-center"><BookOpen className="mx-auto size-9 text-muted-foreground" /><h3 className="mt-3 text-sm">{courses.length ? t("Filtrelere uygun kurs bulunamadı", "No courses match these filters") : t("Henüz eğitim yayınlanmadı", "No courses have been published yet")}</h3><p className="mt-2 text-xs text-muted-foreground">{courses.length ? t("Arama veya filtrelerini değiştirmeyi dene.", "Try changing your search or filters.") : t("Onaylı eğitmenler ilk kursu yayınladığında burada görünecek.", "Courses will appear here when approved instructors publish them.")}</p></div>}</div>}
      </div>
    </div>
  </div></AppShell>;
}

function CourseCard({ course }: { course: CourseSummary }) {
  const t = useT();
  const language = useLanguage();
  const level = course.level === "beginner" ? t("Başlangıç", "Beginner") : course.level === "intermediate" ? t("Orta", "Intermediate") : t("İleri", "Advanced");
  return <Link to="/kurslar/$courseId" params={{ courseId: course.id }} className="card-surface group min-w-0 overflow-hidden"><div className={`relative flex aspect-[16/8] items-center justify-center bg-linear-to-br text-primary-foreground ${ACCENTS[course.accent] ?? ACCENTS["indigo"]}`}><span className="flex size-14 items-center justify-center rounded-full bg-card/90 text-primary shadow-lg transition-transform group-hover:scale-105"><Play className="ml-1 size-5 fill-current" /></span><span className="absolute bottom-3 right-3 rounded-md bg-background/80 px-2 py-1 text-[9px] font-bold text-foreground">{formatDuration(course.durationSeconds, language === "en")}</span>{course.access === "pro" && <span className="absolute left-3 top-3 rounded-full bg-coin px-2 py-1 text-[9px] font-bold text-coin-foreground">PRO</span>}</div><div className="p-4"><p className="text-[9px] font-bold uppercase tracking-wider text-primary" data-no-translate>{course.category}</p><h3 className="mt-2 line-clamp-2 min-h-10 text-sm leading-5" data-no-translate>{course.title}</h3><p className="mt-2 truncate text-[10px] text-muted-foreground" data-no-translate>{course.instructor_name}</p><div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-muted-foreground"><span className="flex items-center gap-1"><Clock3 className="size-3" />{formatDuration(course.durationSeconds, language === "en")}</span><span className="flex items-center gap-1"><BookOpen className="size-3" />{course.lessonCount} {t("ders", "lessons")}</span><span>{level}</span></div>{course.enrolled ? <div className="mt-4"><div className="flex justify-between text-[9px]"><span>{t("İlerlemen", "Your progress")}</span><span>%{courseProgress(course.completedLessons, course.lessonCount)}</span></div><Progress value={course.progressPercent} className="mt-1 h-1.5" /></div> : <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[10px] font-bold"><span>{course.access === "pro" ? "Pro" : t("Ücretsiz", "Free")}</span><span className="text-primary">{t("Kursa git", "View course")}</span></div>}</div></Link>;
}
