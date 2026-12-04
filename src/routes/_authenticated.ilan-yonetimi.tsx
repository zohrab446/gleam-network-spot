import { createFileRoute } from "@tanstack/react-router";
import { JobManager } from "@/components/JobManager";

export const Route = createFileRoute("/_authenticated/ilan-yonetimi")({
  head: () => ({ meta: [{ title: "İlan Yönetimi — CodeQuest" }, { name: "description", content: "İş ilanlarını ekle, düzenle ve yayından kaldır." }, { name: "robots", content: "noindex" }] }),
  component: () => <JobManager />,
});

