import { createFileRoute } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { isProActive } from "@/lib/energy";
import { BADGES, AVATAR_COLORS, AVATAR_SHAPES, SHAPE_GLYPH, avatarHex } from "@/lib/gamification";
import { LANGUAGE_META, MAX_LEVEL, type LessonLanguage } from "@/data/lessons";
import { useBadges, useProfile, useProgress, useUpdateProfile } from "@/hooks/useGameData";
import { AppShell } from "@/components/AppShell";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings } from "@/store/settings";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

const PLAN_LABELS_TR: Record<string, string> = {
  trial: "Pro deneme (7 gün)",
  monthly: "Pro · 1 aylık",
  quarterly: "Pro · 3 aylık",
  yearly: "Pro · 1 yıllık",
};

const PLAN_LABELS_EN: Record<string, string> = {
  trial: "Pro trial (7 days)",
  monthly: "Pro · monthly",
  quarterly: "Pro · quarterly",
  yearly: "Pro · yearly",
};


export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Profilim — CodeQuest" },
      { name: "description", content: "Avatarın, rozetlerin, XP'n, coinlerin ve uygulama ayarların tek yerde." },
      { property: "og:title", content: "Profilim — CodeQuest" },
      { property: "og:description", content: "CodeQuest rozetlerini ve istatistiklerini görüntüle." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const t = useT();
  const { data: profile, isLoading } = useProfile();
  const { data: progress = [] } = useProgress();
  const { data: badges = [] } = useBadges();
  const updateProfile = useUpdateProfile();
  const settings = useSettings();

  if (isLoading || !profile) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      </AppShell>
    );
  }

  const owned = new Set(badges.map((b) => b.badge_id));
  const favorite = (profile.favorite_language ?? "html") as LessonLanguage;
  const PLAN_LABELS = settings.language === "en" ? PLAN_LABELS_EN : PLAN_LABELS_TR;

  async function saveAvatar(patch: { avatar_shape?: string; avatar_color?: string }) {
    try {
      await updateProfile.mutateAsync(patch);
      toast.success(t("Avatarın güncellendi!", "Your avatar was updated!"));
    } catch {
      toast.error(t("Güncellenemedi.", "Could not update."));
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="card-surface p-6">
          <div className="flex flex-wrap items-center gap-4">
            <PlayerAvatar shape={profile.avatar_shape} color={profile.avatar_color} size="lg" />
            <div className="min-w-0">
              <h1 className="truncate text-2xl">{profile.username ?? t("Kodcu", "Coder")}</h1>
              <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
              {isProActive(profile) && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
                  <Crown className="h-3.5 w-3.5" />
                  {PLAN_LABELS[profile.pro_plan ?? ""] ?? "Pro"}
                  {profile.pro_expires_at
                    ? t(
                        ` · ${new Date(profile.pro_expires_at).toLocaleDateString("tr-TR")} tarihine kadar`,
                        ` · until ${new Date(profile.pro_expires_at).toLocaleDateString("en-US")}`,
                      )
                    : ""}
                </p>
              )}
            </div>
          </div>


          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Stat label={t("Seviye", "Level")} value={`${profile.level} / ${MAX_LEVEL}`} />
            <Stat label={t("Toplam XP", "Total XP")} value={profile.xp} />
            <Stat label={t("Coin", "Coins")} value={profile.coins} />
            <Stat label={t("Seri", "Streak")} value={t(`${profile.streak} gün`, `${profile.streak} days`)} />
            <Stat label={t("En uzun seri", "Longest streak")} value={t(`${profile.longest_streak} gün`, `${profile.longest_streak} days`)} />
            <Stat label={t("Bitirilen ders", "Lessons finished")} value={progress.length} />
            <Stat label={t("Favori dil", "Favorite language")} value={LANGUAGE_META[favorite]?.label ?? "—"} />
            <Stat label={t("Rozet", "Badges")} value={`${owned.size} / ${BADGES.length}`} />
            <Stat label={t("İpucu hakkı", "Hint credits")} value={isProActive(profile) ? t("Sınırsız", "Unlimited") : profile.hint_credits} />

          </dl>
          <FullNameEditor value={profile.full_name ?? ""} saving={updateProfile.isPending} onSave={async full_name => {
            await updateProfile.mutateAsync({ full_name });
            toast.success(t("Ad soyad güncellendi.", "Full name updated."));
          }} />
        </section>

        <section className="card-surface p-6">
          <h2 className="text-xl">{t("Rozetler", "Badges")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {BADGES.map((badge) => {
              const has = owned.has(badge.id);
              return (
                <div
                  key={badge.id}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border p-4",
                    has ? "border-success bg-success-soft" : "border-border opacity-70",
                  )}
                >
                  <span className="text-2xl">{has ? badge.emoji : "🔒"}</span>
                  <div>
                    <p className="font-display font-bold">{badge.title}</p>
                    <p className="text-sm text-muted-foreground">{badge.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card-surface p-6">
          <h2 className="text-xl">{t("Avatarını değiştir", "Change your avatar")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              "Coinlerinle ileride yeni temalar da açacaksın. Şimdilik şekil ve renk senin elinde.",
              "You'll unlock new themes with your coins later. For now, shape and color are up to you.",
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {AVATAR_SHAPES.map((shape) => (
              <button
                key={shape}
                type="button"
                aria-label={t(`Şekil: ${shape}`, `Shape: ${shape}`)}
                aria-pressed={profile.avatar_shape === shape}
                onClick={() => void saveAvatar({ avatar_shape: shape })}
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-xl",
                  profile.avatar_shape === shape ? "border-primary bg-primary-soft" : "border-border",
                )}
              >
                {SHAPE_GLYPH[shape]}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {AVATAR_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                aria-label={t(`Renk: ${color.label}`, `Color: ${color.label}`)}
                aria-pressed={profile.avatar_color === color.id}
                onClick={() => void saveAvatar({ avatar_color: color.id })}
                className={cn(
                  "h-10 w-10 rounded-full border-2",
                  profile.avatar_color === color.id ? "border-foreground" : "border-transparent",
                )}
                style={{ backgroundColor: avatarHex(color.id) }}
              />
            ))}
          </div>
        </section>

        <section className="card-surface p-6">
          <h2 className="text-xl">{t("Ayarlar", "Settings")}</h2>
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="sound">{t("Ses efektleri", "Sound effects")}</Label>
              <Switch
                id="sound"
                checked={settings.sound}
                onCheckedChange={(value) => {
                  settings.setSound(value);
                  void updateProfile.mutateAsync({ sound_enabled: value });
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="theme">{t("Karanlık tema", "Dark theme")}</Label>
              <Switch
                id="theme"
                checked={settings.theme === "dark"}
                onCheckedChange={(value) => {
                  const theme = value ? "dark" : "light";
                  settings.setTheme(theme);
                  settings.setEditorTheme(theme);
                  void updateProfile.mutateAsync({ theme });
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-bold">{t("Dil", "Language")}</span>
              <div className="inline-flex rounded-xl bg-secondary p-1">
                {(["tr", "en"] as const).map((lang) => (
                  <Button
                    key={lang}
                    size="sm"
                    variant={settings.language === lang ? "default" : "ghost"}
                    className="font-bold"
                    onClick={() => {
                      settings.setLanguage(lang);
                      void updateProfile.mutateAsync({ language: lang });
                    }}
                  >
                    {lang === "tr" ? "Türkçe" : "English"}
                  </Button>
                ))}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {t(
                "Arayüz ve tüm ders içerikleri seçtiğin dilde görünür.",
                "The interface and all lesson content appear in the language you choose.",
              )}
            </p>

          </div>
        </section>
      </div>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-secondary p-4">
      <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="font-display text-xl font-extrabold">{value}</dd>
    </div>
  );
}

function FullNameEditor({ value, saving, onSave }: { value: string; saving: boolean; onSave: (value: string) => Promise<void> }) {
  const t = useT();
  const [name, setName] = useState(value);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const fullName = name.trim();
    if (fullName.length < 2 || fullName.length > 120) { setError(t("Ad soyad 2–120 karakter olmalı.", "Full name must be 2–120 characters.")); return; }
    setError("");
    try { await onSave(fullName); } catch { setError(t("Ad soyad kaydedilemedi. Tekrar dene.", "Could not save your full name. Try again.")); }
  }
  return <form className="mt-6 border-t border-border pt-5" onSubmit={submit}>
    <Label htmlFor="profile-full-name">{t("Ad Soyad", "Full name")}</Label>
    <p className="mt-1 text-xs text-muted-foreground">{t("Sınavlara katıldığında eğitmenin bu adı görebilir.", "Your instructor can see this name when you take an exam.")}</p>
    <div className="mt-2 flex flex-col gap-2 sm:flex-row"><Input id="profile-full-name" required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={event => setName(event.target.value)} /><Button className="shrink-0" disabled={saving}>{saving ? t("Kaydediliyor…", "Saving…") : t("Adı Kaydet", "Save Name")}</Button></div>
    {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
  </form>;
}
