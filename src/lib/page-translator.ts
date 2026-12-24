/**
 * Arayüz metinlerini (kodda useT ile çevrilmemiş olanlar) İngilizce seçilince
 * sözlükten çevirir. Kod editörleri ve kullanıcı içeriği alanları atlanır.
 */
import dict from "./en-dict";

const D = dict as Record<string, string>;
const PHRASES = Object.keys(D)
  .filter((k) => k.length >= 5)
  .sort((a, b) => b.length - a.length);
const SKIP = "script,style,textarea,pre,code,input,[contenteditable],.cm-editor,.monaco-editor,[data-no-translate]";
const ATTRS = ["placeholder", "title", "aria-label"] as const;
const originals = new WeakMap<Node, string>();
const attrOriginals = new WeakMap<Element, Record<string, string>>();
const touched = new Set<WeakRef<Node>>();

function esc(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
let phraseRe: RegExp | null = null;
const PATTERNS: [RegExp, (...m: string[]) => string][] = [
  [/^Merhaba, (.+)$/u, (_, n) => `Hello, ${n}`],
  [/^(.+) \(sen\)$/u, (_, n) => `${n} (you)`],
  [/^(\d+) ders$/u, (_, n) => `${n} lessons`],
  [/^(\d+) gün$/u, (_, n) => `${n} ${n === "1" ? "day" : "days"}`],
  [/^(\d+)\/(\d+) adım tamamlandı$/u, (_, a, b) => `${a}/${b} steps completed`],
  [/^Kayıtlı gönderi: (\d+)$/u, (_, n) => `Saved posts: ${n}`],
  [/^Önerilen (\d+) gün$/u, (_, n) => `Recommended ${n} days`],
  [/^Seviye ilerlemesi yüzde (\d+)$/u, (_, n) => `Level progress ${n} percent`],
  [/^Portföy tamamlama yüzde (\d+)$/u, (_, n) => `Portfolio completion ${n} percent`],
  [/^%(\d+) indirim$/u, (_, n) => `${n}% off`],
  [/^(.+) detayları$/u, (_, n) => `${n} details`],
  [/^Üyelik bitişi: (.+)$/u, (_, d) => `Membership ends: ${d}`],
];

export function translateText(src: string): string {
  const t = src.trim();
  if (!t) return src;
  const exact = D[t.replace(/\s+/g, " ")];
  if (exact) return src.replace(t, exact);
  if (!/[a-zçğıöşü]/i.test(t)) return src;
  for (const [re, fn] of PATTERNS) if (re.test(t)) return src.replace(t, t.replace(re, fn as never));
  phraseRe ??= new RegExp(`(?<!\\p{L})(?:${PHRASES.map(esc).join("|")})(?!\\p{L})`, "gu");
  return src.replace(phraseRe, (m) => D[m] ?? m);
}

function handleText(n: Text) {
  const p = n.parentElement;
  if (!p || p.closest(SKIP)) return;
  const cur = n.nodeValue ?? "";
  const orig = originals.get(n);
  // React yeni bir değer yazdıysa onu kaynak kabul et
  const base = orig !== undefined && cur === translateText(orig) ? orig : cur;
  const next = translateText(base);
  if (next !== cur) {
    originals.set(n, base);
    touched.add(new WeakRef(n));
    n.nodeValue = next;
  }
}

function handleEl(el: Element) {
  if (el.closest("[data-no-translate]")) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const store = attrOriginals.get(el) ?? {};
    const base = store[a] !== undefined && v === translateText(store[a]) ? store[a] : v;
    const next = translateText(base);
    if (next !== v) {
      store[a] = base;
      attrOriginals.set(el, store);
      touched.add(new WeakRef(el));
      el.setAttribute(a, next);
    }
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return handleText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  handleEl(root as Element);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null;
  while ((n = w.nextNode())) {
    if (n.nodeType === Node.TEXT_NODE) handleText(n as Text);
    else handleEl(n as Element);
  }
}

let observer: MutationObserver | null = null;

export function startPageTranslation() {
  if (observer) return;
  walk(document.body);
  observer = new MutationObserver((muts) => {
    observer?.disconnect();
    for (const m of muts) {
      if (m.type === "characterData") handleText(m.target as Text);
      else if (m.type === "attributes") handleEl(m.target as Element);
      else m.addedNodes.forEach(walk);
    }
    observer?.observe(document.body, OPTS);
  });
  observer.observe(document.body, OPTS);
}
const OPTS: MutationObserverInit = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] };

export function stopPageTranslation() {
  observer?.disconnect();
  observer = null;
  for (const ref of touched) {
    const n = ref.deref();
    if (!n) continue;
    if (n.nodeType === Node.TEXT_NODE) {
      const o = originals.get(n);
      if (o !== undefined) n.nodeValue = o;
      originals.delete(n);
    } else {
      const s = attrOriginals.get(n as Element);
      if (s) for (const [a, v] of Object.entries(s)) (n as Element).setAttribute(a, v);
      attrOriginals.delete(n as Element);
    }
  }
  touched.clear();
}
