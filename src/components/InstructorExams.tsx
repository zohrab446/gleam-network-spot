import { useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, GraduationCap, Pencil, FileText, Users, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/lib/i18n";
import { InstructorExamInput, hasMoreExamParticipants, type ExamQuestion, type InstructorExamValues, type InstructorExam } from "@/lib/instructor-exams";
import { instructorExamsOptions, instructorResultsOptions } from "@/lib/instructor-exams.queries";
import { getInstructorExam, saveInstructorExam, submitInstructorExam, listInstructorExamAttempts, listInstructorExamParticipants, submitInstructorProject, listInstructorProjectSubmissions, reviewInstructorProject, submitInstructorWritten, listInstructorWritten, reviewInstructorWritten } from "@/lib/instructor-exams.functions";

const route = getRouteApi("/_authenticated/sinavlar");
const blankQuestion = (): ExamQuestion => ({ type: "multiple_choice", q: "", options: ["", "", "", ""], answer: 0, reference: "" });
const blankExam = (): InstructorExamValues => ({ title: "", description: "", technology: "Python", level: "beginner", duration_minutes: 30, status: "draft", kind: "quiz", tasks: [""], questions: [blankQuestion()] });

export function InstructorExams() {
  const t = useT();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const managed = search.examView === "manage";
  const page = search.examPage ?? 0;
  const { data } = useSuspenseQuery(instructorExamsOptions(managed, page));
  const [editor, setEditor] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [review, setReview] = useState<string | null>(null);
  const change = (examView: string, examPage = 0) => navigate({ search: previous => ({ ...previous, examView, examPage }) });
  return <section className="card-surface space-y-4 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 text-base"><GraduationCap className="size-5 text-primary" />{t("Eğitmen Sınavları", "Instructor Exams")}</h2><p className="mt-1 text-xs text-muted-foreground">{t("Test ve klasik soruları cevapla veya uygulamalı projeni teslim et.", "Answer multiple-choice and written questions or submit your project.")}</p></div>
      {data.allowed && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => change(managed ? "catalog" : "manage")}>{managed ? t("Yayınlanan Sınavlar", "Published Exams") : t("Sınavlarımı Yönet", "Manage My Exams")}</Button><Button size="sm" onClick={() => setEditor("new")}><Plus />{t("Sınav Oluştur", "Create Exam")}</Button></div>}
    </div>
    {managed && !data.allowed && <p className="text-sm text-muted-foreground">{t("Sınav oluşturmak için onaylı eğitmen yetkisi gerekiyor.", "Approved instructor access is required to create exams.")}</p>}
    {!data.exams.length && <p className="rounded-xl bg-secondary p-5 text-sm text-muted-foreground">{managed ? t("Henüz sınav oluşturmadın.", "You haven't created any exams yet.") : t("Henüz eğitmen sınavı yayınlanmadı.", "No instructor exams have been published yet.")}</p>}
    <div className="grid gap-3 sm:grid-cols-2">{data.exams.map(exam => <article key={exam.id} className="min-w-0 rounded-xl border border-border p-4"><div className="flex flex-wrap gap-2 text-xs text-primary"><span>{exam.kind === "quiz" ? t("Sorulu sınav", "Question exam") : t("Uygulamalı proje", "Applied project")}</span>{managed && <span>{exam.status === "published" ? t("Yayında", "Published") : t("Taslak", "Draft")}</span>}</div><h3 data-no-translate className="mt-2 break-words text-sm font-bold">{exam.title}</h3><p data-no-translate className="mt-1 line-clamp-3 text-xs text-muted-foreground">{exam.description}</p><p className="mt-3 text-xs text-muted-foreground"><span data-no-translate>{exam.technology}</span> · {exam.question_count} {exam.kind === "quiz" ? t("soru", "questions") : t("görev", "tasks")} · {t("Önerilen süre:", "Suggested time:")} {exam.duration_minutes} {t("dakika", "minutes")}</p><p className="mt-1 text-xs text-muted-foreground">{exam.level === "beginner" ? t("Başlangıç", "Beginner") : exam.level === "intermediate" ? t("Orta", "Intermediate") : t("İleri", "Advanced")}</p><div className="mt-4 flex flex-wrap gap-2">{managed ? <><Button size="sm" variant="outline" onClick={() => setEditor(exam.id)}><Pencil />{t("Düzenle", "Edit")}</Button>{<Button size="sm" variant="outline" onClick={() => setReview(exam.id)}><Users />{t("Katılımcılar ve Teslimler", "Participants and Submissions")}</Button>}</> : <Button size="sm" onClick={() => setSelected(exam.id)}>{exam.kind === "quiz" ? t("Sınava Başla", "Start Exam") : t("Detaylar ve Teslim", "Details and Submission")}</Button>}</div></article>)}</div>
    <Pager page={page} hasNext={data.hasNext} onChange={value => change(managed ? "manage" : "catalog", value)} />
    {editor && <ExamEditor id={editor} onClose={() => setEditor(null)} />}
    {selected && <ExamParticipation id={selected} onClose={() => setSelected(null)} />}
    {review && <Dialog open onOpenChange={open => !open && setReview(null)}><DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>{t("Sınav Katılımcıları ve Teslimleri", "Exam Participants and Submissions")}</DialogTitle><DialogDescription data-no-translate>{data.exams.find(exam => exam.id === review)?.title ?? t("Katılımcıları ve teslimleri inceleyebilirsin.", "Review participants and submissions.")}</DialogDescription></DialogHeader><ExamReview id={review} exam={data.exams.find(exam => exam.id === review)} /></DialogContent></Dialog>}
  </section>;
}
function ExamReview({ id, exam }: { id: string; exam: InstructorExam | undefined }) {
  const t = useT();
  const detail = useQuery({ queryKey: ["instructor-exam", id, true], queryFn: () => getInstructorExam({ data: { id, managed: true } }), enabled: exam?.kind === "quiz" });
  if (!exam) return <p role="alert">{t("Sınav bulunamadı.", "Exam not found.")}</p>;
  let submissions;
  if (exam.kind === "project") submissions = <ProjectSubmissions id={id} managed />;
  else if (detail.isPending) submissions = <p>{t("Yükleniyor…", "Loading…")}</p>;
  else if (detail.isError || !detail.data) submissions = <p role="alert">{t("Sınav teslimleri yüklenemedi.", "Could not load exam submissions.")}</p>;
  else submissions = detail.data.questions.some(question => question.type === "written") ? <WrittenSubmissions id={id} managed /> : <QuizAttempts id={id} />;
  return <Tabs defaultValue="participants" className="space-y-4">
    <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="participants"><Users className="size-4" />{t("Katılımcılar", "Participants")}</TabsTrigger><TabsTrigger value="submissions"><FileText className="size-4" />{t("Teslimler", "Submissions")}</TabsTrigger></TabsList>
    <TabsContent value="participants"><ExamParticipants id={id} /></TabsContent>
    <TabsContent value="submissions">{submissions}</TabsContent>
  </Tabs>;
}

function ParticipantName({ name, username }: { name: string | null; username: string | null }) {
  const t = useT();
  return <div className="min-w-0"><p className="break-words text-sm font-bold" data-no-translate>{name ?? t("Adı belirtilmemiş", "Name not provided")}</p>{username && name !== username && <p className="break-words text-xs text-muted-foreground" data-no-translate>@{username}</p>}</div>;
}

function ExamParticipants({ id }: { id: string }) {
  const t = useT();
  const [page, setPage] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: ["instructor-participants", id, page, search],
    queryFn: () => listInstructorExamParticipants({ data: { id, page, search } }),
    placeholderData: previous => previous,
  });
  const total = query.data?.total_count ?? 0;
  const matching = query.data?.matching_count ?? 0;
  const hasNext = hasMoreExamParticipants(page, matching);
  return <div className="space-y-4">
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl bg-secondary p-4">
      <div className="flex size-11 items-center justify-center rounded-xl bg-background text-primary"><Users className="size-5" /></div>
      <div className="min-w-0"><p className="text-2xl font-bold" aria-live="polite">{query.isPending ? "…" : total}</p><p className="text-xs text-muted-foreground">{t("toplam katılımcı", "total participants")}</p></div>
    </div>
    <form className="grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={event => { event.preventDefault(); setPage(0); setSearch(searchInput.trim()); }}>
      <Input aria-label={t("Katılımcı ara", "Search participants")} value={searchInput} maxLength={120} placeholder={t("Ad soyad veya kullanıcı adı ara", "Search full name or username")} onChange={event => setSearchInput(event.target.value)} />
      <Button type="submit" variant="outline"><Search />{t("Ara", "Search")}</Button>
    </form>
    {search && <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><p>{matching} {t("kişi bulundu", "people found")}</p><Button size="sm" variant="ghost" onClick={() => { setPage(0); setSearch(""); setSearchInput(""); }}>{t("Aramayı Temizle", "Clear Search")}</Button></div>}
    {query.isPending && <p>{t("Yükleniyor…", "Loading…")}</p>}
    {query.isError && <p role="alert">{t("Katılımcı listesi yüklenemedi.", "Could not load the participant list.")}</p>}
    {query.data && total === 0 && <p className="rounded-xl bg-secondary p-5 text-sm text-muted-foreground">{t("Henüz sınava katılan yok.", "No exam participants yet.")}</p>}
    {query.data && total > 0 && matching === 0 && <p className="rounded-xl bg-secondary p-5 text-sm text-muted-foreground">{t("Aramanla eşleşen katılımcı bulunamadı.", "No participants match your search.")}</p>}
    <div className="space-y-2">{query.data?.participants.map(participant => <article key={participant.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-3 sm:flex sm:justify-between">
      <ParticipantName name={participant.participant_name} username={participant.username} />
      <div className="shrink-0 text-right"><p className="text-xs font-semibold text-primary">{participant.submission_count} {t("teslim", "submissions")}</p><p className="mt-1 text-xs text-muted-foreground">{t("Son katılım:", "Last submission:")} {new Date(participant.last_submitted_at).toLocaleDateString()}</p></div>
    </article>)}</div>
    {query.data && matching > 0 && <Pager page={page} hasNext={hasNext} onChange={setPage} />}
  </div>;
}

function QuizAttempts({ id }: { id: string }) {
  const t = useT();
  const [page, setPage] = useState(0);
  const query = useQuery({ queryKey: ["instructor-attempts", id, page], queryFn: () => listInstructorExamAttempts({ data: { id, page } }) });
  return <div className="space-y-3"><h3 className="text-sm font-bold">{t("Sınava Katılanlar", "Exam Participants")}</h3>{query.isPending && <p>{t("Yükleniyor…", "Loading…")}</p>}{query.isError && <p role="alert">{t("Katılımcılar yüklenemedi.", "Could not load participants.")}</p>}{query.data && !query.data.attempts.length && <p className="text-sm text-muted-foreground">{t("Henüz sınava katılan yok.", "No exam participants yet.")}</p>}{query.data?.attempts.map(attempt => <article key={attempt.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-3"><ParticipantName name={attempt.participant_name} username={attempt.participant_username} /><div className="text-right"><p className="font-bold text-primary">{attempt.score}/100</p><p className="text-xs text-muted-foreground">{attempt.correct_count}/{attempt.total_questions} {t("doğru", "correct")}</p></div><p className="col-span-2 text-xs text-muted-foreground">{new Date(attempt.created_at).toLocaleString()}</p></article>)}{query.data && <Pager page={page} hasNext={query.data.hasNext} onChange={setPage} />}</div>;
}

function Pager({ page, hasNext, onChange }: { page: number; hasNext: boolean; onChange: (page: number) => void }) {
  const t = useT();
  if (!page && !hasNext) return null;
  return <div className="flex items-center justify-end gap-2"><Button size="sm" variant="outline" disabled={!page} onClick={() => onChange(page - 1)}>{t("Önceki", "Previous")}</Button><span className="text-xs">{page + 1}</span><Button size="sm" variant="outline" disabled={!hasNext} onClick={() => onChange(page + 1)}>{t("Sonraki", "Next")}</Button></div>;
}
function ExamEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useT();
  const detail = useQuery({ queryKey: ["instructor-exam", id, true], queryFn: () => getInstructorExam({ data: { id, managed: true } }), enabled: id !== "new" });
  return <Dialog open onOpenChange={open => !open && onClose()}><DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>{id === "new" ? t("Yeni Sınav", "New Exam") : t("Sınavı Düzenle", "Edit Exam")}</DialogTitle><DialogDescription>{t("Sorularını veya görevlerini ekle; taslak olarak kaydet ya da yayınla.", "Add questions or tasks, then save a draft or publish.")}</DialogDescription></DialogHeader>{detail.isError ? <p role="alert">{t("Sınav yüklenemedi.", "Could not load exam.")}</p> : id === "new" || detail.data ? <ExamEditorForm initial={detail.data ? { ...detail.data.exam, questions: detail.data.questions as ExamQuestion[] } : blankExam()} onClose={onClose} /> : <p>{t("Yükleniyor…", "Loading…")}</p>}</DialogContent></Dialog>;
}
function ExamEditorForm({ initial, onClose }: { initial: InstructorExamValues; onClose: () => void }) {
  const t = useT();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const client = useQueryClient();
  const save = useServerFn(saveInstructorExam);
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => { await client.invalidateQueries({ queryKey: ["instructor-exams"] }); await client.invalidateQueries({ queryKey: ["instructor-exam"] }); toast.success(t("Sınav kaydedildi.", "Exam saved.")); onClose(); }, onError: () => setError(t("Sınav kaydedilemedi. Yetkini ve doğrulamayı kontrol edip tekrar dene.", "Could not save. Check your access and verification, then retry.")) });
  function submit(status: "draft" | "published") {
    const values = { ...form, status, questions: form.kind === "quiz" ? form.questions : [], tasks: form.kind === "project" ? form.tasks : [] };
    if (!InstructorExamInput.safeParse(values).success) { setError(t("Başlığı, teknolojiyi ve tüm soru/seçenek veya görev alanlarını doldur. Süre 1–180 dakika olmalı.", "Complete the title, technology and every question/option or task. Time must be 1–180 minutes.")); return; }
    setError(""); mutation.mutate({ data: values });
  }
  const updateQuestion = (index: number, question: ExamQuestion) => setForm({ ...form, questions: form.questions.map((value, i) => i === index ? question : value) });
  return <div className="space-y-4"><label className="block text-sm">{t("Sınav başlığı", "Exam title")}<Input value={form.title} maxLength={140} onChange={e => setForm({ ...form, title: e.target.value })} /></label><label className="block text-sm">{t("Açıklama", "Description")}<Textarea value={form.description} maxLength={4000} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
    <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">{t("Teknoloji", "Technology")}<Input value={form.technology} maxLength={60} onChange={e => setForm({ ...form, technology: e.target.value })} /></label><label className="text-sm">{t("Önerilen süre (dakika)", "Suggested time (minutes)")}<Input type="number" min={1} max={180} value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })} /></label><div><p className="mb-1 text-sm">{t("Seviye", "Level")}</p><Select value={form.level} onValueChange={value => setForm({ ...form, level: value as InstructorExamValues["level"] })}><SelectTrigger aria-label={t("Seviye", "Level")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="beginner">{t("Başlangıç", "Beginner")}</SelectItem><SelectItem value="intermediate">{t("Orta", "Intermediate")}</SelectItem><SelectItem value="advanced">{t("İleri", "Advanced")}</SelectItem></SelectContent></Select></div><div><p className="mb-1 text-sm">{t("Sınav türü", "Exam type")}</p><Select value={form.kind} disabled={!!form.id} onValueChange={value => setForm({ ...form, kind: value as "quiz" | "project" })}><SelectTrigger aria-label={t("Sınav türü", "Exam type")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="quiz">{t("Sorulu sınav (test / klasik)", "Question exam (choice / written)")}</SelectItem><SelectItem value="project">{t("Uygulamalı proje", "Applied project")}</SelectItem></SelectContent></Select></div></div>
    {form.kind === "quiz" ? <div className="space-y-3">{form.questions.map((question, index) => <fieldset key={index} className="rounded-xl border border-border p-3"><legend className="px-1 text-sm font-bold">{t("Soru", "Question")} {index + 1}</legend><Textarea aria-label={`${t("Soru metni", "Question text")} ${index + 1}`} maxLength={1000} value={question.q} onChange={e => updateQuestion(index, { ...question, q: e.target.value })} /><Select value={question.type} onValueChange={value => updateQuestion(index, { ...question, type: value as ExamQuestion["type"], options: value === "written" ? [] : ["", "", "", ""], answer: 0 })}><SelectTrigger className="mt-3" aria-label={`${t("Soru türü", "Question type")} ${index + 1}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="multiple_choice">{t("Çoktan seçmeli", "Multiple choice")}</SelectItem><SelectItem value="written">{t("Klasik (yazılı cevap)", "Written answer")}</SelectItem></SelectContent></Select>{question.type === "written" ? <label className="mt-3 block text-sm">{t("Örnek cevap / değerlendirme notu (yalnızca eğitmen)", "Reference answer / grading note (instructor only)")}<Textarea value={question.reference} maxLength={4000} onChange={e => updateQuestion(index, { ...question, reference: e.target.value })} /></label> : <><div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map((option, optionIndex) => <Input key={optionIndex} aria-label={`${t("Soru", "Question")} ${index + 1} ${t("seçenek", "option")} ${String.fromCharCode(65 + optionIndex)}`} value={option} maxLength={500} onChange={e => updateQuestion(index, { ...question, options: question.options.map((value, i) => i === optionIndex ? e.target.value : value) })} />)}</div><div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-xs">{t("Doğru cevap", "Correct answer")}</span><Select value={String(question.answer)} onValueChange={value => updateQuestion(index, { ...question, answer: Number(value) })}><SelectTrigger className="w-20" aria-label={`${t("Doğru cevap", "Correct answer")} ${index + 1}`}><SelectValue /></SelectTrigger><SelectContent>{[0, 1, 2, 3].map(value => <SelectItem key={value} value={String(value)}>{String.fromCharCode(65 + value)}</SelectItem>)}</SelectContent></Select></div></>}<div className="mt-3"><Button size="sm" variant="ghost" disabled={form.questions.length === 1} onClick={() => setForm({ ...form, questions: form.questions.filter((_, i) => i !== index) })}>{t("Soruyu Kaldır", "Remove Question")}</Button></div></fieldset>)}<Button variant="outline" disabled={form.questions.length >= 50} onClick={() => setForm({ ...form, questions: [...form.questions, blankQuestion()] })}><Plus />{t("Soru Ekle", "Add Question")}</Button></div> : <div className="space-y-3">{form.tasks.map((task, index) => <div key={index} className="flex items-start gap-2"><Textarea aria-label={`${t("Görev", "Task")} ${index + 1}`} value={task} maxLength={1000} onChange={e => setForm({ ...form, tasks: form.tasks.map((value, i) => i === index ? e.target.value : value) })} /><Button variant="ghost" disabled={form.tasks.length === 1} onClick={() => setForm({ ...form, tasks: form.tasks.filter((_, i) => i !== index) })}>{t("Kaldır", "Remove")}</Button></div>)}<Button variant="outline" disabled={form.tasks.length >= 50} onClick={() => setForm({ ...form, tasks: [...form.tasks, ""] })}><Plus />{t("Görev Ekle", "Add Task")}</Button><p className="text-xs text-muted-foreground">{t("Teslim GitHub bağlantısıyla yapılır; otomatik puan verilmez.", "Submissions use GitHub links; no automatic score is awarded.")}</p></div>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex flex-wrap gap-2"><Button variant="outline" disabled={mutation.isPending} onClick={() => submit("draft")}>{t("Taslak Kaydet", "Save Draft")}</Button><Button disabled={mutation.isPending} onClick={() => submit("published")}>{mutation.isPending ? t("Kaydediliyor…", "Saving…") : t("Yayınla", "Publish")}</Button></div></div>;
}
function ExamParticipation({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useT();
  const detail = useQuery({ queryKey: ["instructor-exam", id, false], queryFn: () => getInstructorExam({ data: { id, managed: false } }) });
  return <Dialog open onOpenChange={open => !open && onClose()}><DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle data-no-translate>{detail.data?.exam.title ?? t("Eğitmen Sınavı", "Instructor Exam")}</DialogTitle><DialogDescription data-no-translate>{detail.data?.exam.description ?? t("Sorular yükleniyor.", "Loading questions.")}</DialogDescription></DialogHeader>{detail.isError ? <p role="alert">{t("Sınav açılamadı. Kapatıp yeniden dene.", "Could not open exam. Close and retry.")}</p> : detail.data && (detail.data.exam.kind === "quiz" ? <InstructorQuiz detail={detail.data} /> : <InstructorProject detail={detail.data} />)}</DialogContent></Dialog>;
}
type Detail = Awaited<ReturnType<typeof getInstructorExam>>;
function InstructorQuiz({ detail }: { detail: Detail }) {
  const t = useT();
  const written = detail.questions.some(question => question.type === "written");
  const [answers, setAnswers] = useState<(number | string | null)[]>(detail.questions.map(question => question.type === "written" ? "" : null));
  const client = useQueryClient();
  const submit = useServerFn(submitInstructorExam);
  const submitWritten = useServerFn(submitInstructorWritten);
  const writtenMutation = useMutation({ mutationFn: submitWritten, onSuccess: () => client.invalidateQueries({ queryKey: ["instructor-written"] }) });
  const mutation = useMutation({ mutationFn: submit, onSuccess: () => client.invalidateQueries({ queryKey: ["instructor-results"] }) });
  if (writtenMutation.data) return <p role="status">{t("Cevapların kaydedildi. Eğitmen değerlendirmesi bekleniyor.", "Answers saved. Awaiting instructor review.")}</p>;
  if (mutation.data) return <div><p className="text-3xl font-bold text-primary">{mutation.data.score}/100</p><p className="mt-2 text-sm">{mutation.data.correct_count}/{mutation.data.total_questions} {t("doğru. Sonucun kaydedildi.", "correct. Your result is saved.")}</p></div>;
  return <div className="space-y-4">{detail.questions.map((question, index) => <fieldset key={index} className="rounded-xl border border-border p-3"><legend data-no-translate className="px-1 text-sm font-bold">{index + 1}. {question.q}</legend>{question.type === "written" ? <Textarea aria-label={`${t("Cevabınız", "Your answer")} ${index + 1}`} value={String(answers[index] ?? "")} maxLength={10000} onChange={e => setAnswers(answers.map((answer, i) => i === index ? e.target.value : answer))} /> : <div className="space-y-2">{question.options.map((option, optionIndex) => <label key={optionIndex} className="flex cursor-pointer items-start gap-3 rounded-lg bg-secondary p-3 text-sm"><input className="mt-1 shrink-0" type="radio" name={`answer-${index}`} checked={answers[index] === optionIndex} onChange={() => setAnswers(answers.map((answer, i) => i === index ? optionIndex : answer))} /><span data-no-translate className="break-words">{option}</span></label>)}</div>}</fieldset>)}{(mutation.isError || writtenMutation.isError) && <p role="alert" className="text-sm text-destructive">{t("Sonuç kaydedilemedi. Sınav güncellenmiş olabilir; kapatıp yeniden aç veya doğrulamayı tekrar dene.", "Could not save. The exam may have changed; reopen it or retry verification.")}</p>}<Button disabled={mutation.isPending || writtenMutation.isPending || (written && detail.questions.some((question, index) => question.type === "written" && !String(answers[index] ?? "").trim()))} onClick={() => written ? writtenMutation.mutate({ data: { id: detail.exam.id, version: detail.exam.updated_at, answers } }) : mutation.mutate({ data: { id: detail.exam.id, version: detail.exam.updated_at, answers: answers.map(answer => typeof answer === "number" ? answer : null) } })}>{mutation.isPending ? t("Kaydediliyor…", "Saving…") : t("Sınavı Bitir", "Finish Exam")}</Button></div>;
}
function InstructorProject({ detail }: { detail: Detail }) {
  const t = useT();
  const [githubUrl, setGithubUrl] = useState("");
  const client = useQueryClient();
  const submit = useServerFn(submitInstructorProject);
  const mutation = useMutation({ mutationFn: submit, onSuccess: () => { client.invalidateQueries({ queryKey: ["instructor-submissions", detail.exam.id] }); toast.success(t("Teslim kaydedildi.", "Submission saved.")); } });
  return <div className="space-y-4"><ol className="list-inside list-decimal space-y-2 text-sm" data-no-translate>{detail.exam.tasks.map((task, index) => <li key={index}>{task}</li>)}</ol><p className="text-xs text-muted-foreground">{t("Kodun çalıştırılmaz; eğitmenin teslimini inceleyip geri bildirim verebilir.", "Your code is not executed; your instructor can review it and provide feedback.")}</p><label className="block text-sm">{t("GitHub depo bağlantısı", "GitHub repository URL")}<Input type="url" value={githubUrl} onChange={e => setGithubUrl(e.target.value)} placeholder="https://github.com/user/repository" /></label>{mutation.isError && <p role="alert" className="text-sm text-destructive">{t("Teslim kaydedilemedi. Geçerli bir GitHub depo bağlantısı girip doğrulamayı tamamla.", "Could not save. Enter a valid GitHub repository link and complete verification.")}</p>}<Button disabled={mutation.isPending || !githubUrl.trim()} onClick={() => mutation.mutate({ data: { id: detail.exam.id, githubUrl } })}>{t("Teslimi Kaydet", "Save Submission")}</Button><ProjectSubmissions id={detail.exam.id} managed={false} /></div>;
}
function ProjectSubmissions({ id, managed }: { id: string; managed: boolean }) {
  const t = useT();
  const [page, setPage] = useState(0);
  const query = useQuery({ queryKey: ["instructor-submissions", id, managed, page], queryFn: () => listInstructorProjectSubmissions({ data: { id, managed, page } }) });
  return <div className="space-y-3">{query.isPending && <p>{t("Yükleniyor…", "Loading…")}</p>}{query.isError && <p role="alert">{t("Teslimler yüklenemedi.", "Could not load submissions.")}</p>}{query.data && !query.data.submissions.length && <p className="text-sm text-muted-foreground">{t("Henüz teslim yok.", "No submissions yet.")}</p>}{query.data?.submissions.map(submission => <div key={submission.id} className="rounded-xl border border-border p-3">{managed && <div className="mb-3"><ParticipantName name={submission.participant_name} username={submission.participant_username} /></div>}<a className="block break-all text-sm text-primary underline" data-no-translate href={submission.github_url} target="_blank" rel="noopener noreferrer">{submission.github_url}</a><p className="mt-2 text-xs">{submission.status === "reviewed" ? t("İncelendi", "Reviewed") : t("Teslim Edildi", "Submitted")}</p>{submission.feedback && <p data-no-translate className="mt-2 whitespace-pre-wrap text-sm">{submission.feedback}</p>}{managed && <ReviewForm id={submission.id} examId={id} />}</div>)}{query.data && <Pager page={page} hasNext={query.data.hasNext} onChange={setPage} />}</div>;
}
function ReviewForm({ id, examId }: { id: string; examId: string }) {
  const t = useT();
  const [feedback, setFeedback] = useState("");
  const client = useQueryClient();
  const review = useServerFn(reviewInstructorProject);
  const mutation = useMutation({ mutationFn: review, onSuccess: () => client.invalidateQueries({ queryKey: ["instructor-submissions", examId] }) });
  return <div className="mt-3 space-y-2"><Textarea aria-label={t("Geri bildirim", "Feedback")} value={feedback} maxLength={4000} onChange={e => setFeedback(e.target.value)} />{mutation.isError && <p role="alert" className="text-sm text-destructive">{t("Geri bildirim kaydedilemedi; doğrulamayı tamamlayıp tekrar dene.", "Could not save feedback; complete verification and retry.")}</p>}<Button size="sm" disabled={mutation.isPending || feedback.trim().length < 3} onClick={() => mutation.mutate({ data: { id, examId, feedback } })}>{t("Geri Bildirimi Kaydet", "Save Feedback")}</Button></div>;
}
export function InstructorExamResults() {
  const t = useT();
  const [page, setPage] = useState(0);
  const { data } = useSuspenseQuery(instructorResultsOptions(page));
  return <section className="card-surface space-y-3 p-4"><h2 className="flex items-center gap-2 text-sm"><FileText className="size-4 text-primary" />{t("Eğitmen Sınavı Sonuçlarım", "My Instructor Exam Results")}</h2>{!data.results.length && <p className="text-sm text-muted-foreground">{t("Henüz eğitmen sınavı sonucun yok.", "You have no instructor exam results yet.")}</p>}{data.results.map(result => <div key={result.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"><div className="min-w-0"><p data-no-translate className="break-words text-sm font-bold">{result.exam_title}</p><p className="text-xs text-muted-foreground">{result.correct_count}/{result.total_questions} {t("doğru", "correct")}</p></div><span className="shrink-0 font-bold text-primary">{result.score}/100</span></div>)}<Pager page={page} hasNext={data.hasNext} onChange={setPage} /><WrittenSubmissions managed={false} /></section>;
}

function WrittenSubmissions({ id, managed }: { id?: string; managed: boolean }) {
  const t = useT();
  const [page, setPage] = useState(0);
  const query = useQuery({ queryKey: ["instructor-written", id, managed, page], queryFn: () => listInstructorWritten({ data: { ...(id ? { id } : {}), managed, page } }) });
  return <div className="space-y-3"><h3 className="text-sm font-bold">{t("Klasik Sınav Cevapları", "Written Exam Answers")}</h3>{query.isPending && <p>{t("Yükleniyor…", "Loading…")}</p>}{query.isError && <p role="alert">{t("Cevaplar yüklenemedi.", "Could not load answers.")}</p>}{query.data && !query.data.submissions.length && <p className="text-sm text-muted-foreground">{t("Henüz klasik sınav teslimi yok.", "No written exam submissions yet.")}</p>}{query.data?.submissions.map(submission => {
    const questions = submission.questions as { q: string; options: string[] }[];
    const answers = submission.answers as (string | number | null)[];
    return <article key={submission.id} className="space-y-3 rounded-xl border border-border p-3"><h4 data-no-translate className="break-words font-bold">{submission.exam_title}</h4>{managed && <ParticipantName name={submission.participant_name} username={submission.participant_username} />}{questions.map((question, index) => <div key={index} data-no-translate className="whitespace-pre-wrap break-words text-sm"><p className="font-semibold">{index + 1}. {question.q}</p><p>{typeof answers[index] === "number" ? question.options[answers[index] as number] : answers[index] || "—"}</p></div>)}<p className="text-sm text-primary">{submission.status === "reviewed" ? `${submission.score}/100` : t("Eğitmen değerlendirmesi bekleniyor", "Awaiting instructor review")}</p>{submission.feedback && <p data-no-translate className="whitespace-pre-wrap break-words text-sm">{submission.feedback}</p>}{managed && id && <WrittenReviewForm id={submission.id} examId={id} />}</article>;
  })}{query.data && <Pager page={page} hasNext={query.data.hasNext} onChange={setPage} />}</div>;
}
function WrittenReviewForm({ id, examId }: { id: string; examId: string }) {
  const t = useT();
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const client = useQueryClient();
  const review = useServerFn(reviewInstructorWritten);
  const mutation = useMutation({ mutationFn: review, onSuccess: () => client.invalidateQueries({ queryKey: ["instructor-written"] }) });
  return <div className="space-y-2"><label className="block text-sm">{t("Puan (0–100)", "Score (0–100)")}<Input type="number" min={0} max={100} value={score} onChange={e => setScore(e.target.value)} /></label><label className="block text-sm">{t("Değerlendirme", "Assessment")}<Textarea value={feedback} maxLength={4000} onChange={e => setFeedback(e.target.value)} /></label>{mutation.isError && <p role="alert">{t("Değerlendirme kaydedilemedi. Doğrulamayı tamamlayıp yeniden dene.", "Could not save assessment. Complete verification and retry.")}</p>}<Button disabled={mutation.isPending || score === "" || !Number.isInteger(Number(score)) || Number(score) < 0 || Number(score) > 100 || feedback.trim().length < 3} onClick={() => mutation.mutate({ data: { id, examId, score: Number(score), feedback } })}>{t("Değerlendirmeyi Kaydet", "Save Assessment")}</Button></div>;
}
