import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { approveHrAccount, listHrAccounts, removeHrAccount } from "@/lib/hr-access.functions";

export function HrApprovals() {
  const t = useT();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [page, setPage] = useState(0);
  const list = useServerFn(listHrAccounts);
  const approve = useServerFn(approveHrAccount);
  const remove = useServerFn(removeHrAccount);
  const accounts = useQuery({ queryKey: ["hr-accounts", page], queryFn: () => list({ data: { page } }) });
  const refresh = async () => {
    await Promise.all(["hr-accounts", "login-roles", "my-roles", "managed-jobs"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
  };
  const approval = useMutation({ mutationFn: approve, onSuccess: refresh });
  const removal = useMutation({ mutationFn: remove, onSuccess: refresh });
  const busy = approval.isPending || removal.isPending;

  return <section className="card-surface min-w-0 p-5">
    <h2 className="flex items-center gap-2 text-sm"><UserCheck className="size-4 text-primary" />{t("İK Onayları", "HR Approvals")}</h2>
    <p className="mt-1 text-xs text-muted-foreground">{t("Kayıtlı kullanıcıya e-posta adresiyle İK yetkisi ver. Yalnızca adminin onayladığı hesaplar ilan ve başvuru yönetimine erişebilir.", "Grant HR access to a registered user by email. Only admin-approved accounts can manage jobs and applications.")}</p>
    <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={async (event) => {
      event.preventDefault();
      try { await approval.mutateAsync({ data: { email } }); setEmail(""); toast.success(t("İK yetkisi verildi.", "HR access granted.")); }
      catch (error) { toast.error(error instanceof Error ? error.message : t("Yetki verilemedi.", "Could not grant access.")); }
    }}>
      <Input className="min-w-0" type="email" required maxLength={320} aria-label={t("İK e-postası", "HR email")} value={email} onChange={(event) => setEmail(event.target.value)} />
      <Button className="shrink-0" type="submit" disabled={busy}>{t("İK Yetkisi Ver", "Grant HR Access")}</Button>
    </form>
    {accounts.isPending && <p className="mt-4 text-xs text-muted-foreground">{t("Yükleniyor…", "Loading…")}</p>}
    {accounts.isError && <div className="mt-4"><p role="alert" className="text-xs text-destructive">{t("İK hesapları yüklenemedi.", "Could not load HR accounts.")}</p><Button variant="outline" onClick={() => accounts.refetch()}>{t("Tekrar dene", "Try again")}</Button></div>}
    {accounts.isSuccess && !accounts.data.accounts.length && <p className="mt-4 text-xs text-muted-foreground">{t("Bu sayfada onaylı İK hesabı yok.", "No approved HR accounts on this page.")}</p>}
    <ul className="mt-4 space-y-2">{accounts.data?.accounts.map((account) => <li key={account.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-3">
      <div className="min-w-0" data-no-translate><p className="truncate text-xs font-bold">{account.username}</p><p className="truncate text-[10px] text-muted-foreground">{account.email}</p></div>
      <Button size="sm" variant="outline" disabled={busy} onClick={async () => {
        if (!confirm(t("Bu hesabın İK yetkisi kaldırılsın mı?", "Remove HR access for this account?"))) return;
        try { await removal.mutateAsync({ data: { userId: account.id } }); toast.success(t("İK yetkisi kaldırıldı.", "HR access removed.")); }
        catch (error) { toast.error(error instanceof Error ? error.message : t("Yetki kaldırılamadı.", "Could not remove access.")); }
      }}>{t("Yetkiyi Kaldır", "Remove Access")}</Button>
    </li>)}</ul>
    {(page > 0 || accounts.data?.hasMore) && <div className="mt-4 flex justify-between gap-2"><Button variant="outline" disabled={page === 0 || accounts.isPending} onClick={() => setPage(page - 1)}>{t("Önceki", "Previous")}</Button><Button variant="outline" disabled={!accounts.data?.hasMore || accounts.isPending} onClick={() => setPage(page + 1)}>{t("Sonraki", "Next")}</Button></div>}
  </section>;
}