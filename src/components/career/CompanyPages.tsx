import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Briefcase, Download, FileText, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { listManagedJobs } from "@/lib/jobs.functions";
import { CareerLayout, Section, Stat } from "./CareerLayout";
import { APP_STATUS, JobApplications } from "./JobApply";

function downloadReport(rows: string[][], name: string) {
  const csv = "\uFEFF" + rows.map((row) => row.map((cell) => '"' + cell.replaceAll('"', '""') + '"').join(";")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = name; anchor.click(); URL.revokeObjectURL(url);
}

function useManagedJobs() {
  const list = useServerFn(listManagedJobs);
  return useQuery({ queryKey: ["managed-jobs"], queryFn: () => list() });
}

export function CompanyDashboard() {
  const jobsQuery = useManagedJobs();
  const applicationsQuery = useQuery({ queryKey: ["company-applications"], queryFn: async () => {
    const { data, error } = await supabase.from("job_applications").select("id,job_id,status,created_at").order("created_at", { ascending: false }).limit(500);
    if (error) throw new Error("Başvurular yüklenemedi.");
    return data ?? [];
  } });
  const jobs = jobsQuery.data?.jobs ?? [];
  const applications = applicationsQuery.data ?? [];
  const activeJobs = jobs.filter((job) => job.status === "open");
  const interviews = applications.filter((application) => application.status === "interview").length;
  const accepted = applications.filter((application) => application.status === "accepted").length;

  return <CareerLayout company><header className="flex flex-wrap items-center justify-between gap-4"><div><span className="text-xs font-bold text-primary">ŞİRKET PANELİ</span><h1 className="mt-2 text-3xl">İlan ve Başvuru Yönetimi</h1><p className="mt-2 text-sm text-muted-foreground">Yalnızca yönettiğin ilanlara yapılan gerçek başvurular gösterilir.</p></div><Button asChild><Link to="/ilan-yonetimi"><Plus />İlan Yönetimi</Link></Button></header>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat value={activeJobs.length} label="Açık ilan" /><Stat value={applications.length} label="Toplam başvuru" /><Stat value={interviews} label="Mülakat aşaması" /><Stat value={accepted} label="Kabul edilen" /></div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"><div className="min-w-0 space-y-6"><Section title="İlanların" action={<Button asChild variant="ghost" size="sm"><Link to="/ilan-yonetimi">Tümünü yönet<ArrowRight /></Link></Button>}>
      {jobsQuery.isPending ? <p>Yükleniyor…</p> : jobs.length ? jobs.slice(0, 6).map((job) => <article key={job.id} className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-5"><div><p className="text-xs text-muted-foreground">{job.status === "open" ? "Açık" : "Kapalı"} · {job.type}</p><h3 className="mt-2">{job.title}</h3><p className="mt-2 text-xs text-muted-foreground">{job.company} · {job.location}</p></div><Button asChild variant="outline"><Link to="/adaylar">Başvuruları İncele<ArrowRight /></Link></Button></article>) : <p className="text-sm text-muted-foreground">Henüz ilan eklemedin.</p>}
    </Section><Section title="Başvuru durumları"><div className="grid gap-3 md:grid-cols-4">{Object.entries(APP_STATUS).map(([status, label]) => <div key={status} className="rounded-lg border border-border bg-card p-4"><p className="text-2xl font-extrabold text-primary">{applications.filter((application) => application.status === status).length}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>)}</div></Section></div>
    <aside className="min-w-0 space-y-6"><Section title="Aday başvuruları"><Users className="size-8 text-primary" /><p className="mt-3 text-sm leading-6 text-muted-foreground">Adayların yalnızca başvururken paylaştığı bilgiler ve CV dosyaları görüntülenir.</p><Button asChild variant="outline" className="mt-4"><Link to="/adaylar">Başvurulara Git<ArrowRight /></Link></Button></Section><Section title="Rapor"><p className="mb-4 text-xs text-muted-foreground">Rapor, yönettiğin ilanlara yapılan başvuruların ilan ve durum bilgilerini içerir.</p><Button variant="outline" disabled={!applications.length} onClick={() => downloadReport([["İlan", "Durum", "Başvuru tarihi"], ...applications.map((application) => [jobs.find((job) => job.id === application.job_id)?.title ?? "İlan", APP_STATUS[application.status] ?? application.status, new Date(application.created_at).toLocaleDateString("tr-TR")])], "is-basvurulari.csv")}><Download />CSV Raporu İndir</Button></Section></aside></div>
  </CareerLayout>;
}

export function CandidatesPage() {
  const jobsQuery = useManagedJobs();
  const [selected, setSelected] = useState("");
  const jobs = jobsQuery.data?.jobs ?? [];
  const jobId = selected || jobs[0]?.id || "";
  const job = jobs.find((item) => item.id === jobId);
  return <CareerLayout company><header><span className="text-xs font-bold text-primary">GERÇEK BAŞVURULAR</span><h1 className="mt-2 text-3xl">İlan Başvuruları</h1><p className="mt-2 text-sm text-muted-foreground">Adayların paylaştığı CV, ön yazı ve başvuru durumunu yönet.</p></header>
    {jobsQuery.isPending ? <p>Yükleniyor…</p> : jobs.length ? <><Select value={jobId} onValueChange={setSelected}><SelectTrigger className="w-full sm:max-w-md" aria-label="İlan seç"><SelectValue /></SelectTrigger><SelectContent>{jobs.map((item) => <SelectItem key={item.id} value={item.id}>{item.title} · {item.company}</SelectItem>)}</SelectContent></Select>
      {job && <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]"><Section title="Başvuran adaylar"><JobApplications jobId={job.id} /></Section><aside><Section title="İlan bilgisi"><Briefcase className="size-7 text-primary" /><h2 className="mt-3 text-lg">{job.title}</h2><p className="mt-2 text-sm text-muted-foreground">{job.location} · {job.type}</p><div className="mt-4 flex flex-wrap gap-2">{job.requirements.map((requirement) => <span key={requirement.technology} className="rounded-full bg-primary-soft px-2 py-1 text-xs text-primary">{requirement.technology}</span>)}</div><p className="mt-4 text-xs leading-5 text-muted-foreground">Başvuru durumu bir süreç kaydıdır; otomatik işe alım veya ret kararı üretilmez.</p><Button asChild variant="outline" className="mt-4"><Link to="/is-ilanlari/$jobId" params={{ jobId: job.id }}><FileText />İlanı Gör</Link></Button></Section></aside></div>}
    </> : <div className="py-12 text-center"><Briefcase className="mx-auto size-10 text-muted-foreground" /><h2 className="mt-4 text-xl">Önce bir ilan oluştur</h2><Button asChild className="mt-4"><Link to="/ilan-yonetimi"><Plus />İlan Ekle</Link></Button></div>}
  </CareerLayout>;
}
