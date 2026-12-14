/* ==========================================================================
   LABİRENTLİ HEDİYE KUTUSU — GEOMETRİ (saf, DOM'suz)

   Yalnız manifold-3d (../../_adjy/geo.js) kullanır; Node'da da çalışır.
   Kapaktaki yazının konturu dışarıdan gelir (main.js tarayıcı yazı
   tipiyle tuvale çizip kontura çevirir; Node testi yer tutucu verir).

   Parçalar (hepsi ayrı basılır, desteksiz):
     govde : tabanlı kap. Dış yüzüne oyulmuş labirent (kapağın pimi
             bunda yürür). Dik basılır, taban tablada.
     kapak : kapağın kendisi; iç duvarında 45° konik pim, altta tırtıllı
             kavrama bandı, yan yüzde seçilen doku. Ağzı tablada, üstü
             yukarıda basılır: iç tavan 45° koni (köprü yok), üstteki
             düz yüzde kabartma yazı.
     yazi  : kapak üstündeki isim / not ve kenar halkası (ikinci renk,
             kapakla aynı orijinde; renk değişimi tek katmanda).
     ic    : (yalnız 2 katman) gövdenin içine giren ters kap. Dış
             yüzünde ikinci labirent; pimi gövdenin iç duvarında. Başı
             tablada basılır (ters).

   Oluk kesiti: 2 mm derin, tabanı 1,6 mm, iki yanı 45° (trapez). Yatay
   oluklar kesitin dönüşü, dikeyler prizma, uçlar ve kavşaklar 45° kesik
   koni: tavanlar ve uç kapakları da 45°, dik basılan silindirde destek
   gerekmez (bkz. labirentOyugu).

   Bütün uzunluklar mm. Z yukarı.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const KAT = 0.2;
export const SINIR = { cap: [30, 80], yuk: [40, 110] };
export const ZORLUKLAR = ["kolay", "orta", "zor"];
export const DOKULAR = ["duz", "tirtil", "dalga"];

/**
 * Zorluk: adim = hücre aralığı (ızgara sıklığı), yeni = büyüyen ağaç
 * algoritmasında en yeni hücreyi seçme olasılığı (1: derinlik öncelikli,
 * az çıkmaz sokak; 0'a yakın: Prim benzeri, çok kısa çıkmaz), hedef =
 * kapalı konum (çıkış) hücresi seçilirken istenen çözüm uzunluğu
 * (alt sıradaki en uzak hücreye oranla).
 */
export const ZORLUK = {
  kolay: { adim: 11.5, yeni: 1.0, hedef: 0.35, ad: "Kolay" },
  orta: { adim: 9.5, yeni: 0.55, hedef: 0.75, ad: "Orta" },
  zor: { adim: 8.0, yeni: 0.15, hedef: 1.0, ad: "Zor" },
};

export const OLUK = { derin: 2.0, taban: 1.6 }; // ağız genişliği = taban + 2·derin = 5,6
export const OLUK_AGIZ = OLUK.taban + 2 * OLUK.derin;
const UZ = 0.6; // frezenin yüzeyin üstüne taşan kısmı (temiz kesim)
export const BOSLUK = {
  pimYatay: 0.45, // pim yanı – oluk yanı, yatayda (45° yüzeyler arası dik boşluk 0,32)
  pimUc: 0.4, // pim ucu – oluk tabanı
  capta: 0.55, // kapak–gövde (ve iç kutu–gövde) çapta
  dikey: 0.3, // kapak ağzı – taban halkası (modelde)
};
const RB = BOSLUK.capta / 2;
const DUVAR = OLUK.derin + 1.8; // labirentli duvar
const KAPAK_DUVAR = 2.4;
const TABAN_H = 7.0; // taban halkası yüksekliği (kapak bunun üstüne oturur)
const TABAN_KAL = 2.4; // gövde tabanı
const PIM_Z = 5.5; // pim merkezi, kapak ağzından bu kadar yukarıda
export const CEP = 2.0; // tık cebi: kapak kapanınca bu kadar düşer, dönemez
const CEP_PAY = 0.6; // cebin ucu pimin bu kadar ötesinde (pim cebin dibine değmez)
const UST_PAY = 5.2; // en üst sıra merkezi ile gövde ağzı arası en az
const ALT_PAY = 5.8; // iç kutu: en alt sıra merkezi ile ağız arası en az
const EN_AZ_ADIM = 8.0; // oluk ağzı 5,6 + 2,4 mm sırt
const KAFA_H = 8.0; // iç kutunun tırtıllı başı
const KAFA_UST = 2.0; // iç kutu tavan kalınlığı
export const YAZI_H = 0.8; // kabartma yazı (4 katman)
const KAPAK_UST = 1.6; // kapak tavanı üstündeki en az et (8 katman)
const TAVAN_R = 4.0; // iç koni tepesindeki düz tavan yarıçapı (8 mm köprü)

const kis = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
const segSay = (R, uz = 1.0) => Math.max(96, Math.ceil((2 * Math.PI * R) / uz / 8) * 8);

/** Ayarları sınırlar içine alır */
export function ayarlariDuzenle(A = {}) {
  return {
    zorluk: ZORLUKLAR.includes(A.zorluk) ? A.zorluk : "orta",
    tohum: (Math.abs(Math.round(+A.tohum)) % 1000000) || 1,
    cap: kis(+A.cap, ...SINIR.cap),
    yuk: kis(+A.yuk, ...SINIR.yuk),
    katman: +A.katman === 2 ? 2 : 1,
    doku: DOKULAR.includes(A.doku) ? A.doku : "duz",
    renkGovde: A.renkGovde ?? 0x2f4a3a,
    renkKapak: A.renkKapak ?? 0xe9dfc8,
    renkYazi: A.renkYazi ?? 0xb5482f,
    yazi: A.yazi || null,
  };
}

// ---------------------------------------------------------------- RASTGELE
/** Tohumlu rastgele sayı (mulberry32): aynı tohum, aynı labirent */
export function rastgele(tohum) {
  let a = (tohum >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- LABİRENT
/**
 * Sarılan ızgarada (sütunlar çevrede döner) mükemmel labirent: büyüyen
 * ağaç algoritması, tohumlu. Satır 0 kapalı konum tarafı (çıkış), satır
 * Nr−1 giriş tarafı. Çıkış hücresi satır 0'dan, BFS uzaklığı zorluğun
 * hedefine en yakın olanı.
 */
export function labirentUret(Nc, Nr, tohum, zorluk) {
  const Z = ZORLUK[zorluk] || ZORLUK.orta;
  const R = rastgele(tohum);
  const N = Nc * Nr;
  const id = (r, c) => r * Nc + ((c % Nc) + Nc) % Nc;
  const komsu = Array.from({ length: N }, () => []);
  const gecitler = [];
  const bag = (a, b) => {
    komsu[a].push(b);
    komsu[b].push(a);
    gecitler.push([a, b]);
  };
  const ziyaret = new Uint8Array(N);
  const bas = Math.floor(R() * N);
  ziyaret[bas] = 1;
  const liste = [bas];
  while (liste.length) {
    const i = R() < Z.yeni ? liste.length - 1 : Math.floor(R() * liste.length);
    const h = liste[i];
    const r = Math.floor(h / Nc), c = h % Nc;
    const aday = [];
    if (r > 0) aday.push(id(r - 1, c));
    if (r < Nr - 1) aday.push(id(r + 1, c));
    aday.push(id(r, c - 1), id(r, c + 1));
    const bos = aday.filter((n) => !ziyaret[n]);
    if (!bos.length) {
      liste.splice(i, 1);
      continue;
    }
    const n = bos[Math.floor(R() * bos.length)];
    ziyaret[n] = 1;
    bag(h, n);
    liste.push(n);
  }
  // Giriş: en üst sıradan rastgele sütun
  const giris = id(Nr - 1, Math.floor(R() * Nc));
  const { uzak, once } = bfs(komsu, giris);
  // Çıkış: satır 0, hedef uzunluğa en yakın
  let enUzun = 0;
  for (let c = 0; c < Nc; c++) enUzun = Math.max(enUzun, uzak[id(0, c)]);
  const hedef = Math.max(Nr - 1, Math.round(enUzun * Z.hedef));
  let cikis = id(0, 0), fark = Infinity;
  const sira = Array.from({ length: Nc }, (_, c) => c);
  for (let i = Nc - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [sira[i], sira[j]] = [sira[j], sira[i]];
  }
  for (const c of sira) {
    const f = Math.abs(uzak[id(0, c)] - hedef);
    if (f < fark) {
      fark = f;
      cikis = id(0, c);
    }
  }
  const yol = [];
  for (let h = cikis; h !== -1; h = once[h]) yol.push(h);
  yol.reverse(); // girişten çıkışa
  const cikmaz = komsu.filter((k, h) => k.length === 1 && h !== giris && h !== cikis).length;
  return {
    Nc, Nr, giris, cikis, gecitler, komsu, yol,
    cozumAdim: yol.length - 1,
    cikmaz,
    cikmazOrani: cikmaz / N,
    enUzun,
  };
}

export function bfs(komsu, bas) {
  const uzak = new Int32Array(komsu.length).fill(-1);
  const once = new Int32Array(komsu.length).fill(-1);
  uzak[bas] = 0;
  const q = [bas];
  for (let i = 0; i < q.length; i++) {
    const h = q[i];
    for (const n of komsu[h]) {
      if (uzak[n] < 0) {
        uzak[n] = uzak[h] + 1;
        once[n] = h;
        q.push(n);
      }
    }
  }
  return { uzak, once };
}

/**
 * Satır yerleşimi: z0'dan başlayıp 'alan' içine en az 3 satır. Adım
 * zorluğa göre; alan yetmezse (adım < 8 mm) eksik yükseklik döner.
 */
function satirPlani(alan, adim) {
  const Nr = Math.max(3, Math.min(Math.floor(alan / adim + 0.5), Math.floor(alan / EN_AZ_ADIM)) + 1);
  let pz = alan / (Nr - 1);
  let ek = 0;
  if (pz < EN_AZ_ADIM) {
    ek = EN_AZ_ADIM * (Nr - 1) - alan;
    pz = EN_AZ_ADIM;
  }
  return { Nr, pz, ek };
}

function sutunSay(R, adim) {
  const C = 2 * Math.PI * R;
  return Math.max(6, Math.min(Math.round(C / adim), Math.floor(C / EN_AZ_ADIM)));
}

// ---------------------------------------------------------------- OLUK
/*
 * Oyuk, doğrudan silindir koordinatında üç tür parçadan kurulur:
 *   yatay koşu : bir satırdaki ardışık yatay geçitler → oluk kesitinin
 *                (trapez) kısmi dönüşü (revolve): tam yay, sarma yok;
 *   dikey koşu : bir sütundaki ardışık dikey geçitler (+ giriş ve tık
 *                cebi uzantıları) → trapez prizması, Z'de;
 *   düğüm      : koşu uçları, kavşaklar ve çıkmazlarda 45° kesik koni
 *                (ekseni yarıçap doğrultusunda): uçların ve dikey oluk
 *                tavanlarının 45° kapağı.
 * Düğüm konisi oluktan DUGUM_PAY kadar geniş ve biraz derin, koşuların
 * üstü de biraz taşkın: hiçbir yüz çakışmaz ya da teğet olmaz (çakışan
 * ya da teğet yüzler birleşimi hem yavaşlatıyor hem bozuk ağ veriyordu).
 */
const DUGUM_PAY = 0.06;

/** Oluk kesiti (r, z) düzleminde, z = 0 merkezli; dönel parçalar için */
function olukKesiti(R) {
  const a = OLUK_AGIZ / 2 + UZ, t = OLUK.taban / 2;
  return [[R - OLUK.derin, -t], [R + UZ, -a], [R + UZ, a], [R - OLUK.derin, t]];
}

/** Dikey oluk prizması: θ = aci (derece), z0..z1 */
function dikeyOluk(R, aci, z0, z1) {
  const ek = 0.3; // dış yüz dönel parçalarınkine teğet olmasın
  const a = OLUK_AGIZ / 2 + UZ + ek, t = OLUK.taban / 2;
  const cs = new G.CS([[[R - OLUK.derin, -t], [R + UZ + ek, -a], [R + UZ + ek, a], [R - OLUK.derin, t]]], "Positive");
  const m0 = cs.extrude(z1 - z0);
  cs.delete();
  const m1 = m0.translate([0, 0, z0]);
  m0.delete();
  const m2 = m1.rotate([0, 0, aci]);
  m1.delete();
  return m2;
}

/** Yatay oluk: θ = aci0'dan derece kadar, z yüksekliğinde */
function yatayOluk(R, aci0, derece, z) {
  const cs = new G.CS([olukKesiti(R).map(([r, y]) => [r, y + z])], "Positive");
  const seg = Math.max(4, Math.ceil(((derece / 360) * 2 * Math.PI * (R + UZ)) / 1.0));
  const m0 = cs.revolve(seg, derece);
  cs.delete();
  const m1 = m0.rotate([0, 0, aci0]);
  m0.delete();
  return m1;
}

/** Düğüm: 45° kesik koni, ekseni yarıçap doğrultusunda */
function dugum(R, aci, z) {
  const d = OLUK.derin + 0.05, ust = UZ + 0.15;
  const rT = OLUK.taban / 2 + DUGUM_PAY - 0.05;
  const h = d + ust;
  const c = G.M.cylinder(h, rT, rT + h, 24);
  const c1 = c.rotate([0, 90, 0]);
  c.delete();
  const c2 = c1.translate([R - d, 0, z]);
  c1.delete();
  const c3 = c2.rotate([0, 0, aci]);
  c2.delete();
  return c3;
}

/**
 * Labirent oyuğu (silindirden çıkarılacak katı).
 * R: labirent silindiri yarıçapı, satirZ: satır merkez yükseklikleri,
 * girisZ: giriş oluğunun ucu (kenarın ötesi), cepYon: −1 aşağı / +1 yukarı.
 */
function labirentOyugu(lab, R, satirZ, girisZ, cepYon) {
  const { Nc } = lab;
  const Nr = satirZ.length;
  const da = 360 / Nc;
  const sag = new Uint8Array(Nc * Nr); // h → sağdaki (c+1) hücre
  const ust = new Uint8Array(Nc * Nr); // h → üstteki (r+1) hücre
  for (const [p, q] of lab.gecitler) {
    const rp = Math.floor(p / Nc), rq = Math.floor(q / Nc);
    if (rp === rq) {
      if (((p % Nc) + 1) % Nc === q % Nc) sag[p] = 1;
      else sag[q] = 1;
    } else ust[rp < rq ? p : q] = 1;
  }
  const sol = (h) => sag[Math.floor(h / Nc) * Nc + ((h % Nc) - 1 + Nc) % Nc];
  const alt = (h) => h >= Nc && ust[h - Nc];
  const parca = [];
  // yatay koşular
  for (let r = 0; r < Nr; r++) {
    for (let c = 0; c < Nc; c++) {
      const h = r * Nc + c;
      if (!sag[h] || sol(h)) continue;
      let n = 0;
      for (let k = h; sag[k] && n < Nc; k = r * Nc + ((k % Nc) + 1) % Nc) n++;
      parca.push(yatayOluk(R, c * da, n * da, satirZ[r]));
    }
  }
  // dikey koşular (+ giriş ve cep uzantıları)
  const cepUc = satirZ[Math.floor(lab.cikis / Nc)] + cepYon * (CEP + CEP_PAY);
  const uzanti = (h) => {
    const z = [];
    if (h === lab.giris) z.push(girisZ);
    if (h === lab.cikis) z.push(cepUc);
    return z;
  };
  const kullanildi = new Set();
  for (let c = 0; c < Nc; c++) {
    for (let r = 0; r < Nr; r++) {
      const h = r * Nc + c;
      if (!ust[h] || alt(h)) continue;
      let k = r;
      while (k < Nr - 1 && ust[k * Nc + c]) k++;
      const zs = [satirZ[r], satirZ[k]];
      for (const u of [h, k * Nc + c]) for (const z of uzanti(u)) { zs.push(z); kullanildi.add(u + ":" + z); }
      parca.push(dikeyOluk(R, c * da, Math.min(...zs), Math.max(...zs)));
    }
  }
  for (const h of [lab.giris, lab.cikis]) {
    for (const z of uzanti(h)) {
      if (kullanildi.has(h + ":" + z)) continue;
      const z0 = satirZ[Math.floor(h / Nc)];
      parca.push(dikeyOluk(R, (h % Nc) * da, Math.min(z0, z), Math.max(z0, z)));
    }
  }
  // düğümler: düz bir koşunun ortası dışındaki her hücre
  for (let h = 0; h < Nc * Nr; h++) {
    const y = !!sag[h] + !!sol(h), d = !!ust[h] + !!alt(h);
    const ortada = (y === 2 && d === 0) || (y === 0 && d === 2);
    if (!ortada || h === lab.giris || h === lab.cikis) parca.push(dugum(R, (h % Nc) * da, satirZ[Math.floor(h / Nc)]));
  }
  parca.push(dugum(R, (lab.cikis % Nc) * da, cepUc));
  const u = G.M.union(parca);
  parca.forEach((m) => m.delete());
  return u;
}

/**
 * Oyuk çıkarıldıktan sonra düğümlerde kalabilen sıfır hacimli kırıntı
 * kabukları atar (sayısal; geometride karşılığı yok). Girdi silinir.
 */
function kirintiAt(m) {
  const p = m.decompose();
  if (p.length <= 1) {
    p.forEach((x) => x.delete());
    return m;
  }
  const kal = p.filter((x) => Math.abs(x.volume()) > 1);
  const t = G.M.compose(kal);
  p.forEach((x) => x.delete());
  m.delete();
  return t;
}

/** Hücre merkezinin dünya konumu: { aci (derece), z } */
function hucreKonum(lab, h, satirZ) {
  return { aci: ((h % lab.Nc) / lab.Nc) * 360, z: satirZ[Math.floor(h / lab.Nc)] };
}

// ---------------------------------------------------------------- PİM
/**
 * 45° konik pim, θ = 0'da, merkezi z'de; ucu eksene bakar.
 * Rlab: pimin yürüdüğü labirent silindiri, Rkok: pimin gömüldüğü duvar içi.
 */
function pimKur(Rlab, Rkok, z) {
  const rUc = Rlab - OLUK.derin + BOSLUK.pimUc;
  const pUc = OLUK.taban / 2 + BOSLUK.pimUc - BOSLUK.pimYatay; // 0,75
  const h = Rkok - rUc;
  const c = G.M.cylinder(h, pUc, pUc + h, 40);
  const d = c.rotate([0, 90, 0]);
  c.delete();
  const t = d.translate([rUc, 0, z]);
  d.delete();
  return t;
}

// ---------------------------------------------------------------- DOKULU DÖNEL KATI
/**
 * Dış yüzü r(θ, z) olan dönel katı (tek kapalı ağ, CSG yok): alt ve üst
 * pah, bantlar (her biri 45° rampalı derinlik × desen). Desen 0..1.
 * M: çevre örnek sayısı (desen periyotlarının katı olmalı).
 */
function dokuluKati({ R, z1, altPah = 0.8, ustPah = 0.8, bantlar = [], M }) {
  const zs = new Set([0, altPah, z1 - ustPah, z1]);
  for (const b of bantlar) {
    const d = b.derin;
    [b.a, b.a + d, b.b - d, b.b].forEach((z) => zs.add(+z.toFixed(4)));
    if (b.zAdim) for (let z = b.a + d; z < b.b - d; z += b.zAdim) zs.add(+z.toFixed(4));
  }
  const Z = [...zs].filter((z) => z >= 0 && z <= z1).sort((p, q) => p - q);
  const pah = (z) => Math.max(0, altPah - z) + Math.max(0, z - (z1 - ustPah));
  const ring = [];
  const cs = new Float64Array(M), sn = new Float64Array(M), th = new Float64Array(M);
  for (let j = 0; j < M; j++) {
    th[j] = (j / M) * Math.PI * 2;
    cs[j] = Math.cos(th[j]);
    sn[j] = Math.sin(th[j]);
  }
  for (const z of Z) {
    const h = new Float64Array(M * 3);
    for (let j = 0; j < M; j++) {
      let r = R - pah(z);
      for (const b of bantlar) {
        const dz = Math.min(b.derin, z - b.a, b.b - z);
        if (dz > 0) r -= dz * b.desen(th[j], z);
      }
      h[j * 3] = r * cs[j];
      h[j * 3 + 1] = r * sn[j];
      h[j * 3 + 2] = z;
    }
    ring.push(h);
  }
  const nT = (Z.length - 1) * M * 2 + 2 * M;
  const u = new Float32Array(nT * 9);
  let o = 0;
  const yaz = (h, j) => {
    u[o++] = h[j * 3]; u[o++] = h[j * 3 + 1]; u[o++] = h[j * 3 + 2];
  };
  const yazP = (x, y, z) => { u[o++] = x; u[o++] = y; u[o++] = z; };
  for (let i = 0; i < Z.length - 1; i++) {
    const A = ring[i], B = ring[i + 1];
    for (let j = 0; j < M; j++) {
      const j1 = (j + 1) % M;
      yaz(A, j); yaz(A, j1); yaz(B, j1);
      yaz(A, j); yaz(B, j1); yaz(B, j);
    }
  }
  const alt = ring[0], ust = ring[Z.length - 1];
  for (let j = 0; j < M; j++) {
    const j1 = (j + 1) % M;
    yazP(0, 0, 0); yaz(alt, j1); yaz(alt, j);
    yazP(0, 0, z1); yaz(ust, j); yaz(ust, j1);
  }
  return G.ucgendenManifold(u, 1e-4);
}

/** Desenler (θ radyan) */
const DESEN = {
  // Kavrama bandı: yuvarlak oluklar
  oluk: (N) => (t) => 0.5 - 0.5 * Math.cos(N * t),
  // İnce V tırtıl
  tirtil: (N) => (t) => {
    const f = (N * t) / (2 * Math.PI);
    return 1 - Math.abs(2 * (f - Math.floor(f)) - 1);
  },
  // Kıvrılan yivler: yan yana dalgalanan oluklar
  dalga: (N, A, L) => (t, z) => 0.5 + 0.5 * Math.cos(N * t + A * Math.sin((2 * Math.PI * z) / L)),
};

/** Çevre örnek sayısı: ~0,6 mm, 24'ün katı (desen periyotları tam bölünsün) */
const cevreOrnek = (R) => Math.max(240, Math.round((2 * Math.PI * R) / 0.6 / 24) * 24);

// ---------------------------------------------------------------- PROFİLLER
const donel = (noktalar, R) => {
  const cs = new G.CS([noktalar], "Positive");
  const m = cs.revolve(segSay(R));
  cs.delete();
  return m;
};

// ---------------------------------------------------------------- KAPAK YAZISI
/**
 * Yazı satırlarını (kontur, mm, y yukarı) R yarıçaplı daireye sığdırır.
 * Satır 1 büyük (isim), satır 2 küçük (not). Kabartma: z0'dan YAZI_H.
 */
function yaziKur(yazi, Rt, z0, uyarilar) {
  const satirlar = (yazi?.satirlar || []).filter((s) => s && s.donguler && s.donguler.length);
  if (!satirlar.length) return { man: null, boy: [] };
  const olc = satirlar.map((s) => ({ w: s.kutu.x1 - s.kutu.x0, h: s.kutu.y1 - s.kutu.y0, s }));
  const oran = [1, 0.58];
  const bosluk = 0.16;
  const yerles = (H1) => {
    const hs = olc.map((o, i) => H1 * oran[i]);
    const ws = olc.map((o, i) => (o.w * hs[i]) / o.h);
    const top = hs.reduce((p, q) => p + q, 0) + (hs.length - 1) * bosluk * H1;
    let y = top / 2;
    const k = [];
    for (let i = 0; i < hs.length; i++) {
      k.push({ y1: y, y0: y - hs[i], w: ws[i], h: hs[i] });
      y -= hs[i] + bosluk * H1;
    }
    return k;
  };
  const sigar = (H1, dx = 0, dy = 0) => yerles(H1).every((k) => (Math.abs(dx) + k.w / 2) ** 2 + Math.max((k.y1 + dy) ** 2, (k.y0 + dy) ** 2) <= Rt * Rt);
  const enBuyuk = (tavan) => {
    let lo = 0.5, hi = tavan;
    if (sigar(hi)) lo = hi;
    else for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (sigar(m)) lo = m; else hi = m; }
    return lo;
  };
  const h0 = enBuyuk(Rt * (satirlar.length > 1 ? 0.62 : 0.72));
  // 2B yerleşim (yazi.yer: mm kaydırma, sığan boya göre oran); varsayılan (0, 0, 1) eskisinin aynısı.
  // Boy önce sığan en büyüğe, kaydırma sonra kapakta kaldığı kadara sınırlanır.
  const ys = Math.max(0.3, Number(yazi.yer?.s) || 1);
  const lo = ys <= 1 ? Math.max(Math.min(h0, 0.5), h0 * ys) : Math.max(h0, Math.min(h0 * ys, enBuyuk(Rt * 2)));
  let dx = Number(yazi.yer?.x) || 0, dy = Number(yazi.yer?.y) || 0;
  if ((dx || dy) && !sigar(lo, dx, dy)) {
    let a = 0, b = 1;
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (sigar(lo, dx * m, dy * m)) a = m; else b = m; }
    dx *= a;
    dy *= a;
  }
  const yer = yerles(lo);
  const parca = [];
  const boy = [];
  satirlar.forEach((s, i) => {
    const k = yer[i];
    const sc = k.h / (s.kutu.y1 - s.kutu.y0);
    const cs0 = new G.CS(s.donguler.map((d) => d.map((q) => (Array.isArray(q) ? q : [q.x, q.y]))), "EvenOdd");
    const cx = (s.kutu.x0 + s.kutu.x1) / 2, cy = (s.kutu.y0 + s.kutu.y1) / 2;
    const cs1 = cs0.translate([-cx, -cy]);
    const cs2 = cs1.scale([sc, sc]);
    const cs3 = cs2.translate([dx, (k.y0 + k.y1) / 2 + dy]);
    [cs0, cs1, cs2].forEach((c) => c.delete());
    parca.push(cs3);
    boy.push(k.h);
  });
  if (boy[1] !== undefined && boy[1] < 4.2) uyarilar.push("Not satırı uzun: harfler küçük kalıyor, kısaltın");
  if (boy[0] < 6) uyarilar.push("İsim uzun: harfler küçük kalıyor, kısaltın");
  const bir = G.CS.union(parca);
  parca.forEach((c) => c.delete());
  const daire = G.CS.circle(Rt + 0.6, 96);
  const kirp = bir.intersect(daire);
  bir.delete();
  daire.delete();
  const sade = kirp.simplify(0.01);
  kirp.delete();
  const man = sade.extrude(YAZI_H).translate([0, 0, z0]);
  sade.delete();
  const yy0 = Math.min(...yer.map((k) => k.y0)) + dy, yy1 = Math.max(...yer.map((k) => k.y1)) + dy;
  const kutu = { cx: dx, cy: (yy0 + yy1) / 2, w: Math.max(...yer.map((k) => k.w)), h: yy1 - yy0 };
  return { man, boy, yer: { x: dx, y: dy, s: lo / h0, kutu } };
}

// ---------------------------------------------------------------- MODEL
/**
 * @returns {{
 *   parcalar: [{ ad, renk, man, baski: "dik"|"ters", yukseklik }],
 *   yerlesim: { kapakZ, kapakAci, icZ, girisAci, girisAci2 },
 *   labirentler: [{ lab, R, satirZ, pimZ (kapalı), ... }],
 *   bilgi, olcu
 * }}
 * man: baskı yönünde (Z = 0 tablada). "ters" parça montajda X ekseninde
 * 180° döner ve yukseklik kadar yukarı kalkar.
 */
export function modelKur(A, onb = null) {
  const P = ayarlariDuzenle(A);
  const Z = ZORLUK[P.zorluk];
  const uyarilar = [];
  const Rc = P.cap / 2;
  const iki = P.katman === 2;

  // ---- yarıçaplar
  const Ri = iki ? Rc + DUVAR : null; // iç kutu dış (labirent 2)
  const Rgc = iki ? Ri + RB : Rc; // gövde iç
  const Rb = Rgc + DUVAR; // gövde dış (labirent 1)
  const Rk = Rb + RB; // kapak iç
  const Rko = Rk + KAPAK_DUVAR; // kapak dış
  const Rf = Rko; // taban halkası, kapakla aynı hizada
  const Rh = iki ? Rb - 0.4 : null; // iç kutu başı

  // ---- yükseklikler (montaj, z = 0 masa)
  const zcf = TABAN_KAL;
  const zpc = TABAN_H + BOSLUK.dikey + PIM_Z; // kapalıyken pim merkezi
  const z0 = zpc + CEP; // labirent 1 alt sıra
  let hic = P.yuk; // iki katmanda iç kutunun iç yüksekliği
  const zir = zcf + BOSLUK.dikey; // iç kutu ağzı (iki katman)
  const govdeUst = (h) => (iki ? zir + h + KAFA_UST - KAFA_H - BOSLUK.dikey : zcf + h);

  // Labirent 1 (gövde)
  let plan1 = satirPlani(govdeUst(hic) - UST_PAY - z0, Z.adim);
  hic += plan1.ek;
  // Labirent 2 (iç kutu): pim gövde ağzının PIM_Z altında
  let plan2 = null, zc2 = 0;
  if (iki) {
    const alan2 = () => govdeUst(hic) - PIM_Z - zir - CEP - ALT_PAY;
    plan2 = satirPlani(alan2(), Z.adim * 0.92);
    if (plan2.ek > 0) {
      hic += plan2.ek;
      plan2 = satirPlani(alan2(), Z.adim * 0.92);
      plan1 = satirPlani(govdeUst(hic) - UST_PAY - z0, Z.adim);
    }
    zc2 = govdeUst(hic) - PIM_Z - zir;
  }
  if (hic > P.yuk + 0.01) uyarilar.push(`Labirente yer açmak için iç yükseklik ${hic.toFixed(0)} mm'ye çıkarıldı`);
  const zbt = govdeUst(hic);
  const satir1 = Array.from({ length: plan1.Nr }, (_, i) => z0 + i * plan1.pz);
  const satir2 = iki ? Array.from({ length: plan2.Nr }, (_, i) => zc2 - CEP - i * plan2.pz) : null; // satır 0 = cep tarafı (üst)

  const Nc1 = sutunSay(Rb, Z.adim);
  const lab1 = labirentUret(Nc1, plan1.Nr, P.tohum, P.zorluk);
  const Nc2 = iki ? sutunSay(Ri, Z.adim * 0.92) : 0;
  const lab2 = iki ? labirentUret(Nc2, plan2.Nr, (P.tohum * 2654435761 + 97) >>> 0, P.zorluk) : null;

  // ---- kapak iç tavanı: içindekilerin üstünden 45° koni
  const engel = [[Rb, zbt - 0.8], [Rb - 0.8, zbt]];
  let zkh = zbt; // içerideki en yüksek nokta (kapalı)
  if (iki) {
    const kUst = zbt + BOSLUK.dikey + KAFA_H;
    engel.push([Rh, kUst - 0.8], [Rh - 0.8, kUst]);
    zkh = kUst;
  }
  const PAY = 1.0;
  let za = zkh - 4; // silindirik iç yüzün bittiği yükseklik
  for (const [r, z] of engel) za = Math.max(za, z + PAY - (Rk - r));
  const zlr = TABAN_H + BOSLUK.dikey; // kapak ağzı (kapalı)
  const zTavan = za + (Rk - TAVAN_R);
  const zUst = zTavan + KAPAK_UST; // kapak dış üst yüzü (montaj)
  const Hk = zUst - zlr; // kapak boyu

  // ---------------- GÖVDE
  const govdeAnahtar = JSON.stringify([P.zorluk, P.tohum, P.cap, hic, P.katman]);
  const govde = onbellekte(onb, "govde", govdeAnahtar, () => {
    const Rg = (Rgc + Rf) / 2; // kaymaz halka oyuğu
    const ic = iki ? 0.8 : 0.6;
    const prof = [
      [0, 0], [Rg - 1.3, 0], [Rg - 0.1, 1.2], [Rg + 0.1, 1.2], [Rg + 1.3, 0],
      [Rf - 0.8, 0], [Rf, 0.8], [Rf, TABAN_H - 0.6], [Rf - 0.6, TABAN_H],
      [Rb + 0.5, TABAN_H], [Rb, TABAN_H + 0.5],
      [Rb, zbt - 0.8], [Rb - 0.8, zbt], [Rgc + ic, zbt], [Rgc, zbt - ic],
      [Rgc, zcf + 1.0], [Rgc - 1.0, zcf], [0, zcf],
    ];
    const ham = donel(prof, Rf);
    const oyuk = labirentOyugu(lab1, Rb, satir1, zbt + OLUK_AGIZ, -1);
    let g = kirintiAt(ham.subtract(oyuk));
    ham.delete();
    oyuk.delete();
    if (iki) {
      const pim2 = pimKur(Ri, Rgc + 0.5, zbt - PIM_Z);
      const g2 = g.add(pim2);
      g.delete();
      pim2.delete();
      g = g2;
    }
    return g;
  });

  // ---------------- KAPAK (yerel: ağız z = 0)
  const kapakAnahtar = JSON.stringify([Rk, Hk, za - zlr, P.doku]);
  const kapak = onbellekte(onb, "kapak", kapakAnahtar, () => {
    const M = cevreOrnek(Rko);
    const bantlar = [{ a: 2.0, b: 15.0, derin: 0.7, desen: DESEN.oluk(M / 8) }];
    const t0 = 17.2, t1 = Hk - 1.2 - 2.6;
    if (P.doku === "tirtil" && t1 - t0 > 4) bantlar.push({ a: t0, b: t1, derin: 0.5, desen: DESEN.tirtil(M / 4) });
    if (P.doku === "dalga" && t1 - t0 > 4) {
      const N = M / 12;
      const adimMm = (2 * Math.PI * Rko) / N;
      bantlar.push({ a: t0, b: t1, derin: 0.6, desen: DESEN.dalga(N, (2 * Math.PI * 2.4) / adimMm, 26), zAdim: 0.8 });
    }
    const dis = dokuluKati({ R: Rko, z1: Hk, altPah: 0.8, ustPah: 1.2, bantlar, M });
    const zaL = za - zlr;
    const ic = donel([
      [0, -1], [Rk + 1.8, -1], [Rk, 0.8], [Rk, zaL], [TAVAN_R, zaL + Rk - TAVAN_R], [0, zaL + Rk - TAVAN_R],
    ], Rk);
    const kab = dis.subtract(ic);
    dis.delete();
    ic.delete();
    const pim = pimKur(Rb, Rk + 0.5, PIM_Z);
    const k = kab.add(pim);
    kab.delete();
    pim.delete();
    return k;
  });

  // ---------------- YAZI (kapak üstü, yerel)
  const yaziUyari = [];
  const Rt = Rko - 4.6;
  const yaziAnahtar = JSON.stringify([Rko, Hk, P.yazi ? P.yazi.anahtar || Math.random() : null]);
  let yaziBoy = [];
  const yazi = onbellekte(onb, "yazi", yaziAnahtar, () => {
    const halkaD = G.CS.circle(Rko - 2.4, segSay(Rko, 0.8));
    const halkaI = G.CS.circle(Rko - 3.6, segSay(Rko, 0.8));
    const halka = halkaD.subtract(halkaI);
    halkaD.delete();
    halkaI.delete();
    const hm = halka.extrude(YAZI_H).translate([0, 0, Hk]);
    halka.delete();
    const y = yaziKur(P.yazi, Rt, Hk, yaziUyari);
    yaziBoy = y.boy;
    if (!y.man) return { man: hm, uyari: yaziUyari, boy: [] };
    const t = hm.add(y.man);
    hm.delete();
    y.man.delete();
    return { man: t, uyari: yaziUyari, boy: yaziBoy, yer: y.yer };
  }, true);
  uyarilar.push(...(yazi.uyari || []));

  // ---------------- İÇ KUTU (iki katman; kullanım yönünde kurulur, ters basılır)
  let ick = null, icYuk = 0;
  if (iki) {
    const kafaAlt = zbt + BOSLUK.dikey - zir; // yerel
    icYuk = kafaAlt + KAFA_H;
    const icAnahtar = JSON.stringify([P.zorluk, P.tohum, P.cap, hic]);
    ick = onbellekte(onb, "ic", icAnahtar, () => {
      const govdeP = donel([[0, 0], [Ri - 0.8, 0], [Ri, 0.8], [Ri, kafaAlt + 0.5], [0, kafaAlt + 0.5]], Ri);
      const M = cevreOrnek(Rh);
      const kafa0 = dokuluKati({ R: Rh, z1: KAFA_H, altPah: 0.8, ustPah: 1.0, bantlar: [{ a: 1.4, b: KAFA_H - 1.6, derin: 0.6, desen: DESEN.oluk(M / 8) }], M });
      const kafa = kafa0.translate([0, 0, kafaAlt]);
      kafa0.delete();
      const dolu0 = govdeP.add(kafa);
      govdeP.delete();
      kafa.delete();
      // Başın üstünde ince süs halkası (oyma 0,8 × 0,4 mm; tablada basılır, köprüsü 0,8 mm)
      const rs = Math.max(6, Rh * 0.62);
      const hd = G.CS.circle(rs + 0.4, segSay(rs, 0.6)), hi = G.CS.circle(rs - 0.4, segSay(rs, 0.6));
      const hs = hd.subtract(hi);
      hd.delete();
      hi.delete();
      const halka = hs.extrude(1.4).translate([0, 0, icYuk - 0.4]);
      hs.delete();
      const dolu = dolu0.subtract(halka);
      dolu0.delete();
      halka.delete();
      const oy = donel([[0, -1], [Rc + 1.6, -1], [Rc, 0.6], [Rc, hic - 1.0], [Rc - 1.0, hic], [0, hic]], Rc);
      const kab = dolu.subtract(oy);
      dolu.delete();
      oy.delete();
      // Labirent 2: giriş altta (ağız), cep üstte; yerel z
      const oyuk = labirentOyugu(lab2, Ri, satir2.map((z) => z), -OLUK_AGIZ, +1);
      const k = kirintiAt(kab.subtract(oyuk));
      kab.delete();
      oyuk.delete();
      // Ters baskı yönü: başı tablada
      const t = k.rotate([180, 0, 0]);
      k.delete();
      const t2 = t.translate([0, 0, icYuk]);
      t.delete();
      return t2;
    });
  }

  // ---------------- YERLEŞİM
  const cik1 = hucreKonum(lab1, lab1.cikis, satir1);
  const gir1 = hucreKonum(lab1, lab1.giris, satir1);
  const yerlesim = {
    kapakZ: zlr,
    kapakAci: cik1.aci, // kapalıyken kapağın dönüşü (pim cebe oturur)
    girisAci: gir1.aci,
    icZ: zir,
    icYuk,
    icAci: 0,
  };
  if (iki) {
    // İç kutu kapalıyken: pim 2 (gövdede θ = 0) cebin içinde → iç kutu −çıkış açısı kadar döner
    const c2 = hucreKonum(lab2, lab2.cikis, satir2);
    yerlesim.icAci = -c2.aci;
    yerlesim.girisAci2 = hucreKonum(lab2, lab2.giris, satir2).aci;
  }

  const parcalar = [
    { ad: "govde", renk: P.renkGovde, man: govde, baski: "dik", yukseklik: zbt },
    { ad: "kapak", renk: P.renkKapak, man: kapak, baski: "dik", yukseklik: Hk },
    { ad: "yazi", renk: P.renkYazi, man: yazi.man, baski: "dik", yukseklik: Hk + YAZI_H },
  ];
  if (iki) parcalar.push({ ad: "ic", renk: P.renkKapak, man: ick, baski: "ters", yukseklik: icYuk });

  const cozum = (lab, satirZ, R) => {
    let mm = 0;
    for (let i = 1; i < lab.yol.length; i++) {
      const a = lab.yol[i - 1], b = lab.yol[i];
      mm += Math.floor(a / lab.Nc) === Math.floor(b / lab.Nc) ? (2 * Math.PI * R) / lab.Nc : Math.abs(satirZ[Math.floor(a / lab.Nc)] - satirZ[Math.floor(b / lab.Nc)]);
    }
    return mm;
  };
  const labirentler = [
    { lab: lab1, R: Rb, satirZ: satir1, pz: plan1.pz, ad: "Dış labirent", cozumMm: cozum(lab1, satir1, Rb), pimZ: zpc, girisYon: +1 },
  ];
  if (iki) labirentler.push({ lab: lab2, R: Ri, satirZ: satir2, pz: plan2.pz, ad: "İç labirent", cozumMm: cozum(lab2, satir2, Ri), pimZ: zc2, girisYon: -1 });

  const yukToplam = TABAN_H + BOSLUK.dikey + Hk + YAZI_H;
  return {
    P,
    parcalar,
    yerlesim,
    labirentler,
    olcu: { x: 2 * Rko, y: 2 * Rko, z: yukToplam },
    bilgi: {
      Rc, Ri, Rgc, Rb, Rk, Rko, Rh, zbt, zcf, zpc, zlr, za, zUst, Hk, hic, zir, zc2,
      icCap: P.cap, icYuk: iki ? hic + BOSLUK.dikey : zbt - zcf,
      yaziBoy: yazi.boy || [],
      yaziYer: yazi.yer ? { r: Rko, Rt, ...yazi.yer } : { r: Rko, Rt },
      uyarilar,
      pim: { rUc: Rb - OLUK.derin + BOSLUK.pimUc, cap: 2 * (OLUK.taban / 2 + BOSLUK.pimUc - BOSLUK.pimYatay) },
    },
  };
}

/**
 * Önbellek: anahtar aynıysa eski katıyı kullan, değiştiyse eskisini bırak.
 * onb yoksa her seferinde kurulur (çağıran siler).
 */
function onbellekte(onb, ad, anahtar, kur, nesne = false) {
  if (!onb) return kur();
  const e = onb[ad];
  if (e && e.anahtar === anahtar) return e.deger;
  if (e) {
    const m = nesne ? e.deger.man : e.deger;
    try { m && m.delete(); } catch { /* zaten silinmiş */ }
  }
  const deger = kur();
  onb[ad] = { anahtar, deger };
  return deger;
}

/** Önbelleği boşalt (WASM belleği) */
export function onbellekBosalt(onb) {
  for (const [ad, e] of Object.entries(onb || {})) {
    const m = ad === "yazi" ? e.deger.man : e.deger;
    try { m && m.delete(); } catch { /* */ }
    delete onb[ad];
  }
}

// ---------------------------------------------------------------- MONTAJ (test ve sahne)
/**
 * Parçanın montajdaki (kapalı kutu) dünya katısı. kapakAci / kapakZ verilirse
 * kapak o konumda (labirentte yürürken). Yeni Manifold döner (çağıran siler).
 */
export function montajda(m, ad, { kapakAci, kapakZ, icAci, icZ } = {}) {
  const y = m.yerlesim;
  const p = m.parcalar.find((q) => q.ad === ad);
  if (!p) return null;
  if (ad === "govde") return p.man.translate([0, 0, 0]);
  if (ad === "kapak" || ad === "yazi") {
    const r = p.man.rotate([0, 0, kapakAci ?? y.kapakAci]);
    const t = r.translate([0, 0, kapakZ ?? y.kapakZ]);
    r.delete();
    return t;
  }
  if (ad === "ic") {
    const r0 = p.man.rotate([180, 0, 0]);
    const r1 = r0.translate([0, 0, y.icYuk]);
    r0.delete();
    const r2 = r1.rotate([0, 0, icAci ?? y.icAci]);
    r1.delete();
    const t = r2.translate([0, 0, icZ ?? y.icZ]);
    r2.delete();
    return t;
  }
  return null;
}

/**
 * Çözüm yolu boyunca pimin konumları: kapalı konumdan (cep) girişe ve
 * dışarıya. Her biri { aci (derece), z (pim merkezi) }. adim mm'de örnek.
 */
export function pimYolu(L, adimMm = 1.5) {
  const { lab, R, satirZ } = L;
  const Nc = lab.Nc;
  const a = (2 * Math.PI * R) / Nc;
  const n = [];
  const yol = [...lab.yol].reverse(); // çıkıştan girişe
  // cep
  n.push({ x: (lab.cikis % Nc) * a, z: L.pimZ });
  let xOnce = null;
  for (const h of yol) {
    let x = (h % Nc) * a;
    if (xOnce !== null) {
      // en kısa yönden (dikiş)
      while (x - xOnce > (Nc * a) / 2) x -= Nc * a;
      while (xOnce - x > (Nc * a) / 2) x += Nc * a;
    }
    n.push({ x, z: satirZ[Math.floor(h / Nc)] });
    xOnce = x;
  }
  const son = n[n.length - 1];
  n.push({ x: son.x, z: son.z + L.girisYon * (OLUK_AGIZ + 2) });
  const ornek = [];
  for (let i = 1; i < n.length; i++) {
    const p = n[i - 1], q = n[i];
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    const k = Math.max(1, Math.ceil(d / adimMm));
    for (let s = i === 1 ? 0 : 1; s <= k; s++) {
      const t = s / k;
      const x = p.x + (q.x - p.x) * t;
      ornek.push({ aci: (x / R) * (180 / Math.PI), z: p.z + (q.z - p.z) * t });
    }
  }
  return ornek;
}

/**
 * Filament ve süre (Kobra S1, 0,2 mm, 3 çevre, %20 dolgu). Anycubic Slicer
 * Next ile 4 kutunun 9 parçası dilimlenip en küçük karelerle oturtuldu:
 * gram ≈ yoğunluk × (1,126 mm × yüzey alanı + %3,8 × hacim) (duvarlar ince,
 * kütlenin çoğu kabuk), süre ≈ gram / 27 g/sa (+ yazı renk değişimi).
 * Dilimleyiciye göre sapma: kütle ±%8, süre ±%10.
 */
export const OLCUM = { kabuk: 1.126, dolgu: 0.038, gSaat: 27, renkDegisim: 0.05 };
export function olcumHesap(parcalar, yogunluk = 1.24) {
  let kutleG = 0, hacimCm3 = 0;
  const parca = {};
  for (const p of parcalar) {
    if (!p.man) continue;
    const V = p.man.volume();
    const A = p.man.surfaceArea();
    const g = ((OLCUM.kabuk * A + OLCUM.dolgu * V) / 1000) * yogunluk;
    parca[p.ad] = g;
    kutleG += g;
    hacimCm3 += V / 1000;
  }
  const yaziVar = parcalar.some((p) => p.ad === "yazi" && p.man);
  const sureSaat = kutleG / OLCUM.gSaat + (yaziVar ? OLCUM.renkDegisim : 0);
  return { kutleG, sureSaat, hacimCm3, parca };
}

// ---------------------------------------------------------------- İŞÇİ PAKETİ
/**
 * modelKur sonucunu iş parçacıkları arası gönderilecek düz veriye çevirir.
 * gonderilen: { ad → Manifold } — aynı katı daha önce gönderildiyse ağ
 * yeniden gönderilmez (ayni: true). Katılar önbellekte kalır, silinmez.
 */
export function paketle(m, gonderilen = {}) {
  const aktar = [];
  // Bu modelde olmayan parça (ör. tek katta iç kutu) unutulsun: geri gelince yeniden gönderilir
  for (const ad of Object.keys(gonderilen)) if (!m.parcalar.some((p) => p.ad === ad)) delete gonderilen[ad];
  const olcum = olcumHesap(m.parcalar, 1.24);
  const olcumPetg = olcumHesap(m.parcalar, 1.27);
  const parcalar = m.parcalar.map((p) => {
    const kutu = p.man.boundingBox();
    const ozet = {
      ad: p.ad, renk: p.renk, baski: p.baski, yukseklik: p.yukseklik,
      kutu: { min: [...kutu.min], max: [...kutu.max] },
      hacimCm3: p.man.volume() / 1000,
    };
    if (gonderilen[p.ad] === p.man) return { ...ozet, ayni: true };
    gonderilen[p.ad] = p.man;
    const mesh = p.man.getMesh();
    const np = mesh.numProp;
    const nv = mesh.vertProperties.length / np;
    const pos = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) {
      pos[i * 3] = mesh.vertProperties[i * np];
      pos[i * 3 + 1] = mesh.vertProperties[i * np + 1];
      pos[i * 3 + 2] = mesh.vertProperties[i * np + 2];
    }
    const idx = new Uint32Array(mesh.triVerts);
    aktar.push(pos.buffer, idx.buffer);
    const d = G.denetle(p.man);
    return { ...ozet, pos, idx, denetim: { kapali: d.kapali, kabuk: d.kabuk, ucgen: d.ucgen } };
  });
  const labirentler = m.labirentler.map((L) => ({
    ad: L.ad, R: L.R, satirZ: L.satirZ, pz: L.pz, pimZ: L.pimZ, girisYon: L.girisYon,
    Nc: L.lab.Nc, Nr: L.lab.Nr, yol: L.lab.yol, giris: L.lab.giris, cikis: L.lab.cikis,
    cozumAdim: L.lab.cozumAdim, cozumMm: L.cozumMm, cikmaz: L.lab.cikmaz, cikmazOrani: L.lab.cikmazOrani,
  }));
  const { yazi, ...P } = m.P;
  return {
    sonuc: { P, parcalar, labirentler, yerlesim: m.yerlesim, olcu: m.olcu, bilgi: m.bilgi, olcum, olcumPetg },
    aktar,
  };
}
