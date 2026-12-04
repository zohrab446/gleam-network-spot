import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Building2, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { getJob, listOpenJobs } from '@/lib/jobs.functions';
import { JobApply } from './JobApply';
import { CareerLayout, Section } from './CareerLayout';
export function JobsPage() {
  const [query,setQuery]=useState(''); const [filter,setFilter]=useState('Tümü');
  const listFn=useServerFn(listOpenJobs); const all=useQuery({queryKey:['jobs','open'],queryFn:()=>listFn()});
  const jobs=(all.data??[]).filter((j)=>(filter==='Tümü'||j.type===filter)&&`${j.title} ${j.company} ${j.location}`.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')));
  return <CareerLayout><header><h1 className="mt-2 text-3xl">İş İlanları</h1></header><div className="flex flex-wrap items-center gap-3"><label className="flex min-w-0 flex-1 items-center gap-2"><Search className="size-5 text-muted-foreground"/><Input aria-label="İlan ara" placeholder="Pozisyon, şirket veya konum" value={query} onChange={(e)=>setQuery(e.target.value)}/></label><div className="flex flex-wrap gap-2">{['Tümü','Tam zamanlı','Staj'].map((f)=><Button key={f} variant={filter===f?'default':'outline'} onClick={()=>setFilter(f)}>{f}</Button>)}</div></div><div className="grid gap-4 md:grid-cols-2">{jobs.map((job)=><article className="rounded-lg border border-border bg-card p-6" key={job.id}><Building2 className="size-9 text-primary"/><p className="mt-4 text-xs text-muted-foreground">{job.company}</p><h2 className="mt-2 text-xl">{job.title}</h2><p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="size-4"/>{job.location} · {job.type}</p><p className="mt-4 text-sm leading-6 text-muted-foreground">{job.description}</p><div className="mt-4 flex flex-wrap gap-2">{job.requirements.map((r)=><span key={r.technology} className="rounded bg-primary-soft px-2 py-1 text-xs text-primary">{r.technology}</span>)}</div><Button asChild className="mt-6"><Link to="/is-ilanlari/$jobId" params={{jobId:job.id}}>İlanı İncele<ArrowRight/></Link></Button></article>)}</div>{!jobs.length&&<p className="py-12 text-center text-muted-foreground">{all.isLoading?'Yükleniyor…':'Şu an yayında ilan yok.'}</p>}</CareerLayout>;
}
export function JobDetail({jobId}: {jobId:string}) {
  const getFn=useServerFn(getJob); const valid=/^[0-9a-f-]{36}$/i.test(jobId); const q=useQuery({queryKey:['jobs',jobId],queryFn:()=>getFn({data:{id:jobId}}),enabled:valid}); const job=q.data;
  if(valid&&q.isLoading)return <CareerLayout><p className="text-sm text-muted-foreground">Yükleniyor…</p></CareerLayout>;
  if(!job)return <CareerLayout><h1 className="text-2xl">İlan bulunamadı</h1><Button asChild variant="outline"><Link to="/is-ilanlari">İlanlara Dön</Link></Button></CareerLayout>;
  return <CareerLayout><Button asChild variant="ghost" className="w-fit"><Link to="/is-ilanlari">← İlanlara Dön</Link></Button><header className="border-b border-border pb-6"><p className="text-sm text-primary">{job.company}</p><h1 className="mt-2 text-3xl">{job.title}</h1><p className="mt-3 text-sm text-muted-foreground">{job.location} · {job.type}</p></header><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"><div className="min-w-0 space-y-6"><Section title="Pozisyon hakkında"><p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{job.description}</p></Section>{job.requirements.length>0&&<Section title="Aranan beceriler"><div className="flex flex-wrap gap-2">{job.requirements.map((r)=><span key={r.technology} className="rounded bg-primary-soft px-2 py-1 text-xs text-primary">{r.technology}</span>)}</div></Section>}</div><aside className="min-w-0"><Section title="CV ile Başvur"><JobApply jobId={job.id}/></Section></aside></div></CareerLayout>;
}
