import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Briefcase, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { JobApplications } from "@/components/career/JobApply";
import { deleteJob, listManagedJobs, saveJob } from "@/lib/jobs.functions";

type JobType = "Tam zamanlı" | "Yarı zamanlı" | "Staj";
const EMPTY = { id: undefined as string | undefined, company: "", title: "", location: "", job_type: "Tam zamanlı" as JobType, description: "", requirements: "", status: "open" as "open" | "closed" };
const LEVEL = ["", "Temel", "Orta", "İleri"];

function parseReqs(text: string) {
  return text.split(",").map((p) => p.trim()).filter(Boolean).map((p) => {
    const [tech, lvl] = p.split(":").map((x) => x.trim());
    const n = Math.min(3, Math.max(1, Number(lvl) || 2));
    return { technology: tech ?? p, required: n };
  });
}

function Wrap({ embedded, children }: { embedded: boolean; children: React.ReactNode }) {
  return embedded ? <>{children}</> : <AppShell dashboard>{children}</AppShell>;
}

export function JobManager({ embedded = false }: { embedded?: boolean }) {
  const qc = useQueryClient();
  const listFn = useServerFn(listManagedJobs);
  const saveFn = useServerFn(saveJob);
  const delFn = useServerFn(deleteJob);
  const q = useQuery({ queryKey: ["jobs", "managed"], queryFn: () => listFn() });
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [openApps, setOpenApps] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["jobs"] });

  if (q.isLoading) return <Wrap embedded={embedded}><p className="p-8 text-center text-sm text-muted-foreground">Yükleniyor…</p></Wrap>;
  if (!q.data?.allowed) return <Wrap embedded={embedded}><section className="card-surface mx-auto max-w-md p-8 text-center"><ShieldCheck className="mx-auto size-8 text-muted-foreground" /><h1 className="mt-3 text-lg font-extrabold">Erişim yok</h1><p className="mt-1 text-xs text-muted-foreground">Bu sayfa yalnızca şirket hesaplarına ve adminlere açıktır.</p></section></Wrap>;

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      await saveFn({ data: { ...form, requirements: parseReqs(form.requirements) } });
      toast.success(form.id ? "İlan güncellendi." : "İlan yayınlandı."); setForm(EMPTY); refresh();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Kaydedilemedi."); } finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!confirm("Bu ilan silinsin mi?")) return;
    try { await delFn({ data: { id } }); toast.success("İlan silindi."); if (form.id === id) setForm(EMPTY); refresh(); } catch (err) { toast.error(err instanceof Error ? err.message : "Silinemedi."); }
  }
  const jobs = q.data.jobs;

  return <Wrap embedded={embedded}><div className="space-y-5">
    {!embedded && <section className="cq-dashboard-hero cq-hero"><div className="relative z-10"><span className="rounded-full bg-hero-foreground/20 px-3 py-1 text-[10px] font-bold">{q.data.admin ? "Admin" : "Şirket"}</span><h1 className="mt-3 text-3xl font-extrabold">İlan Yönetimi</h1><p className="mt-2 text-xs text-hero-foreground/85">İş İlanları sayfasında yalnızca burada yayında olan ilanlar görünür.</p></div></section>}
    {embedded && <h2 className="text-xl font-extrabold">İş İlanı Yönetimi</h2>}
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <form onSubmit={submit} className="card-surface min-w-0 space-y-3 p-5"><h2 className="flex items-center gap-2 text-sm"><Briefcase className="size-4 text-primary" />{form.id ? "İlanı Düzenle" : "Yeni İlan"}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="j-company">Şirket adı</Label><Input id="j-company" required minLength={2} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
          <div><Label htmlFor="j-title">Pozisyon</Label><Input id="j-title" required minLength={3} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><Label htmlFor="j-loc">Konum</Label><Input id="j-loc" placeholder="İstanbul · Hibrit" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div><Label>Çalışma tipi</Label><Select value={form.job_type} onValueChange={(v) => setForm({ ...form, job_type: v as JobType })}><SelectTrigger aria-label="Çalışma tipi"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Tam zamanlı">Tam zamanlı</SelectItem><SelectItem value="Yarı zamanlı">Yarı zamanlı</SelectItem><SelectItem value="Staj">Staj</SelectItem></SelectContent></Select></div>
        </div>
        <div><Label htmlFor="j-desc">Açıklama</Label><Textarea id="j-desc" rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div><Label htmlFor="j-req">Teknik gereksinimler</Label><Input id="j-req" placeholder="React:3, CSS:2, Git:1" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} /><p className="mt-1 text-[10px] text-muted-foreground">Virgülle ayır. Seviye: 1 Temel · 2 Orta · 3 İleri</p></div>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.status === "open"} onChange={(e) => setForm({ ...form, status: e.target.checked ? "open" : "closed" })} />Yayında</label>
        <div className="flex gap-2"><Button type="submit" disabled={busy} className="flex-1">{busy ? "Kaydediliyor…" : form.id ? "Değişiklikleri Kaydet" : "İlanı Yayınla"}</Button>{form.id && <Button type="button" variant="outline" onClick={() => setForm(EMPTY)}>Vazgeç</Button>}</div>
      </form>
      <section className="card-surface min-w-0 p-5"><h2 className="text-sm">{q.data.admin ? "Tüm ilanlar" : "İlanlarım"} ({jobs.length})</h2>
        {!jobs.length && <p className="mt-4 text-xs text-muted-foreground">Henüz ilan eklenmedi.</p>}
        <ul className="mt-3 space-y-2">{jobs.map((j) => <li key={j.id} className="rounded-xl border border-border p-3"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0"><p className="truncate text-xs font-bold">{j.title}</p><p className="truncate text-[10px] text-muted-foreground">{j.company} · {j.type} · {j.status === "open" ? "Yayında" : "Kapalı"}</p><p className="truncate text-[10px] text-muted-foreground">{j.requirements.map((r) => `${r.technology} (${LEVEL[r.required]})`).join(", ")}</p></div>
          <div className="flex shrink-0 gap-1">{j.status === "open" && <Button asChild size="sm" variant="ghost"><Link to="/is-ilanlari/$jobId" params={{ jobId: j.id }}>Gör</Link></Button>}<Button size="icon" variant="ghost" aria-label="Düzenle" onClick={() => setForm({ id: j.id, company: j.company, title: j.title, location: j.location, job_type: j.type as JobType, description: j.description, requirements: j.requirements.map((r) => `${r.technology}:${r.required}`).join(", "), status: j.status as "open" | "closed" })}><Pencil /></Button><Button size="icon" variant="ghost" aria-label="Sil" onClick={() => remove(j.id)}><Trash2 /></Button></div></div>
          <Button size="sm" variant="link" className="px-0" onClick={() => setOpenApps(openApps === j.id ? null : j.id)}>{openApps === j.id ? "Başvuruları gizle" : "Başvuruları gör"}</Button>
          {openApps === j.id && <JobApplications jobId={j.id} />}
        </li>)}</ul>
      </section>
    </div>
  </div></Wrap>;
}
