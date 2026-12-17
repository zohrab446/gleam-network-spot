import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, ExternalLink, Github, ShieldCheck, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProfile, useProgress } from "@/hooks/useGameData";
import { useUserProjects } from "@/hooks/useProjects";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { CareerLayout, Section, Stat } from "./CareerLayout";
import mascot from "@/assets/mascot.png";

export function StudentCareer() {
  const { user } = useAuth();
  const profile = useProfile();
  const progress = useProgress();
  const projects = useUserProjects(user?.id);
  const records = useQuery({ queryKey: ["career-records", user?.id], enabled: !!user, queryFn: async () => {
    const [exams, applications] = await Promise.all([
      supabase.from("exam_attempts").select("id", { count: "exact", head: true }),
      supabase.from("job_applications").select("id", { count: "exact", head: true }),
    ]);
    if (exams.error || applications.error) throw new Error("Kariyer kayıtları yüklenemedi.");
    return { exams: exams.count ?? 0, applications: applications.count ?? 0 };
  } });
  const lessons = progress.data ?? [];
  const portfolio = projects.data ?? [];
  const techs = ["HTML", "CSS", "JavaScript", "React", "Python", "Java"];
  return <CareerLayout>
    <section className="relative overflow-hidden bg-primary-soft px-5 py-8 sm:px-8"><div className="relative z-10 max-w-2xl sm:pr-36"><span className="text-xs font-bold text-primary">KARİYER MERKEZİ</span><h1 className="mt-3 text-3xl font-extrabold">Öğrenme ve Başvuru Kayıtların</h1><p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">{profile.data?.username ?? "Kodcu"}, gerçek ders, proje, sınav ve iş başvurusu kayıtlarını bir arada gör.</p><Button asChild className="mt-5"><Link to="/projeler"><Github />Portföyüme Git<ArrowRight /></Link></Button></div><img src={mascot} alt="Bilgisayarıyla çalışan CodeQuest karakteri" className="absolute bottom-0 right-4 hidden w-48 object-contain sm:block" /></section>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"><div className="min-w-0 space-y-6">
      <Section title="Hesap özeti" action={<span className="text-xs text-muted-foreground">Yalnızca gerçek kayıtlar</span>}>
        {progress.isError || projects.isError || records.isError ? <p role="alert" className="text-destructive">Kayıtlar yüklenemedi. <Button variant="ghost" onClick={() => { void progress.refetch(); void projects.refetch(); void records.refetch(); }}>Tekrar dene</Button></p> : progress.isPending || projects.isPending || records.isPending ? <p role="status">Kayıtlar yükleniyor…</p> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Stat value={lessons.length} label="Tamamlanan ders" /><Stat value={portfolio.length} label="Portföy projesi" /><Stat value={portfolio.filter((project) => project.github).length} label="GitHub bağlantılı proje" /><Stat value={records.data?.exams ?? 0} label="Kayıtlı sınav" /></div>}
      </Section>
      <Section title="Teknik ders kayıtları"><div className="space-y-3">{techs.map((technology) => { const count = lessons.filter((lesson) => lesson.language.toLowerCase() === technology.toLowerCase()).length; return <article key={technology} className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-[1fr_1fr_1fr]"><div><h3 className="text-sm">{technology}</h3><p className="mt-1 text-xs text-muted-foreground">{count} tamamlanan ders</p></div><div><p className="text-xs text-muted-foreground">Kanıtlanmış seviye</p><p className="mt-1 text-sm font-semibold">Bağımsız değerlendirme yok</p></div><div><p className="text-xs text-muted-foreground">Kayıt açıklaması</p><p className="mt-1 text-xs text-warning-foreground">{count ? "Ders tamamlama kaydı var" : "Henüz ders kaydı yok"}</p></div></article>; })}</div><p className="mt-3 text-xs leading-5 text-muted-foreground">Ders tamamlama, tek başına teknik yetkinlik veya işe uygunluk anlamına gelmez.</p></Section>
      <div className="grid gap-6 md:grid-cols-2"><Section title="Güçlü kanıtlar"><p className="flex items-start gap-2 text-sm"><CheckCircle2 className="size-5 shrink-0 text-success" />{portfolio.length ? "Ürettiğin projeler portföyünde görünür." : lessons.length ? "Öğrenme yolculuğunda kayıtlı ilerlemen var." : "Henüz kayıtlı kanıt yok."}</p></Section><Section title="Sonraki gelişim adımı"><p className="text-sm leading-6 text-muted-foreground">Projelerine test, erişilebilirlik ve dokümantasyon ekleyerek kanıtlarını güçlendir.</p></Section></div>
      <Section title="Kanıt kaynakları"><div className="grid gap-3 sm:grid-cols-2">{portfolio.slice(0, 4).map((project) => <article className="rounded-lg border border-border bg-card p-4" key={project.id}><Github className="size-5 text-primary" /><h3 className="mt-3 break-words text-sm">{project.title}</h3><p className="mt-2 text-xs text-muted-foreground">{project.github ? "Kullanıcının eklediği GitHub bağlantısı · bağımsız doğrulama yok" : "Kullanıcının eklediği proje · GitHub bağlantısı yok"}</p></article>)}<article className="rounded-lg border border-border bg-card p-4"><Trophy className="size-5 text-coin" /><h3 className="mt-3 text-sm">Sınav kayıtları</h3><p className="mt-2 text-xs text-muted-foreground">{records.data?.exams ?? 0} sunucuda puanlanmış test sonucu</p><Button asChild variant="ghost" size="sm" className="mt-2 px-0"><Link to="/sinavlar">Sınavlara Git<ArrowRight /></Link></Button></article></div>{!portfolio.length && <p className="mt-3 text-sm text-muted-foreground">Henüz portföy projesi eklenmedi.</p>}</Section>
      <Section title="4 haftalık gelişim önerisi" action={<span className="text-xs text-muted-foreground">Öneri · AI değerlendirmesi değildir</span>}><ol className="grid gap-3 sm:grid-cols-2">{["Temel bilgilerini gözden geçir ve eksik dersleri tamamla.", "Küçük bir proje geliştir ve GitHub bağlantısını ekle.", "Test, erişilebilirlik ve dokümantasyon ekle.", "Projeni mülakatta anlatmak için teknik kararlarını yaz."].map((task, index) => <li key={task} className="rounded-lg border border-border bg-card p-4"><span className="text-xs font-bold text-primary">{index + 1}. HAFTA</span><p className="mt-2 text-sm leading-6">{task}</p></li>)}</ol><Button asChild variant="outline" className="mt-4"><Link to="/ogren">Öğrenmeye Devam Et<ArrowRight /></Link></Button></Section>
    </div>
    <aside className="min-w-0 space-y-6"><Section title="Herkese açık profil"><ShieldCheck className="size-8 text-primary" /><p className="mt-3 text-sm leading-6 text-muted-foreground">Profil sayfasında kullanıcı adın, seviyen, rozetlerin ve eklediğin projeler görünür. E-posta, CV ve iş başvuruların herkese açık değildir.</p>{profile.data?.username && <Button asChild variant="outline" className="mt-4"><Link to="/u/$username" params={{ username: profile.data.username }}><ExternalLink />Profilimi Görüntüle</Link></Button>}</Section><Section title="İş başvurularım"><p className="text-3xl font-extrabold text-primary">{records.data?.applications ?? 0}</p><p className="mt-2 text-sm text-muted-foreground">CV ile gönderilmiş gerçek başvuru</p><Button asChild variant="outline" className="mt-4"><Link to="/davetler">Başvurularımı Takip Et<ArrowRight /></Link></Button></Section><Section title="Bir sonraki adım"><Target className="size-8 text-primary" /><p className="mt-3 text-sm leading-6">Açık ilanları incele ve uygun olduğunu düşündüğün role CV’nle başvur.</p><Button asChild variant="ghost" className="mt-3"><Link to="/is-ilanlari">İş İlanlarını İncele<ArrowRight /></Link></Button></Section></aside>
    </div>
  </CareerLayout>;
}
