import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Code2, LockKeyhole, Pencil, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { analyzeCode, type CodeAnalysis } from "@/lib/code-analysis.functions";
import { useT } from "@/lib/i18n";

const STARTER = `def two_sum(nums, target):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == target:\n                return [i, j]\n    return []`;
const LANGS = [["python", "Python"], ["javascript", "JavaScript"], ["java", "Java"], ["cpp", "C++"], ["react", "React"], ["html", "HTML"], ["css", "CSS"]] as const;
type Lang = (typeof LANGS)[number][0];
const badge: Record<CodeAnalysis["suggestions"][number]["kind"], string> = { Önemli: "bg-destructive-soft text-destructive", İpucu: "bg-primary-soft text-primary", İyileştirme: "bg-success-soft text-success" };

export function CodeAnalysisCard({ pro, onUpgrade }: { pro: boolean; onUpgrade: () => void }) {
  const t = useT();
  const run = useServerFn(analyzeCode);
  const [code, setCode] = useState(STARTER);
  const [lang, setLang] = useState<Lang>("python");
  const [editing, setEditing] = useState(true);
  const [result, setResult] = useState<CodeAnalysis | null>(null);
  const [prev, setPrev] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"Öneriler" | "İyileştirmeler" | "Görev Önerileri">("Öneriler");

  async function analyze() {
    setBusy(true); setError(null);
    try {
      const res = await run({ data: { language: lang, code } });
      if (!res.ok) { setError(res.error); return; }
      setPrev(result?.score ?? null); setResult(res.result); setEditing(false);
    } catch { setError(t("Analiz yapılamadı. Doğrulamayı tamamlayıp tekrar dene.", "Analysis failed. Complete verification and try again.")); }
    finally { setBusy(false); }
  }

  const lines = code.split("\n");
  const delta = prev === null || !result ? null : result.score - prev;
  const ring = `${(result?.score ?? 0) * 2.513} 251.3`;
  const tabItems = result ? tab === "Öneriler" ? result.suggestions.map((item) => item.text) : tab === "İyileştirmeler" ? result.improvements : result.tasks : [];
  return <section className="space-y-3" aria-labelledby="analysis-heading">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="analysis-heading" className="flex items-center gap-2 text-lg"><Code2 className="text-primary" />{t("AI Kod Analizi", "AI Code Analysis")}</h2><span className="text-xs text-muted-foreground">{t("Kodun çalıştırılmaz, yalnızca okunur", "Your code is read, never executed")}</span></div>
    <div className="relative rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className={cn(!pro && "pointer-events-none select-none blur-sm")}>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select aria-label={t("Dil", "Language")} value={lang} onChange={(event) => setLang(event.target.value as Lang)} className="rounded-md border border-border bg-card px-2 py-1">{LANGS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <Button size="sm" variant="outline" onClick={() => setEditing(!editing)}><Pencil />{editing ? t("Önizle", "Preview") : t("Kodu düzenle", "Edit code")}</Button>
          <Button size="sm" className="ml-auto" disabled={busy || !code.trim()} onClick={analyze}><Sparkles />{busy ? t("Analiz ediliyor…", "Analyzing…") : t("Analiz Et", "Analyze")}</Button>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-[minmax(0,1fr)_110px]">
          {editing ? <Textarea aria-label={t("Analiz edilecek kod", "Code to analyze")} value={code} maxLength={8000} onChange={(event) => { setCode(event.target.value); setResult(null); }} className="min-h-48 font-mono text-xs" /> :
          <pre className="min-w-0 overflow-x-auto rounded-lg bg-secondary py-3 font-mono text-xs leading-6">{lines.map((line, index) => <div key={index} className={cn("flex px-3", result?.issueLines.includes(index + 1) && "bg-destructive-soft text-destructive")}><span className="w-8 shrink-0 select-none pr-3 text-right text-muted-foreground">{index + 1}</span><span className="whitespace-pre">{line || " "}</span></div>)}</pre>}
          <div className="flex flex-col items-center justify-center">
            <div className="relative flex size-24 items-center justify-center"><svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r="40" fill="none" strokeWidth="10" stroke="currentColor" className="text-primary-soft" /><circle cx="50" cy="50" r="40" fill="none" strokeWidth="10" strokeLinecap="round" stroke="currentColor" strokeDasharray={ring} className="text-success" /></svg><strong className="text-3xl">{result?.score ?? "—"}</strong></div>
            <span className="mt-2 text-xs font-bold">{t("Kod Skoru", "Code Score")}</span>
            {delta !== null && <span className={cn("text-xs font-bold", delta >= 0 ? "text-success" : "text-destructive")}>{delta >= 0 ? "+" : ""}{delta}</span>}
          </div>
        </div>
        {result?.summary && <p className="mt-3 text-sm leading-6 text-muted-foreground">{result.summary}</p>}
        <div className="mt-4 flex flex-wrap gap-2" role="tablist">{(["Öneriler", "İyileştirmeler", "Görev Önerileri"] as const).map((item) => <Button key={item} role="tab" aria-selected={tab === item} size="sm" variant={tab === item ? "default" : "outline"} onClick={() => setTab(item)}>{item === "Öneriler" ? t("Öneriler", "Suggestions") : item === "İyileştirmeler" ? t("İyileştirmeler", "Improvements") : t("Görev Önerileri", "Practice Tasks")}</Button>)}</div>
        {result ? <ul className="mt-3 space-y-2">{tab === "Öneriler" ? result.suggestions.map((suggestion, index) => <li key={index} className="flex items-start gap-2 text-sm leading-6"><span className={cn("mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold", badge[suggestion.kind])}>{suggestion.kind}</span>{suggestion.text}</li>) : tabItems.map((item, index) => <li key={index} className="text-sm leading-6 text-muted-foreground">• {item}</li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">{t("Kodunu düzenleyip Analiz Et’e bastığında gerçek sonuç burada görünecek.", "Edit your code and select Analyze to see real results here.")}</p>}
        {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
      </div>
      {!pro && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-card/60 p-4 text-center"><LockKeyhole className="text-primary" /><p className="text-sm font-bold">{t("AI Kod Analizi Pro üyelere özel", "AI Code Analysis is exclusive to Pro members")}</p><Button onClick={onUpgrade}>{t("Pro'ya Geç", "Upgrade to Pro")}</Button></div>}
    </div>
  </section>;
}
