import { useEffect, useMemo, useState } from "react";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowRight, ArrowLeft, BarChart3, Check, Clock, Code2, FileText, Github, ListChecks, Trophy, Upload } from "lucide-react";
import { InstructorExams, InstructorExamResults } from "@/components/InstructorExams";
import { instructorExamsOptions, instructorResultsOptions } from "@/lib/instructor-exams.queries";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { examOptions, useExams } from "@/hooks/useExams";
import { APPLIED_EXAMS, PYTHON_QUIZ } from "@/lib/exams";
import { useT } from "@/lib/i18n";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/_authenticated/sinavlar")({
  validateSearch: (search: Record<string, unknown>): { examView?: string; examPage?: number } => ({ examView: typeof search["examView"] === "string" ? search["examView"] : "catalog", examPage: Math.max(0, Math.min(100000, Number(search["examPage"]) || 0)) }),
  loaderDeps: ({ search }) => ({ managed: search.examView === "manage", page: search.examPage ?? 0 }),
  loader: async ({ context, deps }) => { await Promise.all([context.queryClient.ensureQueryData(examOptions), context.queryClient.ensureQueryData(instructorExamsOptions(deps.managed, deps.page)), context.queryClient.ensureQueryData(instructorResultsOptions())]); },
  errorComponent: ({ error }: ErrorComponentProps) => <AppShell dashboard><p role="alert" className="card-surface p-5 text-sm text-destructive">{error instanceof Error ? error.message : "Sınavlar yüklenemedi."}</p></AppShell>,
  notFoundComponent: () => <AppShell dashboard><p className="card-surface p-5">Sınav bulunamadı.</p></AppShell>,
  head: () => ({ meta: [
    { title: "Sınavlar — CodeQuest" }, { name: "description", content: "Bilgini test et, sonuçlarını kaydet ve uygulamalı proje teslimleri oluştur." },
    { property: "og:title", content: "Sınavlar — CodeQuest" }, { property: "og:description", content: "Gerçek sınav sonuçların ve proje teslimlerin." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: ExamsPage,
});

type Phase = { name: "list" } | { name: "quiz"; current: number; answers: (number | null)[]; secondsLeft: number } | { name: "result"; score: number; correct: number };
type AppliedId = (typeof APPLIED_EXAMS)[number]["id"];

function ExamsPage() {
  const t = useT();
  const { data, attempt, submission } = useExams();
  const [tab, setTab] = useState<"tests" | "applied" | "results">("tests");
  const [phase, setPhase] = useState<Phase>({ name: "list" });
  const [level, setLevel] = useState("all");
  const [tech, setTech] = useState("all");
  const [sort, setSort] = useState("default");
  const [selected, setSelected] = useState<AppliedId | null>(null);
  const [githubUrl, setGithubUrl] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const attempts = data.attempts;
  const submissions = data.submissions;
  const average = attempts.length ? Math.round(attempts.reduce((sum, item) => sum + item.score, 0) / attempts.length) : null;
  const passed = attempts.filter((item) => item.score >= 60).length;
  const successRate = attempts.length ? Math.round((passed / attempts.length) * 100) : 0;
  const selectedExam = APPLIED_EXAMS.find((exam) => exam.id === selected) ?? null;
  const applied = APPLIED_EXAMS.filter((exam) => (level === "all" || level === "mid") && (tech === "all" || exam.tech.some((item) => item.toLowerCase().includes(tech === "js" ? "javascript" : tech))));
  if (sort === "title") applied.sort((a, b) => a.title.localeCompare(b.title, "tr"));
  const showQuiz = (level === "all" || level === "beginner") && (tech === "all" || tech === "python");

  function finishQuiz(answers: (number | null)[]) {
    attempt.mutate(answers, { onSuccess: (result) => setPhase({ name: "result", score: result.score, correct: result.correct_count }), onError: () => setFormError(t("Sonuç kaydedilemedi. Doğrulamayı tamamlayıp sınavı yeniden bitir.", "Could not save the result. Complete verification and finish again.")) });
  }
  function openSubmission(id: AppliedId) {
    setSelected(id); setGithubUrl(submissions.find((item) => item.exam_id === id)?.github_url ?? ""); setFormError(null);
  }
  function submitProject() {
    if (!selected) return;
    setFormError(null);
    submission.mutate({ examId: selected, githubUrl }, { onSuccess: () => setSelected(null), onError: (error) => setFormError(error.message.includes("github") ? t("https://github.com/kullanici/depo biçiminde geçerli bir bağlantı gir.", "Enter a valid URL like https://github.com/user/repository.") : t("Teslim kaydedilemedi. Doğrulamayı tamamlayıp tekrar dene.", "Submission failed. Complete verification and try again.")) });
  }

  if (phase.name === "quiz") return <AppShell dashboard><QuizScreen phase={phase} setPhase={setPhase} onFinish={finishQuiz} pending={attempt.isPending} /></AppShell>;
  if (phase.name === "result") return <AppShell dashboard><ResultScreen phase={phase} onBack={() => { setPhase({ name: "list" }); setTab("results"); }} /></AppShell>;

  return <AppShell dashboard><div className="cq-dashboard-grid"><div className="min-w-0 space-y-5">
    <section className="cq-dashboard-hero cq-hero"><img src={mascot} className="cq-dashboard-mascot" alt={t("CodeQuest maskotu", "CodeQuest mascot")} /><div className="relative z-10 max-w-[62%] max-sm:max-w-full"><h1 className="text-3xl font-extrabold">{t("Sınavlar", "Exams")}</h1><p className="mt-2 max-w-lg text-xs leading-6 text-hero-foreground/85">{t("Bilgini test et, gerçek sonuçlarını kaydet ve proje teslimleriyle öğrendiklerini uygula.", "Test your knowledge, save real results and apply what you learn through project submissions.")}</p><div className="mt-3 inline-flex flex-col gap-1 rounded-2xl bg-hero-foreground/15 p-3 backdrop-blur">{[[t("Sınava gir", "Take the exam")], [t("Sonucunu kaydet", "Save your result")], [t("Projeni teslim et", "Submit your project")]].map(([item]) => <span key={item} className="flex items-center gap-2 text-[10px] font-bold"><Check className="size-3" />{item}</span>)}</div></div></section>
    {formError && <p role="alert" className="rounded-lg bg-destructive-soft p-3 text-sm text-destructive">{formError}</p>}
    <div className="flex flex-wrap items-center gap-2">
      {([{ value: "tests", label: t("Testler", "Tests"), icon: FileText }, { value: "applied", label: t("Uygulamalı Sınavlar", "Applied Exams"), icon: Code2 }, { value: "results", label: t("Sonuçlar", "Results"), icon: BarChart3 }] as const).map(({ value, label, icon: Icon }) => <Button key={value} size="sm" variant={tab === value ? "default" : "outline"} className={tab === value ? "" : "bg-card"} onClick={() => setTab(value)}><Icon />{label}</Button>)}
      <div className="ml-auto flex flex-wrap gap-2"><Select value={level} onValueChange={setLevel}><SelectTrigger className="w-32 bg-card text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("Tümü", "All")}</SelectItem><SelectItem value="beginner">{t("Başlangıç", "Beginner")}</SelectItem><SelectItem value="mid">{t("Orta", "Intermediate")}</SelectItem></SelectContent></Select><Select value={tech} onValueChange={setTech}><SelectTrigger className="w-32 bg-card text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("Tüm teknolojiler", "All technologies")}</SelectItem><SelectItem value="python">Python</SelectItem><SelectItem value="js">JavaScript</SelectItem><SelectItem value="react">React</SelectItem></SelectContent></Select><Select value={sort} onValueChange={setSort}><SelectTrigger className="w-36 bg-card text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="default">{t("Varsayılan sıra", "Default order")}</SelectItem><SelectItem value="title">{t("Ada göre", "By title")}</SelectItem></SelectContent></Select></div>
    </div>

    <InstructorExams />
    {tab === "tests" && <>{!showQuiz && <p className="text-sm text-muted-foreground">{t("Bu filtrelere uygun test bulunamadı.", "No test matches these filters.")}</p>}{showQuiz && <section><h2 className="mb-3 flex items-center gap-2 text-base"><ListChecks className="size-5 text-primary" />{t("Açık Test", "Available Test")}</h2><div className="card-surface flex flex-wrap gap-4 p-4"><div className="cq-hero relative flex w-44 shrink-0 items-center justify-center rounded-xl text-5xl max-sm:w-full max-sm:py-8">🐍</div><div className="min-w-0 flex-1"><span className="rounded-md bg-primary-soft px-2 py-1 text-[9px] font-bold text-primary">TEST</span><h3 className="mt-2 text-lg font-extrabold">{t("Python Temel Bilgiler Sınavı", "Python Fundamentals Exam")}</h3><p className="mt-1 max-w-xl text-[11px] leading-5 text-muted-foreground">{t("Veri tipleri, döngüler, fonksiyonlar ve hata yönetimini kapsayan çoktan seçmeli sınav.", "A multiple-choice exam covering data types, loops, functions and error handling.")}</p><div className="mt-3 flex flex-wrap gap-3 text-[10px] text-muted-foreground"><span className="flex items-center gap-1"><Clock className="size-3" />60 {t("dakika", "minutes")}</span><span className="flex items-center gap-1"><FileText className="size-3" />{PYTHON_QUIZ.length} {t("soru", "questions")}</span><span className="flex items-center gap-1"><BarChart3 className="size-3" />{t("Başlangıç", "Beginner")}</span></div></div><div className="flex w-full flex-col gap-2 sm:w-44"><Button onClick={() => setPhase({ name: "quiz", current: 0, answers: Array(PYTHON_QUIZ.length).fill(null), secondsLeft: 60 * 60 })}>{t("Sınava Başla", "Start Exam")}<ArrowRight /></Button></div></div></section>}
      <section><div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-base"><Code2 className="size-5 text-primary" />{t("Uygulamalı Sınavlar", "Applied Exams")}</h2><Button variant="link" size="sm" onClick={() => setTab("applied")}>{t("Tümünü gör", "View all")}<ArrowRight /></Button></div><AppliedGrid exams={applied.slice(0, 3)} submissions={submissions} onOpen={openSubmission} /></section>
    </>}
    {tab === "applied" && <AppliedGrid exams={applied} submissions={submissions} onOpen={openSubmission} />}
    {tab === "results" && <InstructorExamResults />}
    {tab === "results" && <section className="card-surface p-4"><h2 className="flex items-center gap-2 text-sm"><BarChart3 className="size-4 text-primary" />{t("Tüm Sınav Sonuçlarım", "All My Exam Results")}</h2><ResultList attempts={attempts} /></section>}
  </div>
  <aside className="min-w-0 space-y-4"><section className="card-surface p-4"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm"><Trophy className="size-4 text-coin" />{t("Sınav Performansım", "My Exam Performance")}</h2><Button variant="link" size="sm" onClick={() => setTab("results")}>{t("Sonuçlarım", "My results")}<ArrowRight /></Button></div><div className="mt-4 flex items-center gap-4"><div className="relative flex size-24 shrink-0 items-center justify-center"><svg viewBox="0 0 64 64" className="absolute inset-0 size-24 -rotate-90"><circle cx="32" cy="32" r="28" fill="none" strokeWidth="6" className="text-primary-soft" stroke="currentColor" /><circle cx="32" cy="32" r="28" fill="none" strokeWidth="6" strokeLinecap="round" className="text-primary" stroke="currentColor" strokeDasharray={`${(average ?? 0) * 1.759} 175.9`} /></svg><span className="text-center"><span className="block text-xl font-extrabold">{average ?? "—"}</span><span className="block text-[9px] text-muted-foreground">100</span></span></div><div><p className="text-xs font-bold">{t("Gerçek sınav ortalaman", "Your actual exam average")}</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{attempts.length ? t("Kayıtlı test sonuçlarından hesaplanır.", "Calculated from your saved test results.") : t("İlk testi tamamladığında burada görünecek.", "It will appear after your first completed test.")}</p></div></div><div className="mt-4 grid grid-cols-3 gap-2">{[{ icon: Check, tone: "text-success", value: attempts.length, label: t("Tamamlanan", "Completed") }, { icon: Trophy, tone: "text-coin", value: passed, label: t("Başarılı", "Passed") }, { icon: BarChart3, tone: "text-primary", value: `%${successRate}`, label: t("Başarı Oranı", "Success Rate") }].map(({ icon: Icon, tone, value, label }) => <div key={label} className="rounded-xl border border-border p-3 text-center"><Icon className={`mx-auto size-5 ${tone}`} /><p className="mt-2 text-lg font-extrabold">{value}</p><p className="text-[9px] text-muted-foreground">{label}</p></div>)}</div></section>
    <section className="card-surface p-4"><h2 className="flex items-center gap-2 text-sm"><FileText className="size-4 text-primary" />{t("Son Sınav Sonuçlarım", "My Latest Exam Results")}</h2><ResultList attempts={attempts.slice(0, 5)} /></section>
    <section className="card-surface p-4"><h2 className="text-sm">{t("Proje Teslimlerim", "My Project Submissions")}</h2><p className="mt-2 text-2xl font-extrabold text-primary">{submissions.length}</p><p className="mt-1 text-xs text-muted-foreground">{t("GitHub bağlantısı kaydedilen uygulamalı görev", "Applied tasks with a saved GitHub link")}</p></section>
  </aside></div>
  <Dialog open={!!selectedExam} onOpenChange={(open) => { if (!open) setSelected(null); }}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{selectedExam?.title}</DialogTitle><DialogDescription>{selectedExam?.description}</DialogDescription></DialogHeader><ol className="space-y-2">{selectedExam?.tasks.map((task, index) => <li key={task} className="flex gap-2 text-sm leading-6"><span className="font-bold text-primary">{index + 1}.</span>{task}</li>)}</ol><p className="text-xs leading-5 text-muted-foreground">{t("Teslimin kaydedilir; kodun çalıştırılmaz ve otomatik başarı puanı verilmez.", "Your submission is saved; your code is not executed and no automatic pass score is awarded.")}</p><label className="text-sm">{t("GitHub depo bağlantısı", "GitHub repository URL")}<Input className="mt-2" type="url" value={githubUrl} onChange={(event) => setGithubUrl(event.target.value)} placeholder="https://github.com/kullanici/depo" /></label>{formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}<Button disabled={submission.isPending || !githubUrl.trim()} onClick={submitProject}><Upload />{submission.isPending ? t("Kaydediliyor…", "Saving…") : t("Teslimi Kaydet", "Save Submission")}</Button></DialogContent></Dialog>
  </AppShell>;
}

type SubmissionList = { exam_id: string; github_url: string; updated_at: string }[];
function AppliedGrid({ exams, submissions, onOpen }: { exams: readonly (typeof APPLIED_EXAMS)[number][]; submissions: SubmissionList; onOpen: (id: AppliedId) => void }) {
  const t = useT();
  return <div className="grid gap-4 lg:grid-cols-3">{exams.map((exam) => { const submitted = submissions.find((item) => item.exam_id === exam.id); return <article key={exam.id} className="card-surface flex flex-col p-4"><div className="flex items-center justify-between"><span className="rounded-md bg-primary-soft px-2 py-1 text-[9px] font-bold text-primary">{t("UYGULAMALI", "APPLIED")}</span><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${submitted ? "bg-success-soft text-success" : "bg-secondary text-muted-foreground"}`}>{submitted ? t("Teslim Edildi", "Submitted") : t("Teslim Açık", "Open for Submission")}</span></div><h3 className="mt-3 text-sm font-extrabold">{exam.title}</h3><p className="mt-1 line-clamp-3 flex-1 text-[10px] leading-4 text-muted-foreground">{exam.description}</p><div className="mt-3 flex flex-wrap gap-3 text-[9px] text-muted-foreground"><span className="flex items-center gap-1"><Clock className="size-3" />{exam.duration}</span><span className="flex items-center gap-1"><Github className="size-3" />GitHub</span></div><div className="mt-2 flex flex-wrap gap-1">{exam.tech.map((item) => <span key={item} className="rounded-md bg-secondary px-2 py-0.5 text-[9px] font-bold">{item}</span>)}</div>{submitted && <a href={submitted.github_url} target="_blank" rel="noopener noreferrer" className="mt-2 truncate text-[10px] text-primary underline">{submitted.github_url}</a>}<Button size="sm" className="mt-3 w-full" variant={submitted ? "outline" : "default"} onClick={() => onOpen(exam.id)}>{submitted ? t("Teslimi Gör / Güncelle", "View / Update Submission") : t("Detaylar ve Teslim", "Details and Submission")}<ArrowRight /></Button></article>; })}{!exams.length && <p className="text-sm text-muted-foreground">{t("Bu filtrelere uygun uygulamalı sınav yok.", "No applied exam matches these filters.")}</p>}</div>;
}

function ResultList({ attempts }: { attempts: { id: string; score: number; correct_count: number; total_questions: number; created_at: string }[] }) {
  const t = useT();
  if (!attempts.length) return <p className="py-8 text-center text-sm text-muted-foreground">{t("Henüz kayıtlı sınav sonucun yok.", "You have no saved exam results yet.")}</p>;
  return <ul className="mt-3 space-y-2">{attempts.map((result) => <li key={result.id} className="flex items-center gap-3 rounded-xl border border-border p-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-lg">🐍</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{t("Python Temel Bilgiler", "Python Fundamentals")}</p><p className="text-[10px] text-muted-foreground">{new Date(result.created_at).toLocaleDateString("tr-TR")} · {result.correct_count}/{result.total_questions} {t("doğru", "correct")}</p></div><span className="text-xs font-extrabold">{result.score}/100</span><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${result.score >= 60 ? "bg-success-soft text-success" : "bg-destructive-soft text-destructive"}`}>{result.score >= 60 ? t("Başarılı", "Passed") : t("Başarısız", "Failed")}</span></li>)}</ul>;
}

function QuizScreen({ phase, setPhase, onFinish, pending }: { phase: Extract<Phase, { name: "quiz" }>; setPhase: (phase: Phase) => void; onFinish: (answers: (number | null)[]) => void; pending: boolean }) {
  const t = useT();
  const { current, answers, secondsLeft } = phase;
  const question = PYTHON_QUIZ[current];
  useEffect(() => {
    if (secondsLeft <= 0) { if (!pending) onFinish(answers); return; }
    const id = setTimeout(() => setPhase({ ...phase, secondsLeft: secondsLeft - 1 }), 1000);
    return () => clearTimeout(id);
  }, [phase, pending, onFinish, answers, setPhase, secondsLeft]);
  function select(option: number) { const next = [...answers]; next[current] = option; setPhase({ ...phase, answers: next }); }
  if (!question) return <Button onClick={() => setPhase({ name: "list" })}>{t("Sınavlara Dön", "Back to Exams")}</Button>;
  const answered = answers.filter((answer) => answer !== null).length;
  return <div className="mx-auto max-w-3xl space-y-4"><div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4"><div><h1 className="text-sm font-extrabold">{t("Python Temel Bilgiler Sınavı", "Python Fundamentals Exam")}</h1><p className="text-[10px] text-muted-foreground">{answered}/{PYTHON_QUIZ.length} {t("soru yanıtlandı", "questions answered")}</p></div><span className="flex items-center gap-2 rounded-full bg-primary-soft px-4 py-2 text-sm font-extrabold text-primary"><Clock className="size-4" />{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</span></div><div className="card-surface flex flex-wrap gap-2 p-4">{PYTHON_QUIZ.map((_, index) => <Button variant="ghost" key={index} onClick={() => setPhase({ ...phase, current: index })} aria-label={`${t("Soru", "Question")} ${index + 1}`} className={`size-9 rounded-lg text-xs font-bold ${index === current ? "bg-primary text-primary-foreground" : answers[index] !== null ? "bg-success-soft text-success" : "bg-secondary"}`}>{index + 1}</Button>)}</div><div className="card-surface p-5"><p className="text-[10px] font-bold text-primary">{t("Soru", "Question")} {current + 1} / {PYTHON_QUIZ.length}</p><h2 className="mt-2 text-base font-extrabold leading-6">{question.q}</h2><div className="mt-4 space-y-2">{question.options.map((option, index) => <Button variant="ghost" key={index} onClick={() => select(index)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-xs ${answers[current] === index ? "border-primary bg-primary-soft font-bold text-primary" : "border-border"}`}><span className="flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold">{String.fromCharCode(65 + index)}</span>{option}</Button>)}</div><div className="mt-5 flex items-center justify-between"><Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPhase({ ...phase, current: current - 1 })}><ArrowLeft />{t("Önceki", "Previous")}</Button>{current < PYTHON_QUIZ.length - 1 ? <Button size="sm" onClick={() => setPhase({ ...phase, current: current + 1 })}>{t("Sonraki", "Next")}<ArrowRight /></Button> : <Button size="sm" disabled={pending} onClick={() => onFinish(answers)}>{pending ? t("Kaydediliyor…", "Saving…") : t("Sınavı Bitir", "Finish Exam")}<Check /></Button>}</div></div></div>;
}

function ResultScreen({ phase, onBack }: { phase: Extract<Phase, { name: "result" }>; onBack: () => void }) {
  const t = useT();
  const passed = phase.score >= 60;
  const ring = useMemo(() => `${phase.score * 1.759} 175.9`, [phase.score]);
  return <div className="mx-auto max-w-lg"><div className="card-surface p-8 text-center"><div className="relative mx-auto flex size-32 items-center justify-center"><svg viewBox="0 0 64 64" className="absolute inset-0 size-32 -rotate-90"><circle cx="32" cy="32" r="28" fill="none" strokeWidth="5" className="text-primary-soft" stroke="currentColor" /><circle cx="32" cy="32" r="28" fill="none" strokeWidth="5" strokeLinecap="round" className={passed ? "text-success" : "text-destructive"} stroke="currentColor" strokeDasharray={ring} /></svg><span className="text-3xl font-extrabold">{phase.score}</span></div><h1 className="mt-4 text-xl font-extrabold">{passed ? t("Tebrikler, sınavı geçtin!", "Congratulations, you passed!") : t("Bu sefer olmadı", "Not this time")}</h1><p className="mt-2 text-xs leading-5 text-muted-foreground">{PYTHON_QUIZ.length} {t("sorudan", "questions,")} {phase.correct} {t("tanesini doğru yanıtladın. Sonucun hesabına kaydedildi.", "correct answers. Your result has been saved to your account.")}</p><Button className="mt-6 w-full" onClick={onBack}><ArrowLeft />{t("Sonuçlarıma Dön", "Back to My Results")}</Button></div></div>;
}
