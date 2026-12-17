import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Code2, Crown, Folder, LockKeyhole, Route as RouteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Profile, Progress } from "@/hooks/useGameData";
import { LESSONS, MAX_LEVEL, TRACKS, nextLevelInTrack } from "@/data/lessons";
import { PRO_PROJECTS } from "@/lib/pro-career";
import { useT } from "@/lib/i18n";
import mascot from "@/assets/mascot.png";
import { CodeAnalysisCard } from "@/components/CodeAnalysisCard";
import { CvTool, InterviewTool } from "@/components/ProTools";

const PLAN_GROUPS = [
  { title: "HTML & CSS Temelleri", en: "HTML & CSS Foundations", tracks: ["html", "css"] },
  { title: "JavaScript Temelleri", en: "JavaScript Foundations", tracks: ["javascript"] },
  { title: "React ile Arayüz Geliştirme", en: "Interface Development with React", tracks: ["react"] },
  { title: "Python ile Programlama", en: "Programming with Python", tracks: ["python"] },
  { title: "C++ ve Java", en: "C++ and Java", tracks: ["cpp", "java"] },
] as const;

export function ProWorkspace({ profile, pro, progress }: { profile: Profile; pro: boolean; progress: Progress[] }) {
  const t = useT();
  const [projectId, setProjectId] = useState<string | null>(null);
  const completedLevels = new Set(progress.map((item) => item.level));
  const validCompleted = LESSONS.filter((lesson) => completedLevels.has(lesson.level)).length;
  const completion = Math.round((validCompleted / MAX_LEVEL) * 100);
  const plan = PLAN_GROUPS.map((group) => {
    const tracks = TRACKS.filter((track) => (group.tracks as readonly string[]).includes(track.id));
    const total = tracks.reduce((sum, track) => sum + track.to - track.from + 1, 0);
    const done = tracks.reduce((sum, track) => sum + Array.from({ length: track.to - track.from + 1 }, (_, i) => track.from + i).filter((level) => completedLevels.has(level)).length, 0);
    const nextTrack = tracks.find((track) => Array.from({ length: track.to - track.from + 1 }, (_, i) => track.from + i).some((level) => !completedLevels.has(level))) ?? tracks[0];
    return { ...group, done, total, nextLevel: nextTrack ? nextLevelInTrack(nextTrack, completedLevels) : 1 };
  });
  const currentPlan = plan.findIndex((item) => item.done < item.total);
  const selectedProject = PRO_PROJECTS.find((item) => item.id === projectId) ?? null;
  const upgrade = () => document.getElementById("plans-heading")?.scrollIntoView({ behavior: "smooth" });

  return <div className="cq-dashboard-grid">
    <div className="min-w-0 space-y-5">
      <section className="cq-hero cq-dashboard-hero">
        <img src={mascot} alt={t("CodeQuest Pro maskotu", "CodeQuest Pro mascot")} className="cq-dashboard-mascot" />
        <div className="relative z-10 max-w-[65%] max-sm:max-w-full">
          <p className="flex items-center gap-2 font-bold"><Crown className="text-coin" />CodeQuest Pro</p>
          <h1 className="mt-3 text-3xl font-extrabold">{t("Daha hızlı öğren. Daha ileri git.", "Learn faster. Go further.")}</h1>
          <p className="mt-3 text-sm leading-6 opacity-90">{t("Sınırsız enerji, reklamsız öğrenme ve 2x coin ile hedeflerine odaklan.", "Focus on your goals with unlimited energy, ad-free learning and 2x coins.")}</p>
          <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">{([[Code2, "AI Kod Analizi", "AI Code Analysis"], [RouteIcon, "Kişisel Plan", "Personal Plan"], [Folder, "Gerçek Projeler", "Real Projects"], [RouteIcon, "Mülakat Simülasyonu", "Interview Simulation"], [RouteIcon, "CV Analizi", "CV Analysis"]] as const).map(([Icon, label, en]) => <div key={label} className="flex flex-col items-center gap-1 text-center text-[10px] font-semibold"><span className="flex size-10 items-center justify-center rounded-xl bg-card/20"><Icon className="size-5" /></span>{t(label, en)}</div>)}</div>
        </div>
      </section>
      <CodeAnalysisCard pro={pro} onUpgrade={upgrade} />
      <div className="grid gap-5 sm:grid-cols-2"><InterviewTool pro={pro} onUpgrade={upgrade} />
        <section className="space-y-3"><h2 className="flex items-center gap-2 text-base"><Folder className="text-primary" />{t("Gerçekçi Proje Görevleri", "Practical Project Briefs")}</h2><div className="rounded-xl border border-border bg-card p-5"><p className="text-xs text-muted-foreground">{t("Tamamlanabilir görev listeleri · Portföyüne ekle", "Actionable task lists · Add to your portfolio")}</p><h3 className="mt-4 text-sm">{PRO_PROJECTS[0].title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{PRO_PROJECTS[0].description}</p><div className="mt-3 flex flex-wrap gap-2 text-xs text-primary">{PRO_PROJECTS[0].tech.map((tech) => <span key={tech}>{tech}</span>)}<span>{PRO_PROJECTS[0].tasks.length} {t("görev", "tasks")}</span></div><Button variant="outline" className="mt-4 w-full" onClick={() => pro ? setProjectId(PRO_PROJECTS[0].id) : upgrade()}>{pro ? <Folder /> : <LockKeyhole />}{pro ? t("Görev Brief’ini Aç", "Open Project Brief") : t("Pro'ya Geç", "Upgrade to Pro")}</Button></div></section>
      </div>
      {pro && <section className="grid gap-3 sm:grid-cols-2">{PRO_PROJECTS.slice(1).map((project) => <button key={project.id} className="rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary" onClick={() => setProjectId(project.id)}><Folder className="size-5 text-primary" /><h3 className="mt-3 text-sm">{project.title}</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">{project.description}</p><span className="mt-3 flex items-center gap-1 text-xs font-bold text-primary">{project.tasks.length} {t("görevi incele", "tasks to review")}<ArrowRight className="size-3" /></span></button>)}</section>}
    </div>
    <aside className="min-w-0 space-y-5">
      <section className="space-y-3"><h2 className="flex items-center gap-2 text-lg"><Crown className="text-coin" />{pro ? t("Pro Üyeliğin Aktif", "Your Pro Membership is Active") : t("CodeQuest Pro'ya Geç", "Upgrade to CodeQuest Pro")}</h2><div className="rounded-xl border border-border bg-card p-5"><strong className="text-sm">{pro ? profile.pro_plan === "trial" ? t("7 günlük deneme", "7-day trial") : "CodeQuest Pro" : t("Daha fazlasına hazır mısın?", "Ready for more?")}</strong><p className="mt-2 text-xs leading-6 text-muted-foreground">{pro ? profile.pro_expires_at ? `${t("Üyelik bitişi", "Membership ends")}: ${new Date(profile.pro_expires_at).toLocaleDateString("tr-TR")}` : t("Sınırsız süreli erişim", "Unlimited-duration access") : t("Sınırsız enerji ve 2x coin.", "Unlimited energy and 2x coins.")}</p><Button variant="outline" size="sm" className="mt-3" onClick={upgrade}>{t("Planları Gör", "View Plans")}</Button></div><div className="grid grid-cols-2 gap-3">{[[t("Ders", "Lessons"), validCompleted], [t("Seviye", "Level"), profile.level], [t("Seri", "Streak"), `${profile.streak} ${t("gün", "days")}`], ["Coin", profile.coins.toLocaleString("tr-TR")]].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><strong className="mt-2 block text-xl text-primary">{value}</strong></div>)}</div></section>
      <section className="space-y-3"><h2 className="text-base">{t("Kişisel Öğrenme Planın", "Your Personal Learning Plan")}</h2><div className="rounded-xl border border-border bg-card p-5"><p className="text-xs text-muted-foreground">{t("Gerçek ders ilerlemene göre", "Based on your actual lesson progress")}</p><div className="mt-3 flex items-center gap-3"><div className="relative flex size-16 shrink-0 items-center justify-center"><svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r="40" fill="none" strokeWidth="10" stroke="currentColor" className="text-primary-soft" /><circle cx="50" cy="50" r="40" fill="none" strokeWidth="10" strokeLinecap="round" stroke="currentColor" strokeDasharray={`${completion * 2.513} 251.3`} className="text-primary" /></svg><strong className="text-sm">%{completion}</strong></div><p className="text-xs text-muted-foreground">{validCompleted} / {MAX_LEVEL} {t("ders tamamlandı", "lessons completed")}</p></div><div className={cn("mt-4 space-y-2", !pro && "pointer-events-none select-none blur-sm")}>{plan.map((item, i) => <Button key={item.title} asChild={pro} variant={i === currentPlan ? "secondary" : "ghost"} disabled={!pro} className="h-auto w-full justify-start whitespace-normal py-3 text-left">{pro ? <Link to="/lesson/$level" params={{ level: String(item.nextLevel) }}>{item.done === item.total ? <Check className="shrink-0 text-success" /> : <span className="shrink-0 text-primary">{i + 1}.</span>}<span className="text-xs">{t(item.title, item.en)}<span className="mt-1 block text-[10px] text-muted-foreground">{item.done}/{item.total} {t("ders", "lessons")}</span></span>{i === currentPlan && <span className="ml-auto shrink-0 text-[10px] text-primary">{t("Sıradaki", "Next")}</span>}</Link> : <span className="flex items-center gap-2"><span>{i + 1}.</span><span className="text-xs">{t(item.title, item.en)}</span></span>}</Button>)}</div>{!pro && <Button className="mt-4 w-full" onClick={upgrade}><LockKeyhole />{t("Pro'ya Geç", "Upgrade to Pro")}</Button>}</div></section>
      <CvTool pro={pro} onUpgrade={upgrade} />
    </aside>
    <Dialog open={!!selectedProject} onOpenChange={(open) => { if (!open) setProjectId(null); }}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{selectedProject?.title}</DialogTitle><DialogDescription>{selectedProject?.description}</DialogDescription></DialogHeader><div className="flex flex-wrap gap-2">{selectedProject?.tech.map((tech) => <span key={tech} className="rounded-full bg-primary-soft px-2 py-1 text-xs text-primary">{tech}</span>)}</div><ol className="space-y-3">{selectedProject?.tasks.map((task, index) => <li key={task} className="flex gap-3 rounded-lg border border-border p-3 text-sm"><span className="font-bold text-primary">{index + 1}.</span>{task}</li>)}</ol><p className="text-xs leading-5 text-muted-foreground">{t("Bu bir proje brief’idir; otomatik kod veya başarı kaydı üretmez. Çalışmanı bitirdiğinde GitHub ve demo bağlantılarınla portföyüne ekle.", "This is a project brief; it does not generate code or a completion record. Add your finished work to your portfolio with GitHub and demo links.")}</p><Button asChild><Link to="/projeler" onClick={() => setProjectId(null)}><Folder />{t("Portföyüme Git", "Go to My Portfolio")}<ArrowRight /></Link></Button></DialogContent></Dialog>
  </div>;
}
