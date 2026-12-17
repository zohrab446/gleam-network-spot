import { createFileRoute } from '@tanstack/react-router';
import { CompanyDashboard } from '@/components/career/CompanyPages';
export const Route = createFileRoute('/_authenticated/sirket')({
  head: () => ({meta:[{title:'Şirket Paneli — CodeQuest'},{name:'description',content:'Gerçek ilanlarını ve CV başvurularını yönet.'},{property:'og:title',content:'Şirket Paneli — CodeQuest'},{property:'og:description',content:'Gerçek ilanlarını ve CV başvurularını yönet.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
  component: CompanyDashboard,
});
