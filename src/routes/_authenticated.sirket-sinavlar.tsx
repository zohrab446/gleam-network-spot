import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/sirket-sinavlar")({
  beforeLoad: () => { throw redirect({ to: "/sirket", statusCode: 301 }); },
  head: () => ({ meta: [
    { title: "Şirket Paneli — CodeQuest" },
    { name: "description", content: "Gerçek ilan ve başvuru yönetimi." },
    { property: "og:title", content: "Şirket Paneli — CodeQuest" },
    { property: "og:description", content: "Gerçek ilan ve başvuru yönetimi." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
