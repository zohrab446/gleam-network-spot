import { createFileRoute } from '@tanstack/react-router';
import { CandidatesPage } from '@/components/career/CompanyPages';
export const Route = createFileRoute('/_authenticated/adaylar')({
  head: () => ({meta:[{title:'İlan Başvuruları — CodeQuest'},{name:'description',content:'Yönettiğin ilanlara gönderilen gerçek CV ve başvuruları incele.'},{property:'og:title',content:'İlan Başvuruları — CodeQuest'},{property:'og:description',content:'Gerçek CV ve başvuruları incele.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
  component: CandidatesPage,
});
