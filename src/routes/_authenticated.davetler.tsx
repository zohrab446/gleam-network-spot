import { createFileRoute } from '@tanstack/react-router';
import { InvitationsPage } from '@/components/career/InvitationsPage';
export const Route = createFileRoute('/_authenticated/davetler')({
  head: () => ({meta:[{title:'İş Başvurularım — CodeQuest'},{name:'description',content:'CV ile gönderdiğin gerçek iş başvurularını ve durumlarını takip et.'},{property:'og:title',content:'İş Başvurularım — CodeQuest'},{property:'og:description',content:'Gerçek iş başvurularını ve durumlarını takip et.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
  component: InvitationsPage,
});
