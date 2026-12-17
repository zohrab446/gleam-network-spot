import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Briefcase, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { CareerLayout, Section, Stat } from "./CareerLayout";
import { APP_STATUS } from "./JobApply";

export function InvitationsPage() {
  const query = useQuery({ queryKey: ["my-job-applications"], queryFn: async () => {
    const { data, error } = await supabase.from("job_applications").select("id,job_id,status,cover_note,created_at,job_postings(title,company,location)").order("created_at", { ascending: false });
    if (error) throw new Error("Başvuruların yüklenemedi.");
    return data ?? [];
  } });
  const applications = query.data ?? [];
  const active = applications.filter((application) => !["accepted", "rejected"].includes(application.status)).length;
  const interviews = applications.filter((application) => application.status === "interview").length;
  return <CareerLayout><header><span className="text-xs font-bold text-primary">KARİYER KAYITLARIM</span><h1 className="mt-2 text-3xl">İş Başvurularım</h1><p className="mt-3 text-sm text-muted-foreground">CV ile gönderdiğin gerçek başvurular ve şirketin güncellediği durumlar.</p></header>
    <div className="grid grid-cols-3 gap-3"><Stat value={applications.length} label="Toplam başvuru" /><Stat value={active} label="Aktif süreç" /><Stat value={interviews} label="Mülakat" /></div>
    <Section title="Başvurular" action={<Button asChild variant="outline" size="sm"><Link to="/is-ilanlari">İlanları İncele<ArrowRight /></Link></Button>}>
      {query.isPending ? <p>Yükleniyor…</p> : query.isError ? <p role="alert" className="text-destructive">Başvurular yüklenemedi. <Button variant="ghost" onClick={() => void query.refetch()}>Tekrar dene</Button></p> : applications.length ? <div className="space-y-3">{applications.map((application) => {
        const job = Array.isArray(application.job_postings) ? application.job_postings[0] : application.job_postings;
        return <article key={application.id} className="rounded-lg border border-border bg-card p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{job?.company ?? "Şirket"}</p><h2 className="mt-2 text-lg">{job?.title ?? "İlan"}</h2><p className="mt-1 text-xs text-muted-foreground">{job?.location} · {new Date(application.created_at).toLocaleDateString("tr-TR")}</p></div><span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">{APP_STATUS[application.status] ?? application.status}</span></div>{application.cover_note && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{application.cover_note}</p>}<Button asChild variant="outline" size="sm" className="mt-4"><Link to="/is-ilanlari/$jobId" params={{ jobId: application.job_id }}><FileText />İlanı Gör</Link></Button></article>;
      })}</div> : <div className="py-12 text-center"><Briefcase className="mx-auto size-10 text-muted-foreground" /><h2 className="mt-4 text-xl">Henüz başvuru yapmadın</h2><p className="mt-2 text-sm text-muted-foreground">Bir ilanı açıp PDF CV’nle başvurabilirsin.</p><Button asChild className="mt-4"><Link to="/is-ilanlari">İş İlanlarına Git<ArrowRight /></Link></Button></div>}
    </Section>
  </CareerLayout>;
}
