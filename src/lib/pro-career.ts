export const INTERVIEW_QUESTIONS = [
  { id: "semantic-html", prompt: "Bir web sayfasında semantik HTML neden önemlidir? Erişilebilirlik ve bakım açısından açıkla." },
  { id: "layout", prompt: "Flexbox ile Grid arasındaki fark nedir? Hangi yerleşimde hangisini seçersin?" },
  { id: "react-state", prompt: "React içinde state ve props hangi amaçla kullanılır? Bir bileşen örneğiyle açıkla." },
] as const;

export const PRO_PROJECTS = [
  {
    id: "finance",
    title: "Kişisel Finans Takip Uygulaması",
    description: "Gelir ve giderleri kaydet, kategorilere ayır ve aylık özeti görselleştir.",
    tech: ["React", "TypeScript", "CSS"],
    tasks: ["İşlem ekleme ve silme formu", "Kategori filtresi", "Aylık gelir-gider özeti", "Mobil uyumlu arayüz"],
  },
  {
    id: "blog",
    title: "Kişisel Blog ve İçerik Paneli",
    description: "Yazıları listeleyen, arayan ve yeni içerik eklemeye hazır bir portföy blogu geliştir.",
    tech: ["React", "JavaScript", "API"],
    tasks: ["Yazı listesi ve detay görünümü", "Başlık ve etiket araması", "Boş ve hata durumları", "README ve canlı demo"],
  },
  {
    id: "habit",
    title: "Alışkanlık Takipçisi",
    description: "Haftalık hedefler oluştur, tamamlama durumunu işaretle ve serini takip et.",
    tech: ["JavaScript", "HTML", "CSS"],
    tasks: ["Hedef oluşturma", "Haftalık işaretleme", "İlerleme hesabı", "Erişilebilir form etiketleri"],
  },
] as const;
