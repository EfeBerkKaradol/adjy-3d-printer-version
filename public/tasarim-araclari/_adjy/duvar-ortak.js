/* ==========================================================================
   DUVAR ÜRÜNLERİ — ortak arayüz parçaları

     isciIstemcisi : modeli ayrı iş parçacığında kurdurur; işçi yoksa aynı
                     iş bu iş parçacığında yapılır.
     duvarOdasi    : boyalı duvar, konsol ve iki vazo. Basılmaz, ölçülmez;
                     ürünün duvardaki büyüklüğünü gösterir.
     sablonPdf     : 1:1 delme şablonu, A4 sayfalara bölünmüş PDF.
     b64           : geometri → base64 STL (Blender betikleri için)

   Duvar y = 0 düzlemi, ürün −y'de; x sağ, z yukarı. Birim mm.
   ========================================================================== */
import { THREE, stl } from "./arac-ortak.js";

export const geoDan = ({ pos, nor }) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return g;
};
export function b64(geolar) {
  const u = new Uint8Array(stl(geolar, "adjy"));
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

// ---------------------------------------------------------------- İŞÇİ
export function isciIstemcisi(url, cevap) {
  let no = 0, isci = null, yedek = null, son = null;
  const al = (m) => { if (m.no === no) cevap(m); };
  const yedekCalis = async (m) => {
    yedek ||= import(url);
    const { kur } = await yedek;
    try {
      const r = await kur(m, (x) => al({ no: m.no, taslak: true, ...x }), async () => { await new Promise((q) => setTimeout(q, 0)); return m.no === no; });
      if (r) al({ no: m.no, ...r });
    } catch (h) { al({ no: m.no, hata: String(h?.message || h) }); }
  };
  try {
    isci = new Worker(url, { type: "module" });
    isci.onmessage = (e) => al(e.data);
    isci.onerror = (e) => { e.preventDefault?.(); isci = null; if (son) yedekCalis(son); };
  } catch { isci = null; }
  return (istek) => {
    son = { ...istek, no: ++no };
    if (isci) isci.postMessage(son); else yedekCalis(son);
  };
}

// ---------------------------------------------------------------- ODA
export function duvarOdasi(sahne) {
  const oda = new THREE.Group();
  oda.name = "oda-golge";
  oda.userData.adjyOlcuHaric = true;
  const duz = (renk, ek = {}) => new THREE.MeshStandardMaterial({ color: renk, roughness: 0.92, ...ek });
  const koy = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.userData.adjyOlcuHaric = true; m.name = "oda-golge"; m.position.set(x, y, z); return m; };
  const duvar = koy(new THREE.PlaneGeometry(9000, 9000).rotateX(Math.PI / 2), duz(0xfbf3e6), 0, 0.02, 0);
  duvar.castShadow = false;
  oda.add(duvar);
  const esya = new THREE.Group();
  esya.type = "GridHelper"; // hazir-kareleri.py bu türü gizler: küçük resme yarım vazo girmesin
  oda.add(esya);
  const ahsap = duz(0x8c6545, { roughness: 0.7 }), seramik = duz(0xefe9dd, { roughness: 0.6 }), koyu = duz(0x4d5a4c, { roughness: 0.7 });
  esya.add(koy(new THREE.BoxGeometry(1200, 340, 36), ahsap, 0, -172, -18), koy(new THREE.BoxGeometry(1140, 316, 420), duz(0x7b583b, { roughness: 0.75 }), 0, -160, -246));
  const vazo = (P, mat, x, y) => koy(new THREE.LatheGeometry(P.map(([r, z]) => new THREE.Vector2(r, z)), 48).rotateX(Math.PI / 2), mat, x, y, 0);
  esya.add(vazo([[0, 0], [34, 0], [52, 26], [58, 62], [46, 104], [24, 132], [22, 150], [28, 160], [24, 160], [18, 148], [0, 146]], seramik, -330, -170));
  esya.add(vazo([[0, 0], [40, 0], [56, 14], [60, 36], [54, 60], [50, 62], [52, 36], [0, 30]], koyu, 340, -180));
  // Duvara dik gelen gün ışığı: sahnenin tepeden ışığı tek başına duvarı karartır
  const on = new THREE.DirectionalLight(0xfff6ea, 1.15);
  on.position.set(-500, -1000, 350);
  oda.add(on);
  sahne.add(oda);
  return {
    oda,
    /** Ürünün altına konsol koyar; ust: konsol üstünün z'si */
    kur(ust) { esya.position.z = ust; },
    goster(v) { oda.visible = v; },
  };
}

// ---------------------------------------------------------------- DELME ŞABLONU
/* Türkçe harfler standart yazı tipinde ayrı kodlara yerleştirilir */
const HARF = { "ğ": 128, "Ğ": 129, "ı": 130, "İ": 131, "ş": 132, "Ş": 133, "×": 215, "Ø": 216, "–": 150 };
const FARK = "128 /gbreve /Gbreve /dotlessi /Idotaccent /scedilla /Scedilla 150 /endash";
const kac = (s) => [...s].map((c) => { const k = HARF[c] ?? c.charCodeAt(0); return k > 126 ? "\\" + (k & 255).toString(8).padStart(3, "0") : c === "(" || c === ")" || c === "\\" ? "\\" + c : c; }).join("");
/**
 * @param o { baslik, notlar: [satır], delikler: [{ x, y, ad }], hatlar: [[[x, y], …]] }  mm, y yukarı
 * Sayfalar deliklerin tamamını kapsar; komşu sayfalar 10 mm biner.
 */
export function sablonPdf(o) {
  const W = 210, H = 297, K = 10, UST = 34, w = W - 2 * K, h = H - K - UST, B = 10, mm = 72 / 25.4;
  const xs = o.delikler.map((p) => p.x), ys = o.delikler.map((p) => p.y), x0 = Math.min(...xs) - 22, x1 = Math.max(...xs) + 22, y0 = Math.min(...ys) - 22, y1 = Math.max(...ys) + 22;
  const nx = Math.max(1, Math.ceil((x1 - x0 - B) / (w - B))), ny = Math.max(1, Math.ceil((y1 - y0 - B) / (h - B)));
  const sx = (x0 + x1) / 2 - (nx * (w - B) + B) / 2, sy = (y0 + y1) / 2 + (ny * (h - B) + B) / 2;
  const f = (v) => (v * mm).toFixed(2);
  const sayfalar = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const ox = sx + i * (w - B), oy = sy - j * (h - B) - h; // sayfanın sol alt köşesi, ürün koordinatında
    const X = (x) => f(K + x - ox), Y = (y) => f(K + y - oy);
    const c = [];
    const yazi = (x, y, boy, s) => c.push(`BT /F1 ${boy} Tf ${f(x)} ${f(y)} Td (${kac(s)}) Tj ET`);
    const cizgi = (a, b, p, q) => c.push(`${f(a)} ${f(b)} m ${f(p)} ${f(q)} l S`);
    yazi(K, H - 14, 13, o.baslik);
    yazi(W - K - 24, H - 14, 10, `Sayfa ${j * nx + i + 1}/${nx * ny}`);
    o.notlar.forEach((s, q) => yazi(K, H - 20 - q * 4.6, 8.5, s));
    c.push("0.3 w 0.6 G");
    c.push(`${f(K)} ${f(K)} ${f(w)} ${f(h)} re S`);
    c.push("[4 3] 0 d"); // komşu sayfanın bineceği hat
    if (i > 0) cizgi(K + B, K, K + B, K + h);
    if (j > 0) cizgi(K, K + h - B, K + w, K + h - B);
    c.push("[] 0 d q");
    c.push(`${f(K)} ${f(K)} ${f(w)} ${f(h)} re W n 0.5 w 0.72 G`);
    for (const P of o.hatlar || []) c.push(P.map((p, q) => `${X(p[0])} ${Y(p[1])} ${q ? "l" : "m"}`).join(" ") + " S");
    c.push("0.8 w 0 G");
    for (const p of o.delikler) {
      const r = 4, k = r * 0.5523, cx = K + p.x - ox, cy = K + p.y - oy;
      c.push(`${f(cx + r)} ${f(cy)} m ${f(cx + r)} ${f(cy + k)} ${f(cx + k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} c ${f(cx - k)} ${f(cy + r)} ${f(cx - r)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} c ${f(cx - r)} ${f(cy - k)} ${f(cx - k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} c ${f(cx + k)} ${f(cy - r)} ${f(cx + r)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} c S`);
      cizgi(cx - 14, cy, cx + 14, cy);
      cizgi(cx, cy - 14, cx, cy + 14);
      yazi(cx + 6, cy + 6, 9, p.ad);
    }
    c.push("Q 0.8 w 0 G");
    cizgi(W - K - 50, H - 22, W - K, H - 22);
    for (const q of [0, 50]) cizgi(W - K - q, H - 23.5, W - K - q, H - 20.5);
    yazi(W - K - 50, H - 27.5, 8.5, "Bu çizgi 50 mm olmalı");
    sayfalar.push(c.join("\n"));
  }
  // PDF nesneleri
  const N = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Kids [${sayfalar.map((_, i) => `${4 + 2 * i} 0 R`).join(" ")}] /Count ${sayfalar.length} >>`,
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [${FARK}] >> >>`];
  sayfalar.forEach((s, i) => {
    N.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(W)} ${f(H)}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + 2 * i} 0 R >>`);
    N.push(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
  });
  let p = "%PDF-1.4\n";
  const yer = N.map((s, i) => { const y = p.length; p += `${i + 1} 0 obj\n${s}\nendobj\n`; return y; });
  const xr = p.length;
  p += `xref\n0 ${N.length + 1}\n0000000000 65535 f \n${yer.map((y) => String(y).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${N.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  return Uint8Array.from(p, (ch) => ch.charCodeAt(0));
}
