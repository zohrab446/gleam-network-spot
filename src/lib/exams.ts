export const PYTHON_EXAM_ID = "python-basics" as const;
export const PYTHON_QUIZ = [
  { q: "Python'da bir listenin uzunluğunu hangi fonksiyon verir?", options: ["count()", "length()", "len()", "size()"], answer: 2 },
  { q: "Hangisi Python'da değiştirilemez (immutable) bir veri tipidir?", options: ["list", "dict", "set", "tuple"], answer: 3 },
  { q: "Bir sözlükteki tüm anahtarları almak için hangi metot kullanılır?", options: ["keys()", "values()", "items()", "get()"], answer: 0 },
  { q: "'for' döngüsünde 0'dan 4'e kadar sayılar için hangisi doğrudur?", options: ["range(1, 5)", "range(5)", "range(0, 4)", "range(4)"], answer: 1 },
  { q: "Hata yakalamak için hangi blok kullanılır?", options: ["if / else", "try / except", "for / in", "def / return"], answer: 1 },
  { q: "Hangisi Python'da doğru bir fonksiyon tanımıdır?", options: ["function topla():", "def topla():", "func topla():", "define topla():"], answer: 1 },
  { q: "'5 // 2' işleminin sonucu nedir?", options: ["2.5", "3", "2", "2.0"], answer: 2 },
  { q: "Bir listeye eleman eklemek için hangi metot kullanılır?", options: ["add()", "push()", "insert()", "append()"], answer: 3 },
] as const;

export const APPLIED_EXAMS = [
  { id: "personal-blog", title: "Kişisel Blog Uygulaması", description: "React kullanarak modern ve responsive bir kişisel blog uygulaması geliştir. Yazı ekleme, düzenleme ve listeleme özellikleri olsun.", tech: ["React", "JavaScript", "CSS"], duration: "Önerilen 10 gün", tasks: ["Yazıları listele ve detayını göster.", "Yazı ekleme ve düzenleme akışı oluştur.", "Mobil görünüm ve erişilebilir formlar ekle.", "README içinde kurulum ve kararlarını açıkla."] },
  { id: "rest-api", title: "REST API Geliştirme", description: "Node.js ve Express kullanarak görev yönetimi için RESTful API geliştir. CRUD işlemleri ve doğrulama ekle.", tech: ["Node.js", "Express", "MongoDB"], duration: "Önerilen 5 gün", tasks: ["Görevler için CRUD uç noktalarını yaz.", "Geçersiz girdilerde anlamlı hata döndür.", "Temel API testlerini ekle.", "Örnek istekleri README içinde belgele."] },
  { id: "sales-analysis", title: "E-ticaret Veri Analizi", description: "Bir e-ticaret veri setini Python ile analiz et. Satış trendlerini görselleştir ve öneriler içeren rapor hazırla.", tech: ["Python", "Pandas", "Matplotlib"], duration: "Önerilen 7 gün", tasks: ["Veriyi temizle ve eksik değerleri açıkla.", "Satış trendlerini grafiklerle göster.", "Bulgularını ve sınırlılıkları yaz.", "Analizin tekrar çalıştırılabilir olmasını sağla."] },
] as const;

export function scorePythonQuiz(answers: readonly (number | null)[]): { score: number; correct: number } {
  const correct = PYTHON_QUIZ.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0);
  return { correct, score: Math.round((correct / PYTHON_QUIZ.length) * 100) };
}
