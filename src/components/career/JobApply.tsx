import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export const APP_STATUS: Record<string, string> = { new: 'Yeni', reviewing: 'İnceleniyor', interview: 'Mülakat', rejected: 'Olumsuz', accepted: 'Kabul' };

export function JobApply({ jobId }: { jobId: string }) {
  const qc = useQueryClient();
  const mine = useQuery({ queryKey: ['my-application', jobId], queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const { data } = await supabase.from('job_applications').select('id,status,created_at').eq('job_id', jobId).eq('applicant_id', u.user.id).maybeSingle();
    return { app: data, email: u.user.email ?? '' };
  } });
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null); const [busy, setBusy] = useState(false);

  if (mine.isLoading) return <p className="text-sm text-muted-foreground">Yükleniyor…</p>;
  if (mine.data?.app) return <div className="space-y-2 text-sm"><p className="flex items-center gap-2 font-semibold text-success"><FileText className="size-4" />Başvurun gönderildi</p><p className="text-muted-foreground">Durum: {APP_STATUS[mine.data.app.status] ?? mine.data.app.status}</p></div>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { toast.error('CV dosyanı (PDF) seç.'); return; }
    if (file.type !== 'application/pdf') { toast.error('CV yalnızca PDF olabilir.'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('CV en fazla 5 MB olabilir.'); return; }
    setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser(); if (!u.user) throw new Error('Giriş yapmalısın.');
      const path = `${u.user.id}/${crypto.randomUUID()}.pdf`;
      const up = await supabase.storage.from('job-cvs').upload(path, file, { contentType: 'application/pdf' });
      if (up.error) throw new Error('CV yüklenemedi.');
      const { error } = await supabase.from('job_applications').insert({ job_id: jobId, applicant_id: u.user.id, full_name: name.trim(), email: (email || mine.data?.email || '').trim(), cover_note: note.trim(), cv_path: path });
      if (error) { await supabase.storage.from('job-cvs').remove([path]); throw new Error(error.code === '23505' ? 'Bu ilana zaten başvurdun.' : 'Başvuru gönderilemedi.'); }
      toast.success('Başvurun şirkete gönderildi.');
      qc.invalidateQueries({ queryKey: ['my-application', jobId] });
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Başvuru gönderilemedi.'); } finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="space-y-3">
    <div><Label htmlFor="a-name">Ad Soyad</Label><Input id="a-name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
    <div><Label htmlFor="a-email">E-posta</Label><Input id="a-email" type="email" required placeholder={mine.data?.email} value={email || mine.data?.email || ''} onChange={(e) => setEmail(e.target.value)} /></div>
    <div><Label htmlFor="a-note">Ön yazı (isteğe bağlı)</Label><Textarea id="a-note" maxLength={2000} rows={4} value={note} onChange={(e) => setNote(e.target.value)} /></div>
    <div><Label htmlFor="a-cv">CV (PDF, en fazla 5 MB)</Label><Input id="a-cv" type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
    <p className="text-xs text-muted-foreground">CV'n yalnızca ilanı açan şirket ve site yöneticisi tarafından görülebilir.</p>
    <Button type="submit" className="w-full" disabled={busy}><Upload />{busy ? 'Gönderiliyor…' : 'CV ile Başvur'}</Button>
  </form>;
}

export function JobApplications({ jobId }: { jobId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['job-applications', jobId], queryFn: async () => {
    const { data, error } = await supabase.from('job_applications').select('*').eq('job_id', jobId).order('created_at', { ascending: false });
    if (error) throw error; return data ?? [];
  } });
  async function openCv(path: string) {
    const { data, error } = await supabase.storage.from('job-cvs').createSignedUrl(path, 300);
    if (error || !data) { toast.error('CV açılamadı.'); return; }
    window.open(data.signedUrl, '_blank', 'noopener');
  }
  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from('job_applications').update({ status }).eq('id', id);
    if (error) { toast.error('Durum güncellenemedi.'); return; }
    qc.invalidateQueries({ queryKey: ['job-applications', jobId] });
  }
  if (q.isLoading) return <p className="text-[10px] text-muted-foreground">Başvurular yükleniyor…</p>;
  if (!q.data?.length) return <p className="text-[10px] text-muted-foreground">Henüz başvuru yok.</p>;
  return <ul className="space-y-2" data-no-translate>{q.data.map((a) => <li key={a.id} className="rounded-lg bg-muted/50 p-2 text-xs">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><div className="min-w-0"><p className="truncate font-bold">{a.full_name}</p><p className="truncate text-[10px] text-muted-foreground">{a.email} · {new Date(a.created_at).toLocaleDateString('tr-TR')}</p></div>
    <Button size="sm" variant="outline" onClick={() => openCv(a.cv_path)}><FileText />CV</Button></div>
    {a.cover_note && <p className="mt-1 whitespace-pre-wrap text-[11px] text-muted-foreground">{a.cover_note}</p>}
    <select aria-label="Başvuru durumu" className="mt-2 rounded border border-border bg-background px-2 py-1 text-[11px]" value={a.status} onChange={(e) => setStatus(a.id, e.target.value)}>{Object.entries(APP_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
  </li>)}</ul>;
}
