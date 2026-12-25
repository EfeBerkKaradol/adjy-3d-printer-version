/* ==========================================================================
   HEYKELSİ ARAÇLAR — ortak parçalar: renkler, düğme bağları, çıktı yardımcıları
   ========================================================================== */
import { THREE, el, stl } from "./arac-ortak.js";

export const RENK = {
  beyaz: ["Beyaz", "#f3f1ea"], krem: ["Krem", "#e6d9bb"], kum: ["Kum", "#c8a283"], altin: ["Altın (ipek)", "#c9a03c"], bakir: ["Bakır (ipek)", "#b87a58"],
  gumus: ["Gümüş (ipek)", "#9ea4ac"], antrasit: ["Antrasit", "#4a4d52"], siyah: ["Siyah", "#1b1b1f"], kahve: ["Kahverengi", "#5b3a26"], bordo: ["Bordo", "#8a1c34"],
  kirmizi: ["Kırmızı", "#c8242b"], turuncu: ["Turuncu", "#ee7a1f"], sari: ["Sarı", "#f2c21a"], tozpembe: ["Toz pembe", "#eba3bd"], mor: ["Mor", "#6d4aa8"], adacayi: ["Adaçayı", "#a3bb8e"],
  koyuyesil: ["Koyu yeşil", "#1f5a3c"], lacivert: ["Lacivert", "#1f2f5c"], mavi: ["Mavi", "#2a6fd6"],
  gri: ["Gri", "#9b9d9e"],
};
export const IPEK = new Set(["altin", "bakir", "gumus"]);
export const f1 = (v, n = 1) => v.toFixed(n).replace(".", ",");
export const secim = (id, liste) => (liste.includes(el(id).value) ? el(id).value : liste[0]);
export const renkSec = (id, yedek) => (RENK[el(id).value] ? el(id).value : yedek);
export function boya(mat, r) {
  mat.color.set(RENK[r][1]);
  mat.roughness = IPEK.has(r) ? 0.34 : 0.58;
  mat.metalness = IPEK.has(r) ? 0.22 : 0;
}
export function goster(id, acik) {
  el(id).disabled = !acik;
  el(`${id}-satir`).hidden = !acik;
}
export function geo({ pos, nor }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return g;
}
/** Ortalanmış, tablaya oturtulmuş kopya */
export function tablaya(g, cevir) {
  const k = g.clone();
  if (cevir) cevir(k);
  k.computeBoundingBox();
  const b = k.boundingBox;
  return k.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
}
export function b64(g, ad) {
  const u = new Uint8Array(stl([g], ad));
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
/**
 * Devrilme: kütleler [[g, [x, y, z]], …] ve taban noktaları [[x, y], …] →
 * { aci (°), z, kutle }: en zayıf kenardan devrilme açısı
 */
export function devrilme(kutleler, taban) {
  const m = kutleler.reduce((t, q) => t + q[0], 0), c = [0, 1, 2].map((e) => kutleler.reduce((t, q) => t + q[0] * q[1][e], 0) / m);
  const p = taban.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), H = [], X = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  for (const s of [p, p.slice().reverse()]) { const k = H.length; for (const q of s) { while (H.length >= k + 2 && X(H[H.length - 2], H[H.length - 1], q) <= 0) H.pop(); H.push(q); } H.pop(); }
  let r = Infinity;
  H.forEach((a, i) => { const b = H[(i + 1) % H.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 1e-3) r = Math.min(r, X(a, b, c) / L); });
  return { aci: (Math.atan2(r, c[2]) * 180) / Math.PI, z: c[2], kutle: m };
}
/** Tek tıkla hazır kurulum; yazi: { id: örnek }. Müşterinin kendi yazısı paketle silinmez */
export function hazirBagla(HAZIR, alanlariYaz, sonra) {
  const ORNEK = new Set(Object.values(HAZIR).flatMap((h) => Object.values(h.yazi || {})).filter(Boolean));
  document.querySelectorAll("[data-hazir]").forEach((b) => b.addEventListener("click", () => {
    const { alan, yazi = {}, tip = {} } = HAZIR[b.dataset.hazir];
    const ornek = Object.keys(yazi).every((id) => { const v = el(id).value.trim(); return !v || ORNEK.has(v); });
    alanlariYaz({ ...alan, ...(ornek ? { ...yazi, ...tip } : {}) });
    document.querySelectorAll("[data-hazir]").forEach((x) => x.classList.toggle("on", x === b));
    sonra();
  }));
}
/** Görünüm düğmeleri: { ad: id } */
export function gorunumBagla(on, adlar, sec) {
  const uygula = (g) => { for (const k of adlar) el(`${on}-gor-${k}`).setAttribute("aria-pressed", g === k ? "true" : "false"); sec(g); };
  for (const k of adlar) el(`${on}-gor-${k}`).addEventListener("click", () => uygula(k));
  return uygula;
}
