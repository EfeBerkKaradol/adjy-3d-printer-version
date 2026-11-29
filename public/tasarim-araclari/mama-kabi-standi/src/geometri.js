/* ==========================================================================
   İSİMLİ YÜKSELTİLMİŞ MAMA KABI STANDI — GEOMETRİ (DOM'suz, Node'da da çalışır)

   Parçalar (hepsi manifold-3d, kapalı katı):
     Üst tabla   kap delikli plaka, tek parça. Üst yüzü yukarıda basılır;
                 altındaki halka oluk gövdenin üst dilini 0,3 mm boşlukla
                 kavrar (geçme). Delik = kap gövdesi + 1,5 mm; dudak plakaya oturur.
     Gövde       tek parça kutu: dört duvar, yuvarlak köşeler, altta 45°
                 pahlı etek (taban izi > tabla izi), köşelerde kaymaz ped
                 yuvaları, üstte geçme dili ve içeride 45° oturma kuşağı.
                 Dik basılır: bütün yüzler düşey ya da yukarı bakar.
     İsim levhası düz basılır, yazı/simge üstte ayrı renk (renk değişimi
                 tek katmanda). Arkasındaki iki kırlangıç oluk, gövdenin ön
                 yüzündeki iki kırlangıç raya yukarıdan geçer (0,3 mm boşluk).

   Neden tek parça kutu (ayrı ayak/panel yerine): yükseklik en fazla 180 mm,
   taban 236 mm'yi aşmıyor; kutu tablaya sığıyor. Kapalı kesitli kutu ayrı
   ayaklardan çok daha rijit, geçme yeri gevşemez, tutkal istemez; dik
   basılınca hiçbir yüzü sarkmaz (desteksiz).

   Koordinatlar mm, Z yukarı, ön yüz −Y. Montajlı duruşta taban Z=0.
   ========================================================================== */
import { G } from "../../_adjy/geo.js";

export const S = {
  TABLA: 236, // baskı tablasında kullanılabilir en uzun kenar
  KENAR: 7, // dudak ile tabla kenarı arası
  ARA: 3, // iki kabın dudakları arası
  TP: 6, // üst tabla kalınlığı
  DUVAR: 2.4, // gövde duvarı
  KUSAK: 3, // üstte içeri 45° oturma kuşağı (tabla burada daha geniş oturur)
  DIL: 1.2, // geçme dili kalınlığı
  DIL_IC: 2.1, // dilin dış kenardan içeri uzaklığı
  DIL_H: 3, // dil yüksekliği
  BOSLUK: 0.3, // geçme boşluğu
  RC: 12, // köşe yarıçapı
  ETEK: 5, // taban eteği (her yana)
  ETEK_DIK: 1.2, // eteğin düşey alt kenarı
  DELIK_PAY: 1.5, // delik = kap gövdesi + 1,5
  DUDAK_FARK: 8, // dudak ≥ gövde + 8
  BLOK: 26, // köşe ped bloğu
  BLOK_H: 6,
  PED_R: 6.6, // Ø12–12,7 kendinden yapışkanlı ped için Ø13,2 yuva
  PED_D: 1.2,
  PED_ICERI: 15,
  LEVHA_T: 5.6, // isim levhası kalınlığı (oymada oluk tavanı üstünde 1,3 mm kalsın)
  KABARTMA: 1.0, // yazı kabartması (5 × 0,2 mm katman)
  OYMA: 1.0, // oymada üst kat kalınlığı
  RAY: { taban: 8, uc: 12, derin: 3, k: 1.4 }, // kırlangıç ray kesiti; k: alt uç eğimi (54°)
  HMIN: 50, HMAX: 180, DGMIN: 90, DGMAX: 180, DERINMIN: 30, DERINMAX: 120,
  SEG: 160,
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sayi = (v, y) => (Number.isFinite(+v) ? +v : y);

/** Kap sayısına ve kap derinliğine göre izin verilen aralıklar */
export function sinirlar(kapSayisi, derinlik = 55) {
  const n = +kapSayisi === 2 ? 2 : 1;
  const ddMax = n === 2
    ? Math.floor((S.TABLA - 2 * S.KENAR - S.ARA) / 2)
    : Math.min(S.DGMAX + 40, S.TABLA - 2 * S.KENAR - 2 * S.RAY.derin); // ön raylar da tablaya sığsın
  const dgMax = Math.min(S.DGMAX, ddMax - S.DUDAK_FARK);
  const d = clamp(sayi(derinlik, 55), S.DERINMIN, S.DERINMAX);
  return {
    n, ddMax, dgMax, dgMin: S.DGMIN,
    hMin: Math.max(S.HMIN, Math.ceil(d + 10)), hMax: S.HMAX,
    derinMin: S.DERINMIN, derinMax: S.DERINMAX,
  };
}

/** Ayarları sınırlar içine alır */
export function duzenle(g) {
  const sn = sinirlar(g.kapSayisi, g.kapDerinlik);
  const Dg = clamp(Math.round(sayi(g.govdeCap, 145)), sn.dgMin, sn.dgMax);
  const Dd = clamp(Math.round(sayi(g.dudakCap, 165)), Dg + S.DUDAK_FARK, sn.ddMax);
  const derinlik = clamp(sayi(g.kapDerinlik, 55), S.DERINMIN, S.DERINMAX);
  const H = clamp(Math.round(sayi(g.yukseklik, 120)), sn.hMin, sn.hMax);
  return {
    n: sn.n, Dg, Dd, derinlik, H,
    yaziTuru: g.yaziTuru === "oyma" ? "oyma" : "kabartma",
    simge: ["pati", "kemik", "balik"].includes(g.simge) ? g.simge : "yok",
    isimVar: !!g.isimVar,
  };
}

const etek = (w) => {
  const f = Math.min(S.ETEK, (S.TABLA - w) / 2);
  return f < 0.6 ? 0 : f;
};

/** Ölçüler ve yerleşim (yazı kutusu dahil) — main.js yazıyı buna göre çizer */
export function olculer(ham) {
  const a = ham.n ? ham : duzenle(ham);
  const { n, Dd, H } = a;
  const Wt = n * Dd + (n - 1) * S.ARA + 2 * S.KENAR;
  const Dt = Math.min(S.TABLA - 2 * S.RAY.derin, Math.max(Dd + 2 * S.KENAR, Math.round(0.75 * H + 25)));
  const fx = etek(Wt), fy = etek(Dt);
  const Hk = H - S.TP; // gövde yüksekliği (dil hariç)
  const zf = S.ETEK_DIK + Math.max(fx, fy); // eteğin bittiği yükseklik
  const kaplar = n === 1 ? [0] : [-(Dd + S.ARA) / 2, (Dd + S.ARA) / 2];

  // İsim levhası
  const levhaVar = a.isimVar || a.simge !== "yok";
  const wp = Math.min(200, Wt - 28);
  const bandAlt = zf + 3, bandUst = Hk - 4;
  const hp = Math.min(bandUst - bandAlt, clamp(0.42 * Hk + 10, 28, 60));
  const zc = clamp(bandAlt + 0.55 * (bandUst - bandAlt), bandAlt + hp / 2, bandUst - hp / 2);
  const pad = Math.max(3.5, 0.12 * hp);
  const s = a.simge !== "yok" ? Math.min(hp - 2 * pad, Math.max(18, Math.min(0.16 * wp, 32))) : 0;
  const simgeX = wp / 2 - pad - s / 2;
  const yaziW = wp - 2 * pad - (s ? 2 * (s + 3) : 0);
  const yaziH = hp - 2 * pad;
  const rayX = Math.min(0.28 * wp, wp / 2 - 14);

  return {
    a, Wt, Dt, fx, fy, Hk, zf, kaplar,
    taban: { W: Wt + 2 * fx, D: Dt + 2 * fy },
    levha: levhaVar ? {
      wp, hp, zc, pad, s, simgeX, rayX, r: Math.min(6, hp / 4),
      yaziKutu: [0, 0, Math.max(0, yaziW), yaziH],
    } : null,
  };
}

// ---------------------------------------------------------------- YARDIMCILAR
function izci() {
  const liste = [];
  const iz = (x) => { liste.push(x); return x; };
  iz.temizle = (kalan) => {
    for (const x of liste) if (!kalan.includes(x)) { try { x.delete(); } catch (e) { /* zaten silinmiş */ } }
  };
  return iz;
}

function rr(iz, w, h, r, seg = 64) {
  r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01);
  if (r <= 0.05) return iz(G.CS.square([w, h], true));
  return iz(iz(G.CS.square([w - 2 * r, h - 2 * r], true)).offset(r, "Round", 2, seg));
}

/** Dışbükey kesitten üst kenarı yuvarlatılmış prizma (z 0 … t) */
function yuvarlakUstlu(iz, cs, t, r, adim = 5, seg = 64) {
  const katlar = [iz(cs.extrude(t - r))];
  for (let i = 1; i <= adim; i++) {
    const a = (i / adim) * Math.PI / 2;
    const ic = r * (1 - Math.cos(a));
    const z = t - r + r * Math.sin(a);
    const k = ic > 0.001 ? iz(cs.offset(-ic, "Round", 2, seg)) : cs;
    katlar.push(iz(iz(k.extrude(0.01)).translate([0, 0, z - 0.01])));
  }
  return iz(G.M.hull(katlar));
}

// ---------------------------------------------------------------- SİMGELER
const elips = (iz, rx, ry, x, y, aci = 0) =>
  iz(iz(iz(iz(G.CS.circle(1, 48)).scale([rx, ry])).rotate(aci)).translate([x, y]));
const daire = (iz, r, x, y) => iz(iz(G.CS.circle(r, 48)).translate([x, y]));

/** s boyunda simge, ortada; sağdaki konum için (soldaki aynalanır) */
export function simgeKesit(iz, tur, s) {
  if (tur === "pati") {
    const pad = iz(G.CS.hull([daire(iz, 0.15 * s, 0, -0.08 * s), daire(iz, 0.12 * s, -0.13 * s, -0.24 * s), daire(iz, 0.12 * s, 0.13 * s, -0.24 * s)]));
    const parmak = [
      elips(iz, 0.085 * s, 0.11 * s, -0.315 * s, 0.03 * s, 25),
      elips(iz, 0.085 * s, 0.11 * s, 0.315 * s, 0.03 * s, -25),
      elips(iz, 0.088 * s, 0.112 * s, -0.115 * s, 0.26 * s, 8),
      elips(iz, 0.088 * s, 0.112 * s, 0.115 * s, 0.26 * s, -8),
    ];
    return iz(G.CS.union([pad, ...parmak]));
  }
  if (tur === "kemik") {
    const bar = iz(G.CS.square([0.56 * s, 0.16 * s], true));
    const uc = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, j]) => daire(iz, 0.13 * s, i * 0.28 * s, j * 0.1 * s));
    return iz(iz(G.CS.union([bar, ...uc])).rotate(-30));
  }
  if (tur === "balik") {
    const govde = elips(iz, 0.3 * s, 0.2 * s, 0.06 * s, 0);
    const kuyruk = iz(new G.CS([[[-0.14 * s, 0], [-0.42 * s, 0.2 * s], [-0.36 * s, 0], [-0.42 * s, -0.2 * s]]], "Positive"));
    const goz = daire(iz, 0.045 * s, 0.22 * s, 0.05 * s);
    // Sağdaki balık sola (isme) bakar: baş solda
    return iz(iz(iz(G.CS.union([govde, kuyruk])).subtract(goz)).mirror([1, 0]));
  }
  return null;
}

// ---------------------------------------------------------------- PARÇALAR
function ustTabla(iz, L) {
  const { a, Wt, Dt, kaplar } = L;
  const dis = rr(iz, Wt, Dt, S.RC);
  let m = yuvarlakUstlu(iz, dis, S.TP, 2.5);
  const rh = (a.Dg + S.DELIK_PAY) / 2;
  const kes = [];
  for (const x of kaplar) {
    kes.push(iz(iz(G.M.cylinder(S.TP + 2, rh, rh, S.SEG)).translate([x, 0, -1])));
    // Deliğin üst kenarı 0,8 mm pah
    kes.push(iz(iz(G.M.cylinder(1.0, rh, rh + 1.0, S.SEG)).translate([x, 0, S.TP - 0.8])));
  }
  // Geçme oluğu: gövde dilini 0,3 mm boşlukla kavrar
  const olukDis = iz(dis.offset(-(S.DIL_IC - S.BOSLUK), "Round", 2, 64));
  const olukIc = iz(dis.offset(-(S.DIL_IC + S.DIL + S.BOSLUK), "Round", 2, 64));
  kes.push(iz(iz(iz(olukDis.subtract(olukIc)).extrude(S.DIL_H + 0.4 + 1)).translate([0, 0, -1])));
  return iz(m.subtract(iz(G.M.union(kes))));
}

/** Kırlangıç ray (gövdenin ön yüzünde, düşey). v: ön yüzden dışarı */
function ray(iz, x, yOn, zAlt, zUst) {
  const R = S.RAY;
  const yar = (v) => R.taban / 2 + ((R.uc - R.taban) / 2) * (v / R.derin);
  const noktalar = [];
  for (const v of [-0.6, R.derin]) {
    const zb = zAlt + R.k * (v + 0.6); // alt uç 54° eğimli: sarkma yok
    for (const sx of [-1, 1]) {
      noktalar.push([x + sx * yar(v), yOn - v, zb], [x + sx * yar(v), yOn - v, zUst]);
    }
  }
  return iz(G.M.hull(noktalar));
}

function govde(iz, L) {
  const { Wt, Dt, fx, fy, Hk, zf } = L;
  const dis = rr(iz, Wt, Dt, S.RC);
  const taban = rr(iz, Wt + 2 * fx, Dt + 2 * fy, S.RC + Math.min(fx, fy));
  // Etek: tabandan duvara 45° (ya da daha dik) pah; üstü düz duvar
  const altKat = iz(taban.extrude(S.ETEK_DIK));
  const pahUst = iz(iz(dis.extrude(0.01)).translate([0, 0, zf]));
  const ustKat = iz(iz(dis.extrude(Hk - zf + 0.01)).translate([0, 0, zf - 0.01]));
  let m = iz(iz(G.M.hull([altKat, pahUst])).add(ustKat));

  // İç boşluk: altı açık; üstte 45° kuşakla daralır
  const ic = rr(iz, Wt - 2 * S.DUVAR, Dt - 2 * S.DUVAR, S.RC - S.DUVAR);
  const icUst = rr(iz, Wt - 2 * (S.DUVAR + S.KUSAK), Dt - 2 * (S.DUVAR + S.KUSAK), S.RC - S.DUVAR - S.KUSAK);
  const zk = Hk - 2 - S.KUSAK;
  const bosluk = iz(G.M.hull([
    iz(iz(ic.extrude(zk + 1)).translate([0, 0, -1])),
    iz(iz(icUst.extrude(Hk + 2 - (zk + S.KUSAK))).translate([0, 0, zk + S.KUSAK])),
  ]));
  m = iz(m.subtract(bosluk));

  // Köşe ped blokları ve yuvalar
  const bloklar = [];
  const yuvalar = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const kare = iz(iz(G.CS.square([S.BLOK, S.BLOK], true)).translate([sx * (Wt / 2 - S.BLOK / 2), sy * (Dt / 2 - S.BLOK / 2)]));
      bloklar.push(iz(iz(kare.intersect(dis)).extrude(S.BLOK_H)));
      yuvalar.push(iz(iz(G.M.cylinder(S.PED_D + 1, S.PED_R, S.PED_R, 64)).translate([sx * (Wt / 2 - S.PED_ICERI), sy * (Dt / 2 - S.PED_ICERI), -1])));
    }
  }
  m = iz(iz(m.add(iz(G.M.union(bloklar)))).subtract(iz(G.M.union(yuvalar))));

  // Geçme dili (üstte)
  const dilDis = iz(dis.offset(-S.DIL_IC, "Round", 2, 64));
  const dilIc = iz(dis.offset(-(S.DIL_IC + S.DIL), "Round", 2, 64));
  const dil = iz(iz(iz(dilDis.subtract(dilIc)).extrude(S.DIL_H + 0.01)).translate([0, 0, Hk - 0.01]));
  m = iz(m.add(dil));

  // İsim levhası rayları
  const lv = L.levha;
  if (lv) {
    const zUst = lv.zc + lv.hp / 2 - 4;
    const zAlt = lv.zc - lv.hp / 2 + 2;
    const raylar = [-1, 1].map((sx) => ray(iz, sx * lv.rayX, -Dt / 2, zAlt, zUst));
    m = iz(m.add(iz(G.M.union(raylar))));
  }
  return m;
}

/**
 * İsim levhası, düz (baskı) duruşunda: arka yüz z=0, ön yüz z=LEVHA_T,
 * +Y levhanın üstü. yaziKesit: CrossSection ya da null.
 * Döner: { levha, yazi } (renk gövdeleri)
 */
function isimLevhasi(iz, L, yaziKesit) {
  const { a } = L;
  const lv = L.levha;
  const dis = rr(iz, lv.wp, lv.hp, lv.r, 48);
  let m = yuvarlakUstlu(iz, dis, S.LEVHA_T, 1.2, 4, 48);

  // Kırlangıç oluklar: alttan açık, üstte 4 mm kapalı (levha raya oturur)
  const R = S.RAY;
  const yatay = (S.BOSLUK * Math.hypot(R.derin, (R.uc - R.taban) / 2)) / R.derin;
  const yar = (w) => R.taban / 2 + yatay + ((R.uc - R.taban) / 2) * (w / R.derin);
  const D = R.derin + S.BOSLUK;
  for (const sx of [-1, 1]) {
    const x = sx * lv.rayX;
    const p = [];
    for (const w of [-0.5, D]) {
      for (const k of [-1, 1]) {
        p.push([x + k * yar(w), -lv.hp / 2 - 1, w], [x + k * yar(w), lv.hp / 2 - 4, w]);
      }
    }
    m = iz(m.subtract(iz(G.M.hull(p))));
  }

  // Yazı + simgeler
  let kesit = yaziKesit;
  if (lv.s > 0) {
    const sag = simgeKesit(iz, a.simge, lv.s);
    const sol = iz(sag.mirror([1, 0]));
    const ikisi = iz(G.CS.union([iz(sag.translate([lv.simgeX, 0])), iz(sol.translate([-lv.simgeX, 0]))]));
    kesit = kesit ? iz(kesit.add(ikisi)) : ikisi;
  }
  if (kesit) {
    const icAlan = rr(iz, lv.wp - 3, lv.hp - 3, Math.max(0.5, lv.r - 1.5), 48);
    kesit = iz(kesit.intersect(icAlan));
    if (kesit.isEmpty()) kesit = null;
  }

  if (a.yaziTuru === "oyma") {
    const zb = S.LEVHA_T - S.OYMA;
    const [ust, alt] = m.splitByPlane([0, 0, 1], zb);
    iz(ust); iz(alt);
    let kapak = ust;
    if (kesit) kapak = iz(kapak.subtract(iz(iz(kesit.extrude(S.OYMA + 2)).translate([0, 0, zb - 1]))));
    // Oymada: levhanın gövdesi yazı renginde, üstteki oymalı kat gövde renginde
    return { levha: alt, yazi: kapak };
  }
  const yazi = kesit ? iz(iz(kesit.extrude(S.KABARTMA)).translate([0, 0, S.LEVHA_T])) : null;
  return { levha: m, yazi };
}

/**
 * Modeli kurar.
 * @param ham     ayarlar { kapSayisi, govdeCap, dudakCap, kapDerinlik, yukseklik, yaziTuru, simge, isimVar }
 * @param yaziPoligon  levha düz duruşunda (levha ortası orijin, +Y yukarı) yazı
 *                     konturları [[x, y], …] listesi (çift-tek dolgu); yoksa null
 * @returns { parcalar: [{ ad, kod, renk, man, baski, baskiYonu }], L, olcu, kutle... }
 */
export function modelKur(ham, yaziPoligon = null) {
  const a = duzenle(ham);
  const L = olculer(a);
  const iz = izci();

  const tablaBaski = ustTabla(iz, L);
  const tabla = iz(tablaBaski.translate([0, 0, L.Hk]));
  const gov = govde(iz, L);
  const parcalar = [
    { ad: "Üst tabla", kod: "tabla", renk: "govde", man: tabla, baski: tablaBaski, baskiYonu: "Üst yüzü yukarıda, tabla düz" },
    { ad: "Gövde", kod: "govde", renk: "govde", man: gov, baski: gov, baskiYonu: "Dik, taban tablada" },
  ];

  if (L.levha) {
    const lv = L.levha;
    let yaziKesit = null;
    if (yaziPoligon && yaziPoligon.length) {
      yaziKesit = iz(new G.CS(yaziPoligon.map((pl) => pl.map((p) => (Array.isArray(p) ? p : [p.x, p.y]))), "EvenOdd"));
    }
    const { levha, yazi } = isimLevhasi(iz, L, yaziKesit);
    const yerine = (m) => iz(iz(m.rotate([90, 0, 0])).translate([0, -L.Dt / 2, lv.zc]));
    const oyma = a.yaziTuru === "oyma";
    parcalar.push({
      ad: oyma ? "İsim levhası (yazı renginde)" : "İsim levhası", kod: "levha", renk: oyma ? "yazi" : "govde",
      man: yerine(levha), baski: levha, baskiYonu: "Ön yüzü yukarıda, düz", nesne: "isim-levhasi",
    });
    if (yazi) {
      parcalar.push({
        ad: oyma ? "Oymalı ön kat" : "Yazı ve simge", kod: "yazi", renk: oyma ? "govde" : "yazi",
        man: yerine(yazi), baski: yazi, baskiYonu: "Levhayla aynı yerde, üstünde", nesne: "isim-levhasi",
      });
    }
  }

  const kalan = parcalar.flatMap((p) => [p.man, p.baski]);
  iz.temizle(kalan);

  // Filament ve süre: parça başına, dilimleyiciyle ayarlı (bkz. kutleTahmini)
  let kutleG = 0, sureSaat = 0.2; // tabla hazırlığı
  for (const p of parcalar) {
    p.kutleG = kutleTahmini(p.baski, p.kod === "govde" ? 1.1 : 0.75);
    kutleG += p.kutleG;
  }
  for (const k of ["govde", "tabla", "levha"]) {
    const g = parcalar.filter((p) => p.kod === k || (k === "levha" && p.kod === "yazi")).reduce((t, p) => t + p.kutleG, 0);
    if (g > 0) sureSaat += sureTahmini(k, g);
  }
  if (parcalar.some((p) => p.kod === "yazi")) sureSaat += 0.08; // tek renk değişimi
  const on = L.levha ? Math.max(L.fy, S.LEVHA_T + (a.yaziTuru === "oyma" ? 0 : S.KABARTMA)) : L.fy;
  return {
    a, L, parcalar, kutleG, sureSaat,
    olcu: `${L.taban.W.toFixed(0)} × ${(L.Dt + L.fy + on).toFixed(0)} × ${a.H.toFixed(0)} mm`,
  };
}

/**
 * Filament tahmini (PLA, 0,2 mm, 3 çevre, %20 dolgu): yüzeyin k mm ardı
 * dolu, içi %20. Anycubic Slicer Next (Kobra S1) sonuçlarına oturtuldu:
 * gövdenin 2,4 mm duvarı bütünüyle dolu çıkar (k 1,1), düz parçalarda
 * üst/alt kabuk daha ince (k 0,75). Sapma ±%5.
 */
export function kutleTahmini(man, k = 0.75) {
  const V = man.volume();
  const A = man.surfaceArea();
  const kabuk = Math.min(V, A * k);
  return ((kabuk + 0.2 * (V - kabuk)) / 1000) * 1.24;
}
/** Baskı süresi (saat), parça türüne göre dilimleyici ölçümlerinden: dk = a·g + b */
export function sureTahmini(kod, g) {
  const [a, b] = kod === "govde" ? [0.98, 20] : kod === "tabla" ? [1.24, 6] : [1.4, 5];
  return (a * g + b) / 60;
}

/** Parçaları bırakır (yeniden kurulurken WASM belleği dolmasın) */
export function birak(model) {
  if (!model) return;
  const set = new Set();
  for (const p of model.parcalar) { set.add(p.man); set.add(p.baski); }
  for (const m of set) { try { m.delete(); } catch (e) { /* */ } }
}
