/* Findikkıran asker: filament renkleri, renk bölgeleri ve hazır paletler.
   Bütün renkler birbirinden RGB'de en az 48 uzak: üretim projesi iki seçimi
   tek filamente düşürmez (bkz. ../../_adjy/renkli.js). */
export const RENKLER = [
  ["beyaz", "Beyaz", "#f3f1ea"], ["acikgri", "Açık gri", "#c4c7cb"], ["gumus", "Gümüş (ipek)", "#9ea4ac"], ["antrasit", "Antrasit", "#4a4d52"],
  ["siyah", "Siyah", "#1b1b1f"], ["kahve", "Kahverengi", "#5b3a26"], ["bakir", "Bakır (ipek)", "#b87a58"], ["altin", "Altın (ipek)", "#c9a03c"],
  ["kirmizi", "Kırmızı", "#c8242b"], ["gul", "Gül", "#dc7478"], ["tozpembe", "Toz pembe", "#eba3bd"], ["pembe", "Pembe", "#ef6fa5"],
  ["mor", "Mor", "#6a3fa0"], ["lacivert", "Lacivert", "#1f2f5c"], ["mavi", "Mavi", "#2a6fd6"], ["acikmavi", "Açık mavi", "#7fb8e6"],
  ["koyuyesil", "Koyu yeşil", "#1f5a3c"], ["yesil", "Yeşil", "#2f8f46"],
];
export const TENLER = [["acikten", "Açık", "#f4d2b2"], ["ten", "Buğday", "#e0b48c"], ["esmer", "Esmer", "#8a5a3c"]];
export const HEX = Object.fromEntries([...RENKLER, ...TENLER].map(([k, , h]) => [k, h]));
export const AD = Object.fromEntries([...RENKLER, ...TENLER].map(([k, a]) => [k, a]));
export const IPEK = new Set(["altin", "gumus", "bakir"]);
/** Müşterinin renk verdiği bölgeler */
export const BOLGELER = [
  ["ceket", "Ceket"], ["yelek", "Göğüs ve manşet"], ["pantolon", "Pantolon"], ["cizme", "Çizme ve kemer"], ["sus", "Süsler"],
  ["sapka", "Şapka"], ["sac", "Saç ve sakal"], ["kaide", "Kaide"], ["yazi", "Kaide yazısı"],
];
/** Parça bölgesi → renk: müşteri bölgesi ya da sabit renk */
export const BOLGE_RENGI = {
  ceket: ["b", "ceket"], yelek: ["b", "yelek"], manset: ["b", "yelek"], tuy: ["b", "yelek"], pantolon: ["b", "pantolon"], cizme: ["b", "cizme"], kemer: ["b", "cizme"],
  sus: ["b", "sus"], sapka: ["b", "sapka"], sac: ["b", "sac"], kaide: ["b", "kaide"], yazi: ["b", "yazi"], ten: ["b", "ten"],
  eldiven: ["s", "#f3f1ea"], goz: ["s", "#f3f1ea"], bebek: ["s", "#1b1b1f"], yanak: ["s", "#dc7478"], isik: ["s", "#f6c927"], celik: ["s", "#9ea4ac"],
};
export const PALETLER = {
  klasik: { ad: "Klasik Kırmızı", ceket: "kirmizi", yelek: "beyaz", pantolon: "beyaz", cizme: "siyah", sus: "altin", sapka: "siyah", sac: "beyaz", kaide: "kirmizi", yazi: "siyah" },
  pembe: { ad: "Mor-Altın", ceket: "mor", yelek: "beyaz", pantolon: "beyaz", cizme: "altin", sus: "altin", sapka: "mor", sac: "beyaz", kaide: "beyaz", yazi: "mor" },
  lacivert: { ad: "Mavi Muhafız", ceket: "mavi", yelek: "kirmizi", pantolon: "beyaz", cizme: "siyah", sus: "altin", sapka: "mavi", sac: "siyah", kaide: "mavi", yazi: "siyah" },
  yesil: { ad: "Siyah-Altın", ceket: "siyah", yelek: "beyaz", pantolon: "beyaz", cizme: "siyah", sus: "altin", sapka: "siyah", sac: "beyaz", kaide: "siyah", yazi: "siyah" },
  beyaz: { ad: "Beyaz-Gri", ceket: "beyaz", yelek: "mavi", pantolon: "acikgri", cizme: "acikgri", sus: "acikgri", sapka: "beyaz", sac: "beyaz", kaide: "beyaz", yazi: "mavi" },
};
