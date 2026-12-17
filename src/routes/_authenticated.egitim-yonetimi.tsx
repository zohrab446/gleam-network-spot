import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { CourseManager } from "@/components/CourseManager";

export const Route = createFileRoute("/_authenticated/egitim-yonetimi")({
  head: () => ({ meta: [
    { title: "Eğitim Yönetimi — CodeQuest" },
    { name: "description", content: "Onaylı eğitmenler için kurs, bölüm ve MP4 video dersi yönetimi." },
    { name: "robots", content: "noindex" },
  ] }),
  component: CourseManagerPage,
});

function CourseManagerPage() {
  return <AppShell dashboard><CourseManager /></AppShell>;
}
