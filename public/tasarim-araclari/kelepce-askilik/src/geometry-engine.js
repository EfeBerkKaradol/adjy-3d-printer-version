import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { toCreasedNormals } from '../../_adjy/kirisik.js';

/**
 * Material library (density in g/cm³, XY tensile yield strength in MPa, Z-layer ratio, default cost TL/kg)
 */
export const MATERIALS = {
  petg: {
    id: 'petg',
    name: 'PETG (Önerilen Ağır Hizmet)',
    shortName: 'PETG',
    density: 1.27,
    yieldMPa: 50.0,
    zLayerFactor: 0.46,
    modulusGPa: 2.1,
    defaultPriceTL: 680,
    colorHex: 0x242629
  },
  pla_plus: {
    id: 'pla_plus',
    name: 'PLA+ (Yüksek Rijitlik)',
    shortName: 'PLA+',
    density: 1.24,
    yieldMPa: 58.0,
    zLayerFactor: 0.40,
    modulusGPa: 3.1,
    defaultPriceTL: 620,
    colorHex: 0xc8371f
  },
  asa: {
    id: 'asa',
    name: 'ASA / ABS (Isı & UV Dayanımlı)',
    shortName: 'ASA/ABS',
    density: 1.06,
    yieldMPa: 45.0,
    zLayerFactor: 0.44,
    modulusGPa: 2.0,
    defaultPriceTL: 790,
    colorHex: 0x353b41
  },
  pacf: {
    id: 'pacf',
    name: 'PA-CF (Karbon Fiber Naylon)',
    shortName: 'PA12-CF',
    density: 1.18,
    yieldMPa: 86.0,
    zLayerFactor: 0.50,
    modulusGPa: 5.8,
    defaultPriceTL: 1950,
    colorHex: 0x17181a
  },
  alu6061: {
    id: 'alu6061',
    name: 'Alüminyum 6061-T6 (CNC Referans)',
    shortName: 'Al 6061',
    density: 2.70,
    yieldMPa: 240.0,
    zLayerFactor: 1.0,
    modulusGPa: 68.9,
    defaultPriceTL: 450,
    colorHex: 0xa2a8b0
  },
  ss304: {
    id: 'ss304',
    name: 'Paslanmaz Çelik 304 (Referans)',
    shortName: 'AISI 304',
    density: 8.00,
    yieldMPa: 215.0,
    zLayerFactor: 1.0,
    modulusGPa: 193.0,
    defaultPriceTL: 380,
    colorHex: 0xb6bcc2
  }
};

export const DESIGN_STYLES = {
  cift_katli_j_kanca: {
    id: 'cift_katli_j_kanca',
    name: 'Çift Katlı: Üst Kulaklık + Alt J-Kanca (Çanta & Kablo)',
    shortTag: 'ÜST BEŞİK + ALT J-KANCA',
    hasLowerJ: true
  },
  derin_j_kanca: {
    id: 'derin_j_kanca',
    name: 'Masa Altı Derin J-Kanca (Sırt Çantası & Ağır Ekipman)',
    shortTag: 'DERİN ALT J-KANCA',
    hasLowerJ: true
  },
  kafes_truss_cift: {
    id: 'kafes_truss_cift',
    name: 'Endüstriyel Aero-Truss (Kafes Gövdeli Çift İstasyon)',
    shortTag: 'AERO-TRUSS KAFES',
    hasLowerJ: true
  },
  studyo_klasik_pro: {
    id: 'studyo_klasik_pro',
    name: 'Stüdyo Pro: Tekli Üst Kulaklık & Çift Kablo Beşiği',
    shortTag: 'STÜDYO PRO TEKLİ',
    hasLowerJ: false
  },
  moduler_ray: {
    id: 'moduler_ray',
    name: 'Modüler Ray: Takılıp Çıkarılan Kulaklık, Telefon, Cep ve Kablo Modülleri',
    shortTag: 'MODÜLER RAY',
    hasLowerJ: false
  }
};

export const PRESETS = {
  moduler_istasyon: {
    label: '00 / Modüler Ray: Kulaklık + Cep + Kablo, Masa Üstü Telefon Standı (42mm, Tr16)',
    Tasarim_Stili: 'moduler_ray',
    Maks_Masa_Kalinligi_mm: 42,
    Kelepce_Et_Kalinligi_mm: 10,
    Aparat_Eni_mm: 30,
    Ic_Kose_Radyus_mm: 6,
    Basilir_Vida_Capi_mm: 16,
    Dis_Bosluk_Toleransi_mm: 0.25,
    Aski_Kolu_Uzunlugu_mm: 65,
    Alt_J_Derinlik_mm: 58
  },
  cift_j_istasyon: {
    label: '01 / Çift Katlı: Üst Kulaklık + Alt J-Kanca (42mm, Tr16)',
    Tasarim_Stili: 'cift_katli_j_kanca',
    Maks_Masa_Kalinligi_mm: 42,
    Kelepce_Et_Kalinligi_mm: 10,
    Aparat_Eni_mm: 30,
    Ic_Kose_Radyus_mm: 6,
    Basilir_Vida_Capi_mm: 16,
    Dis_Bosluk_Toleransi_mm: 0.25,
    Aski_Kolu_Uzunlugu_mm: 65,
    Alt_J_Derinlik_mm: 58
  },
  derin_canta_j: {
    label: '02 / Masa Altı Derin Çanta & Kablo J-Kancası (45mm, Tr18)',
    Tasarim_Stili: 'derin_j_kanca',
    Maks_Masa_Kalinligi_mm: 45,
    Kelepce_Et_Kalinligi_mm: 11.5,
    Aparat_Eni_mm: 34,
    Ic_Kose_Radyus_mm: 7,
    Basilir_Vida_Capi_mm: 18,
    Dis_Bosluk_Toleransi_mm: 0.25,
    Aski_Kolu_Uzunlugu_mm: 62,
    Alt_J_Derinlik_mm: 72
  },
  aero_truss_agir: {
    label: '03 / Aero-Truss Kafes Çift Ekipman Mengenesi (55mm, Tr20)',
    Tasarim_Stili: 'kafes_truss_cift',
    Maks_Masa_Kalinligi_mm: 55,
    Kelepce_Et_Kalinligi_mm: 12.5,
    Aparat_Eni_mm: 36,
    Ic_Kose_Radyus_mm: 8,
    Basilir_Vida_Capi_mm: 20,
    Dis_Bosluk_Toleransi_mm: 0.25,
    Aski_Kolu_Uzunlugu_mm: 78,
    Alt_J_Derinlik_mm: 66
  },
  standart_studyo: {
    label: '04 / Stüdyo Pro Üst Kulaklık & Kablo Beşiği (42mm, Tr16)',
    Tasarim_Stili: 'studyo_klasik_pro',
    Maks_Masa_Kalinligi_mm: 42,
    Kelepce_Et_Kalinligi_mm: 10,
    Aparat_Eni_mm: 30,
    Ic_Kose_Radyus_mm: 6,
    Basilir_Vida_Capi_mm: 16,
    Dis_Bosluk_Toleransi_mm: 0.25,
    Aski_Kolu_Uzunlugu_mm: 65,
    Alt_J_Derinlik_mm: 55
  },
  ince_masa_kompakt: {
    label: '05 / İnce Masa Kompakt Çift Kanca (22mm Masa, Tr14)',
    Tasarim_Stili: 'cift_katli_j_kanca',
    Maks_Masa_Kalinligi_mm: 22,
    Kelepce_Et_Kalinligi_mm: 8.5,
    Aparat_Eni_mm: 26,
    Ic_Kose_Radyus_mm: 5,
    Basilir_Vida_Capi_mm: 14,
    Dis_Bosluk_Toleransi_mm: 0.20,
    Aski_Kolu_Uzunlugu_mm: 54,
    Alt_J_Derinlik_mm: 46
  }
};

/**
 * Compute derived mechanical, J-hook & 60° support-free trapezoidal thread dimensions.
 * All units strictly in millimeters (1 Three.js world unit = 1 mm).
 */
export function deriveClampDimensions(rawParams) {
  const styleKey = rawParams.Tasarim_Stili && DESIGN_STYLES[rawParams.Tasarim_Stili]
    ? rawParams.Tasarim_Stili
    : 'cift_katli_j_kanca';

  const maxDesk = THREE.MathUtils.clamp(Number(rawParams.Maks_Masa_Kalinligi_mm) || 42, 18, 55);
  const wallT = THREE.MathUtils.clamp(Number(rawParams.Kelepce_Et_Kalinligi_mm) || 10, 6, 18);
  const width = THREE.MathUtils.clamp(Number(rawParams.Aparat_Eni_mm) || 30, 20, 50);
  const innerR = THREE.MathUtils.clamp(Number(rawParams.Ic_Kose_Radyus_mm) || 6, 2, 12);
  const reqScrewD = THREE.MathUtils.clamp(Number(rawParams.Basilir_Vida_Capi_mm) || 16, 12, 24);
  const clearance = THREE.MathUtils.clamp(Number(rawParams.Dis_Bosluk_Toleransi_mm) || 0.25, 0.10, 0.50);
  const armLen = THREE.MathUtils.clamp(Number(rawParams.Aski_Kolu_Uzunlugu_mm) || 65, 35, 110);
  const lowerJDepth = THREE.MathUtils.clamp(Number(rawParams.Alt_J_Derinlik_mm) || 58, 35, 95);

  // Side 45° CNC bevel size (support-free at Z=0!)
  const sideChamfer = Math.min(1.35, width * 0.06);

  // Guard bore vs width so side walls + 45° chamfer leave >= 2.2mm flat land around the bore mouth
  const maxSafeScrewD = Math.max(12, width - 6.8 - clearance * 2);
  const widthWarning = reqScrewD > maxSafeScrewD;
  const screwD = Math.min(reqScrewD, maxSafeScrewD);

  // Pitch selection for 60° Support-Free Printed Trapezoidal Thread
  let pitch = 4.0;
  if (screwD < 14.5) pitch = 3.0;
  else if (screwD < 15.5) pitch = 3.5;
  else if (screwD >= 20.0) pitch = 4.5;

  const crestFrac = 0.26;
  const rootFrac = 0.26;
  const flankFrac = (1.0 - crestFrac - rootFrac) * 0.5;
  const tan30 = Math.tan(Math.PI / 6);
  const radialDepth = (flankFrac * pitch) / tan30;

  const maleMajorR = screwD * 0.5;
  const maleMinorR = maleMajorR - radialDepth;
  const pitchDiameter = screwD - radialDepth;

  const femaleMajorR = maleMajorR + clearance;
  const femaleMinorR = maleMinorR + clearance;
  const flankAxialExtraFrac = (clearance * (1 - Math.sin(Math.PI / 6))) / (pitch * Math.cos(Math.PI / 6));

  // Vida ucu + kayar pabuç (T-yuva). Eski bilyeli geçme esneyerek
  // takılıyordu ve tutmadı. Şimdi uçta ince bir boyun ve somundan geçen
  // bir başlık var (başlık çapı diş dibi çapını aşamaz); geniş pabuç
  // yandan sürülerek başlığa geçer: başlık pabucun odasında, boyun dar
  // yarıkta. Sıkarken başlık odanın tavanına, gevşetirken alt dudağa
  // dayanır; hiçbir yer esnemez. Yarığın ağzındaki küçük tırnak, masa
  // yokken pabucun kayıp düşmesini engeller.
  const headR = maleMinorR;
  const neckR = Math.max(2.5, maleMinorR * 0.55);
  const tipConeLen = maleMinorR - neckR;    // dişten boyuna 45° daralma
  const headConeLen = headR - neckR;        // boyundan başlığa 45° (desteksiz)
  const headH = headConeLen + 1.5;          // + 1.0 düz + 0.5 pah
  const padAxialPlay = 0.6;
  const padRadius = Math.max(13.0, Math.min(width * 0.48, screwD * 0.88));
  const padPlateH = 4.0;                    // masaya basan plaka
  const padChamberH = headH + padAxialPlay; // başlık odası
  const padLipH = 3.0;                      // boyunu tutan alt dudak
  const padTotalH = padPlateH + padChamberH + padLipH;
  const neckLen = padLipH + padAxialPlay;
  const padSlotWide = headR + 0.4;          // oda yarı genişliği
  const padSlotNarrow = neckR + 0.35;       // dudak yarığı yarı genişliği
  const padDetent = 0.5;                    // ağızdaki tırnak (yarıktan içeri)
  // Diş sonundan başlık üstüne
  const tipLen = tipConeLen + neckLen + headH;
  const tipStackClearance = padTotalH + 2.6;

  const throatHeight = maxDesk + tipStackClearance;
  const nutHeight = Math.max(Math.round(wallT * 1.45 * 2) / 2, pitch * 3.5);

  const yJawTop = -throatHeight;
  const yJawBot = yJawTop - nutHeight;

  const mouthR = femaleMajorR + 0.85;
  const nutMarginX = Math.max(6.2, wallT * 0.56);
  const xRightClear = -Math.max(innerR + 2.6, 8.8);
  const xScrew = xRightClear - (mouthR + nutMarginX - 1.5);
  const xJawTip = xScrew - (mouthR + nutMarginX + 1.5);
  const jawReach = Math.abs(xJawTip);

  // Exact top/bottom bore patch window along X inside the flat part of the lower jaw
  const xBoreRight = xScrew + mouthR + 1.35;
  const xBoreLeft = xScrew - mouthR - 1.35;

  const knobRadius = Math.max(15.0, screwD * 0.96);
  const knobHeight = 14.5;
  const shoulderH = Math.max(3.8, knobRadius - maleMinorR);
  // Yaka ile gövde arasındaki iç köşe yarıçapı. Eski çentik (diş dibinden
  // 0,25 mm içeri) dik basılan vidada katman çizgisiyle aynı yere düşüp
  // vidayı tam buradan kırıyordu.
  const collarFilletR = 3.0;
  const minClampedDesk = Math.max(8, maxDesk - 38);
  // En ince masada pabuç masaya değerken diş hâlâ somunun altına kadar inmeli
  const threadLength = throatHeight - minClampedDesk - padPlateH - tipLen + nutHeight + 2.0;

  const moduler = styleKey === 'moduler_ray'
    ? modulYerlesimi(rawParams, { t: wallT, yJawBot, xJawTip, genislik: width })
    : null;

  return {
    moduler,
    styleKey,
    hasLowerJ: DESIGN_STYLES[styleKey].hasLowerJ,
    maxDesk,
    wallT,
    width,
    sideChamfer,
    innerR,
    reqScrewD,
    screwD,
    widthWarning,
    clearance,
    armLen,
    lowerJDepth,
    pitch,
    crestFrac,
    rootFrac,
    flankFrac,
    flankAxialExtraFrac,
    radialDepth,
    maleMajorR,
    maleMinorR,
    pitchDiameter,
    femaleMajorR,
    femaleMinorR,
    mouthR,
    headR,
    neckR,
    tipConeLen,
    headConeLen,
    headH,
    neckLen,
    tipLen,
    padRadius,
    padPlateH,
    padChamberH,
    padLipH,
    padTotalH,
    padSlotWide,
    padSlotNarrow,
    padDetent,
    tipStackClearance,
    throatHeight,
    nutHeight,
    yJawTop,
    yJawBot,
    xScrew,
    xJawTip,
    xBoreLeft,
    xBoreRight,
    jawReach,
    knobRadius,
    knobHeight,
    shoulderH,
    collarFilletR,
    threadLength,
    minClampedDesk,
    threadDesignation: `Tr${Math.round(screwD)}×${pitch.toFixed(1)} (60° FDM)`
  };
}

/**
 * Evaluates 1D periodic 60° trapezoidal tooth profile for phase u in [0, 1).
 */
function sampleTrapezoidProfile(uNorm, rMin, rMaj, crestF, rootF) {
  let u = uNorm - Math.floor(uNorm);
  if (u < 0) u += 1.0;
  const d = Math.abs(u - 0.5);
  const halfCrest = crestF * 0.5;
  const halfRootStart = 0.5 - rootF * 0.5;

  if (d <= halfCrest) return rMaj;
  if (d >= halfRootStart) return rMin;
  const t = (d - halfCrest) / Math.max(1e-6, halfRootStart - halfCrest);
  return rMaj + (rMin - rMaj) * t;
}

/**
 * Welds vertices for watertight STL topology, then computes sharp-creased CAD normals
 * (`32°` crease threshold) so flat faces remain 100% streak-free while fillets stay silky smooth!
 */
/**
 * ADJY: Küçük açık delikleri kapatır. Yan kapak üçgenlemesi (earcut) bazı
 * askı biçimlerinde dar köşelerde üçgen atlıyor; STL su geçirmez çıkmıyor
 * ve dilimleyici yüzeyi onarmak zorunda kalıyordu. Komşusu olmayan her
 * kenar (a→b) için ters yönde (b→a) bir sınır zinciri kurulur; kapanan
 * küçük döngüler yelpaze üçgenlerle doldurulur.
 */
function acikKenarlariKapat(arr) {
  const anahtar = (i) => Math.round(arr[i] * 1e4) + ',' + Math.round(arr[i + 1] * 1e4) + ',' + Math.round(arr[i + 2] * 1e4);
  const yarim = new Set();
  const nokta = new Map();
  for (let t = 0; t + 8 < arr.length; t += 9) {
    const k = [anahtar(t), anahtar(t + 3), anahtar(t + 6)];
    for (let j = 0; j < 3; j++) nokta.set(k[j], [arr[t + j * 3], arr[t + j * 3 + 1], arr[t + j * 3 + 2]]);
    for (let e = 0; e < 3; e++) {
      const a = k[e];
      const b = k[(e + 1) % 3];
      if (a !== b) yarim.add(a + '|' + b);
    }
  }
  const sonraki = new Map();
  for (const h of yarim) {
    const [a, b] = h.split('|');
    if (!yarim.has(b + '|' + a)) sonraki.set(b, a);
  }
  const gorulen = new Set();
  for (const bas of sonraki.keys()) {
    if (gorulen.has(bas)) continue;
    const dongu = [bas];
    gorulen.add(bas);
    let c = sonraki.get(bas);
    let kapandi = false;
    for (let s = 0; s < 64 && c !== undefined; s++) {
      if (c === bas) {
        kapandi = true;
        break;
      }
      if (gorulen.has(c)) break;
      dongu.push(c);
      gorulen.add(c);
      c = sonraki.get(c);
    }
    if (!kapandi || dongu.length < 3 || dongu.length > 48) continue;
    const P0 = nokta.get(dongu[0]);
    for (let i = 1; i < dongu.length - 1; i++) {
      arr.push(...P0, ...nokta.get(dongu[i]), ...nokta.get(dongu[i + 1]));
    }
  }
}

function finalizeCreasedCADGeometry(positionsArray, creaseDeg = 32) {
  acikKenarlariKapat(positionsArray);
  const raw = new THREE.BufferGeometry();
  raw.setAttribute('position', new THREE.Float32BufferAttribute(positionsArray, 3));
  const manifold = mergeVertices(raw, 1e-4);
  raw.dispose();
  manifold.computeVertexNormals();
  const creased = toCreasedNormals(manifold, THREE.MathUtils.degToRad(creaseDeg));
  manifold.dispose();
  creased.computeBoundingBox();
  return creased;
}

function pushTri(out, ax, ay, az, bx, by, bz, cx, cy, cz) {
  out.push(ax, ay, az, bx, by, bz, cx, cy, cz);
}

function pushQuad(out, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
  out.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  out.push(ax, ay, az, cx, cy, cz, dx, dy, dz);
}

/**
 * G1 Tangent Corner Fillet Kernel: converts a closed control polygon `[{x, y, r, tag?}]`
 * into a dense, self-intersection-free array of `{x, y, tag}` points.
 */
export function tessellateFilletedPolygon(ctrlPts) {
  const n = ctrlPts.length;
  const out = [];

  for (let i = 0; i < n; i++) {
    const prev = ctrlPts[(i - 1 + n) % n];
    const curr = ctrlPts[i];
    const next = ctrlPts[(i + 1) % n];
    const rReq = curr.r || 0;

    if (rReq <= 1e-3) {
      out.push({ x: curr.x, y: curr.y, tag: curr.tag || null });
      continue;
    }

    const v1x = prev.x - curr.x, v1y = prev.y - curr.y;
    const v2x = next.x - curr.x, v2y = next.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1e-3 || len2 < 1e-3) {
      out.push({ x: curr.x, y: curr.y, tag: curr.tag || null });
      continue;
    }

    const u1x = v1x / len1, u1y = v1y / len1;
    const u2x = v2x / len2, u2y = v2y / len2;
    const dot = THREE.MathUtils.clamp(u1x * u2x + u1y * u2y, -1, 1);
    const angle = Math.acos(dot);

    if (angle < 0.06 || angle > Math.PI - 0.03) {
      out.push({ x: curr.x, y: curr.y, tag: curr.tag || null });
      continue;
    }

    const halfTan = Math.tan(angle * 0.5);
    const idealDist = rReq / halfTan;
    // Clamp tangent distance to <= 45% of adjacent edge lengths so fillets NEVER overlap!
    const safeDist = Math.min(idealDist, len1 * 0.45, len2 * 0.45);
    const safeR = safeDist * halfTan;

    const t1x = curr.x + u1x * safeDist, t1y = curr.y + u1y * safeDist;
    const t2x = curr.x + u2x * safeDist, t2y = curr.y + u2y * safeDist;

    const bx = u1x + u2x, by = u1y + u2y;
    const bLen = Math.hypot(bx, by);
    if (bLen < 1e-5) {
      out.push({ x: curr.x, y: curr.y, tag: curr.tag || null });
      continue;
    }

    const centerDist = safeR / Math.sin(angle * 0.5);
    const cx = curr.x + (bx / bLen) * centerDist;
    const cy = curr.y + (by / bLen) * centerDist;

    const a1 = Math.atan2(t1y - cy, t1x - cx);
    const a2 = Math.atan2(t2y - cy, t2x - cx);
    let delta = a2 - a1;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;

    const steps = Math.max(6, Math.ceil(Math.abs(delta) * 14));
    for (let s = 0; s <= steps; s++) {
      const a = a1 + (s / steps) * delta;
      out.push({
        x: cx + safeR * Math.cos(a),
        y: cy + safeR * Math.sin(a),
        tag: null
      });
    }
  }

  // Deduplicate ultra-close points while preserving tagged bore-patch anchors
  const clean = [];
  for (let i = 0; i < out.length; i++) {
    const p = out[i];
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-3 || p.tag) {
      clean.push(p);
    }
  }
  if (clean.length > 2) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= 1e-3 && !last.tag) {
      clean.pop();
    }
  }
  return clean;
}

function signedArea2D(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

function ensureWinding(pts, wantCCW) {
  const isCCW = signedArea2D(pts) > 0;
  if (isCCW !== wantCCW) pts.reverse();
  return pts;
}

/**
 * Generates the exact 2D CCW outer contour + CW truss/cable holes for all 4 Industrial Mount Styles!
 * Also exported so the 2D `Imalat_Anteti.svg` and `.DXF` sheets render the exact active silhouette!
 */
export function build2DCBodyProfileData(dim) {
  const {
    styleKey,
    wallT: t,
    innerR: r,
    armLen: L,
    lowerJDepth: jDrop,
    yJawTop,
    yJawBot,
    xJawTip,
    xBoreLeft,
    xBoreRight
  } = dim;

  const armT = Math.max(9.2, t * 0.96);
  const lipT = Math.max(7.8, t * 0.80);
  const lipH = 16.0;
  const xArmEnd = t + L;

  // Common C-Clamp Jaws + Exact R6 Inner Throat Fillets + Bore-Window Anchors (left half of loop)
  // Ordered from Top-of-Spine -> Left along Upper Jaw -> Down Inner Throat -> Left along Lower Jaw -> Bottom of Lower Jaw!
  const jawLoopSegment = [
    { x: xJawTip, y: t, r: 3.6 },
    { x: xJawTip, y: 0, r: 2.2 },
    // Upper R6 Stress-Relief Inner Fillet!
    { x: 0, y: 0, r: r },
    // Lower R6 Stress-Relief Inner Fillet!
    { x: 0, y: yJawTop, r: r },
    // Exact straight window anchors on Y = yJawTop for Female Helical Bore stitch (r: 0!)
    { x: xBoreRight, y: yJawTop, r: 0, tag: 'bore_top_r' },
    { x: xBoreLeft,  y: yJawTop, r: 0, tag: 'bore_top_l' },
    { x: xJawTip,    y: yJawTop, r: 3.2 },
    { x: xJawTip,    y: yJawBot, r: 3.8 },
    // Exact straight window anchors on Y = yJawBot for Female Helical Bore stitch (r: 0!)
    { x: xBoreLeft,  y: yJawBot, r: 0, tag: 'bore_bot_l' },
    { x: xBoreRight, y: yJawBot, r: 0, tag: 'bore_bot_r' }
  ];

  let rightSideCtrl = [];
  const holeCtrlLoops = [];

  if (styleKey === 'cift_katli_j_kanca') {
    // =======================================================================
    // DESIGN 01: DUAL-TIER — UPPER HEADPHONE CRADLE + LOWER J-HOOK (USER SKETCH!)
    // Concentric wall thickness (R_outer = R_inner + jWall) around every bend!
    // =======================================================================
    const jWall = Math.max(8.2, t * 0.86);
    const xJBack = t + THREE.MathUtils.clamp((L - 36) * 0.28, 1.5, 13.5);
    const xJInner = xJBack + jWall;
    const xJEnd = t + Math.max(L * 0.94, (xJInner - t) + jWall + 18.0);

    // Lower J drops cleanly below upper arm (and below lower jaw when jDrop is deep)
    const yJBotOuter = -Math.max(jDrop + 18.0, Math.abs(yJawBot) + 6.0);
    const yJBotInner = yJBotOuter + jWall;
    const yJTipTop = yJBotInner + Math.max(26.0, jDrop * 0.50);
    const rJInner = Math.max(r, 6.5);
    const rJOuter = rJInner + jWall;

    const yGussetRoot = Math.max(yJawBot + 9.0, -44.0);
    const yBridgeUnder = yGussetRoot + (xJBack - t) * 0.95;

    rightSideCtrl = [
      { x: t, y: yJawBot, r: Math.min(r + t * 0.65, 12.0) },
      { x: t, y: yGussetRoot, r: 7.0 },
      { x: xJBack, y: yBridgeUnder, r: 7.0 },
      // Vertical drop of Lower J-Stem -> Concentric bottom J-channel -> Upward J-Hook Tower!
      { x: xJBack, y: yJBotOuter, r: rJOuter },
      { x: xJEnd, y: yJBotOuter, r: rJOuter },
      { x: xJEnd, y: yJTipTop, r: jWall * 0.48 },
      { x: xJEnd - jWall, y: yJTipTop, r: jWall * 0.48 },
      { x: xJEnd - jWall, y: yJBotInner, r: rJInner },
      { x: xJInner, y: yJBotInner, r: rJInner },
      // Up inner J-stem into underside of Upper Headphone Cradle!
      { x: xJInner, y: -armT * 0.94, r: Math.max(r, 7.5) },
      { x: xArmEnd, y: -armT * 0.78, r: 5.5 },
      // Upper Headphone Retention Stopper Tower
      { x: xArmEnd, y: t + lipH, r: lipT * 0.48 },
      { x: xArmEnd - lipT, y: t + lipH, r: lipT * 0.48 },
      // Contoured Concave Headphone Headband Saddle
      { x: xArmEnd - lipT, y: t * 0.40, r: 7.0 },
      { x: t + (L - lipT) * 0.54, y: t * 0.14, r: 22.0 },
      // Integrated Cable Organizer Catch Slot near Upper Spine Dock
      { x: t + 13.5, y: t, r: 2.0 },
      { x: t + 11.2, y: t, r: 0.6 },
      { x: t + 11.8, y: t - 5.2, r: 2.2 },
      { x: t + 6.2,  y: t - 5.2, r: 2.2 },
      { x: t + 6.8,  y: t, r: 0.6 }
    ];

    // Chamfered Velcro / Cable-Tie Eyelet inside the upper spine-to-J-stem gusset web
    if (xJBack - t >= 7.5 && Math.abs(yBridgeUnder) >= 24.0) {
      holeCtrlLoops.push([
        { x: t + 3.2, y: -9.5, r: 2.6 },
        { x: t + 3.2, y: yBridgeUnder + 6.5, r: 2.6 },
        { x: xJBack + 2.2, y: -11.0, r: 2.6 }
      ]);
    }
  } else if (styleKey === 'derin_j_kanca') {
    // =======================================================================
    // DESIGN 02: DEEP UNDER-DESK J-HOOK (BACKPACK, COILED CABLES & HEAVY GEAR)
    // =======================================================================
    const jWall = Math.max(9.5, t * 0.96);
    const xJBack = Math.max(1.5, t * 0.35);
    const xJInner = xJBack + jWall;
    const xJEnd = t + L;
    const yJBotOuter = yJawBot - Math.max(16.0, jDrop * 0.48);
    const yJBotInner = yJBotOuter + jWall;
    const yJTipTop = yJBotInner + Math.max(34.0, jDrop * 0.62);
    const rJInner = Math.max(r + 1.5, 8.0);
    const rJOuter = rJInner + jWall;

    rightSideCtrl = [
      { x: xJBack, y: yJawBot, r: 5.5 },
      { x: xJBack, y: yJBotOuter, r: rJOuter },
      { x: xJEnd, y: yJBotOuter, r: rJOuter },
      { x: xJEnd, y: yJTipTop, r: jWall * 0.48 },
      { x: xJEnd - jWall - 1.2, y: yJTipTop, r: jWall * 0.48 },
      { x: xJEnd - jWall, y: yJBotInner, r: rJInner },
      { x: xJInner, y: yJBotInner, r: rJInner },
      // Auxiliary Front Cable Catch Hook + Flush Low-Profile Desk Top
      { x: xJInner, y: -23.0, r: 4.5 },
      { x: xJInner + 12.0, y: -16.0, r: 3.2 },
      { x: xJInner + 12.0, y: -5.0, r: 2.8 },
      { x: xJInner + 6.4, y: -5.0, r: 2.2 },
      { x: xJInner + 6.4, y: -11.5, r: 2.0 },
      { x: xJInner, y: -11.5, r: 2.4 },
      { x: xJInner, y: t, r: 5.0 }
    ];
  } else if (styleKey === 'kafes_truss_cift') {
    // =======================================================================
    // DESIGN 03: INDUSTRIAL AERO-TRUSS DUAL STATION (MULTI-POCKET CNC TRUSS)
    // =======================================================================
    const jWall = Math.max(8.2, t * 0.85);
    const xTrussNode = t + Math.max(21.0, L * 0.38);
    const xLowerHookEnd = t + Math.max(44.0, L * 0.82);
    const yLowerBot = -Math.max(jDrop + 12.0, Math.abs(yJawBot) + 2.0);
    const yLowerTip = yLowerBot + jWall + 25.0;
    const rJInner = Math.max(r, 6.0);
    const rJOuter = rJInner + jWall;

    rightSideCtrl = [
      { x: t, y: yJawBot, r: 10.0 },
      { x: t, y: Math.max(yJawBot + 7.0, yLowerBot + 12.0), r: 9.0 },
      { x: xTrussNode - 4.0, y: yLowerBot, r: rJOuter },
      { x: xLowerHookEnd, y: yLowerBot, r: rJOuter },
      { x: xLowerHookEnd, y: yLowerTip, r: jWall * 0.48 },
      { x: xLowerHookEnd - jWall, y: yLowerTip, r: jWall * 0.48 },
      { x: xLowerHookEnd - jWall, y: yLowerBot + jWall, r: rJInner },
      { x: xTrussNode + 4.0, y: yLowerBot + jWall, r: rJInner },
      // Angled structural strut up to Upper Headphone Cradle
      { x: xTrussNode + 7.5, y: -armT * 0.92, r: 8.0 },
      { x: xArmEnd, y: -armT * 0.76, r: 5.5 },
      { x: xArmEnd, y: t + lipH, r: lipT * 0.48 },
      { x: xArmEnd - lipT, y: t + lipH, r: lipT * 0.48 },
      { x: xArmEnd - lipT, y: t * 0.40, r: 7.0 },
      { x: t + (L - lipT) * 0.54, y: t * 0.14, r: 20.0 },
      // Top Cable Catch
      { x: t + 13.5, y: t, r: 2.0 },
      { x: t + 11.2, y: t, r: 0.6 },
      { x: t + 11.8, y: t - 5.0, r: 2.1 },
      { x: t + 6.2,  y: t - 5.0, r: 2.1 },
      { x: t + 6.8,  y: t, r: 0.6 }
    ];

    // Dual Aero-Truss Chamfered Cutout Windows inside the Warren Truss Web!
    const trussSpanX = xTrussNode - t;
    if (trussSpanX >= 16.0) {
      holeCtrlLoops.push([
        { x: t + 4.2, y: -8.5, r: 3.2 },
        { x: t + 4.2, y: -28.0, r: 3.2 },
        { x: xTrussNode - 2.0, y: -10.0, r: 3.2 }
      ]);
      holeCtrlLoops.push([
        { x: t + 5.2, y: -34.0, r: 3.2 },
        { x: xTrussNode - 2.5, y: yLowerBot + jWall + 3.5, r: 3.2 },
        { x: xTrussNode - 0.5, y: -16.5, r: 3.2 }
      ]);
    }
  } else if (styleKey === 'moduler_ray') {
    // =======================================================================
    // DESIGN 05: MODÜLER RAY
    // Sırt aşağı doğru panel olarak uzar; dış yüzünde yatay kırlangıç
    // raylar. Üst çenenin üstünde (masa yüzeyinde) bir ray daha. Raylar
    // profilin içinde: gövde yan yatık basılırken desteksiz çıkar.
    // Modüller rayların ucundan (Z yönünde) sürülür.
    // =======================================================================
    const M = dim.moduler;
    const { b0, b1, h } = RAY;
    if (M.panelVar) {
      rightSideCtrl.push({ x: 0, y: yJawBot, r: 5.0 });
      rightSideCtrl.push({ x: 0, y: M.yPanelBot, r: 3.0 });
      rightSideCtrl.push({ x: t, y: M.yPanelBot, r: 3.0 });
      M.raylar
        .slice()
        .sort((a, b) => a - b)
        .forEach((yr) => {
          rightSideCtrl.push({ x: t, y: yr - b0 / 2, r: 0.5 });
          rightSideCtrl.push({ x: t + h, y: yr - b1 / 2, r: 1.5 });
          rightSideCtrl.push({ x: t + h, y: yr + b1 / 2, r: 1.5 });
          rightSideCtrl.push({ x: t, y: yr + b0 / 2, r: 0.5 });
        });
    } else {
      rightSideCtrl.push({ x: t, y: yJawBot, r: 4.0 });
    }
    rightSideCtrl.push({ x: t, y: t, r: 3.0 });
    if (M.ustVar) {
      const xc = M.xUst;
      rightSideCtrl.push({ x: xc + b0 / 2, y: t, r: 0.5 });
      rightSideCtrl.push({ x: xc + b1 / 2, y: t + h, r: 1.5 });
      rightSideCtrl.push({ x: xc - b1 / 2, y: t + h, r: 1.5 });
      rightSideCtrl.push({ x: xc - b0 / 2, y: t, r: 0.5 });
    }
  } else {
    // =======================================================================
    // DESIGN 04: STUDIO PRO SINGLE UPPER HEADPHONE & DUAL-CABLE CRADLE
    // =======================================================================
    const gussetDrop = Math.min(34.0, Math.abs(yJawTop) * 0.62);
    const xGussetJoin = t + Math.min(L * 0.52, gussetDrop * 0.95 + 6.0);

    rightSideCtrl = [
      { x: t, y: yJawBot, r: Math.min(r + t * 0.7, 13.0) },
      { x: t, y: -gussetDrop, r: 10.0 },
      { x: xGussetJoin, y: -armT * 0.92, r: 12.0 },
      { x: xArmEnd, y: -armT * 0.76, r: 5.5 },
      { x: xArmEnd, y: t + lipH, r: lipT * 0.46 },
      { x: xArmEnd - lipT, y: t + lipH, r: lipT * 0.46 },
      { x: xArmEnd - lipT, y: t * 0.42, r: 7.5 },
      { x: t + (L - lipT) * 0.54, y: t * 0.15, r: 22.0 },
      // Sculpted Cable Catch Dock
      { x: t + 14.0, y: t, r: 2.0 },
      { x: t + 11.4, y: t, r: 0.6 },
      { x: t + 12.0, y: t - 5.2, r: 2.2 },
      { x: t + 6.4,  y: t - 5.2, r: 2.2 },
      { x: t + 7.0,  y: t, r: 0.6 }
    ];

    // Chamfered Structural Gusset Truss Port
    if (xGussetJoin - t >= 19.0 && gussetDrop >= 22.0) {
      holeCtrlLoops.push([
        { x: t + 4.5, y: -9.5, r: 3.4 },
        { x: t + 4.5, y: -gussetDrop + 7.5, r: 3.4 },
        { x: xGussetJoin - 5.5, y: -11.0, r: 3.4 }
      ]);
    }
  }

  // Assemble full closed loop: Bottom-Right -> Right Hanger Architecture -> Top-Left Jaw -> Throat -> Bottom-Left Jaw
  const fullOuterCtrl = [...rightSideCtrl, ...jawLoopSegment];
  const outerPts = ensureWinding(tessellateFilletedPolygon(fullOuterCtrl), true); // CCW

  const holeLoops = holeCtrlLoops.map((hCtrl) =>
    ensureWinding(tessellateFilletedPolygon(hCtrl), false) // CW
  );

  return { outerPts, holeLoops };
}

/**
 * Computes inward-offset miter polygon for 45° CNC Z-chamfer on both CCW outer and CW hole loops.
 */
function computeSolidInsetLoop(pts, insetDist) {
  const n = pts.length;
  const edgeSolidNormals = [];

  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(1e-6, Math.hypot(dx, dy));
    // Left-hand normal (-ty, +tx) points INTO solid for both CCW outer and CW holes!
    edgeSolidNormals.push({ x: -dy / len, y: dx / len });
  }

  const insetPts = [];
  for (let i = 0; i < n; i++) {
    const nPrev = edgeSolidNormals[(i - 1 + n) % n];
    const nCurr = edgeSolidNormals[i];
    const denom = Math.max(0.42, 1.0 + (nPrev.x * nCurr.x + nPrev.y * nCurr.y));
    const mx = (nPrev.x + nCurr.x) / denom;
    const my = (nPrev.y + nCurr.y) / denom;
    insetPts.push(new THREE.Vector2(pts[i].x + mx * insetDist, pts[i].y + my * insetDist));
  }
  return insetPts;
}

/**
 * Extrudes the 2D outer + hole loops along `Z in [-W/2, +W/2]` with exact 1:1 mm outer dimensions,
 * true 45° CNC perimeter chamfers on `Z = +-W/2`, and leaves the two rectangular bore-mouth windows open
 * on `Y = yJawTop` and `Y = yJawBot` so the Female Helical Thread stitches seamlessly!
 */
function buildChamfered25DBodyTriangles(outerPts, holeLoops, width, ch, outTris) {
  const zHalf = width * 0.5;
  const zInner = zHalf - ch;

  const qOuter = computeSolidInsetLoop(outerPts, ch);
  const qHoles = holeLoops.map((h) => computeSolidInsetLoop(h, ch));

  // 1. Triangulate flat Z = +zHalf and Z = -zHalf planar side caps
  const faces = THREE.ShapeUtils.triangulateShape(qOuter, qHoles);
  const allCapVerts = [...qOuter];
  qHoles.forEach((qh) => allCapVerts.push(...qh));

  for (let f = 0; f < faces.length; f++) {
    const [ia, ib, ic] = faces[f];
    const A = allCapVerts[ia];
    const B = allCapVerts[ib];
    const C = allCapVerts[ic];

    const cross2D = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
    if (Math.abs(cross2D) < 1e-8) continue;

    if (cross2D > 0) {
      // Front cap (+Z normal) & Back cap (-Z normal — flat bed surface in Print Bed Mode!)
      pushTri(outTris, A.x, A.y, +zHalf, B.x, B.y, +zHalf, C.x, C.y, +zHalf);
      pushTri(outTris, A.x, A.y, -zHalf, C.x, C.y, -zHalf, B.x, B.y, -zHalf);
    } else {
      pushTri(outTris, A.x, A.y, +zHalf, C.x, C.y, +zHalf, B.x, B.y, +zHalf);
      pushTri(outTris, A.x, A.y, -zHalf, B.x, B.y, -zHalf, C.x, C.y, -zHalf);
    }
  }

  // 2. Emit 45° CNC Chamfer Strips + Central Extruded Perimeter Walls for Outer & Hole Loops
  function emitLoopWalls(pLoop, qLoop, checkBoreWindow) {
    const n = pLoop.length;
    for (let i = 0; i < n; i++) {
      const iNext = (i + 1) % n;
      const P0 = pLoop[i];
      const P1 = pLoop[iNext];
      const Q0 = qLoop[i];
      const Q1 = qLoop[iNext];

      // Front 45° chamfer (+zInner -> +zHalf)
      pushQuad(outTris, P0.x, P0.y, +zInner, P1.x, P1.y, +zInner, Q1.x, Q1.y, +zHalf, Q0.x, Q0.y, +zHalf);
      // Back 45° chamfer (-zInner -> -zHalf)
      pushQuad(outTris, P1.x, P1.y, -zInner, P0.x, P0.y, -zInner, Q0.x, Q0.y, -zHalf, Q1.x, Q1.y, -zHalf);

      const isTopBoreSeg = checkBoreWindow && P0.tag === 'bore_top_r' && P1.tag === 'bore_top_l';
      const isBotBoreSeg = checkBoreWindow && P0.tag === 'bore_bot_l' && P1.tag === 'bore_bot_r';

      if (!isTopBoreSeg && !isBotBoreSeg) {
        // Central wall (-zInner -> +zInner)
        pushQuad(outTris, P0.x, P0.y, -zInner, P1.x, P1.y, -zInner, P1.x, P1.y, +zInner, P0.x, P0.y, +zInner);
      }
    }
  }

  emitLoopWalls(outerPts, qOuter, true);
  for (let h = 0; h < holeLoops.length; h++) {
    emitLoopWalls(holeLoops[h], qHoles[h], false);
  }
}

/**
 * Stitches the watertight Female 60° Trapezoidal Helical Thread Tunnel (`+Dis_Bosluk_Toleransi_mm`)
 * directly into the open `[xBoreLeft, xBoreRight] × [-zInner, +zInner]` windows on `yJawTop` and `yJawBot`.
 */
function buildFemaleHelicalBorePatch(dim, outTris, zc = 0, zYari = null) {
  const {
    width,
    sideChamfer,
    xBoreLeft,
    xBoreRight,
    xScrew,
    yJawBot,
    yJawTop,
    pitch,
    femaleMajorR,
    femaleMinorR,
    mouthR,
    crestFrac,
    rootFrac,
    flankAxialExtraFrac
  } = dim;

  const zInner = zYari !== null ? zYari : width * 0.5 - sideChamfer;
  const radialSegs = 84;
  const heightMm = yJawTop - yJawBot;
  const axialSegs = Math.max(48, Math.ceil((heightMm / pitch) * 18));

  const femCrestF = Math.min(0.46, crestFrac + 2 * flankAxialExtraFrac);
  const femRootF = Math.max(0.08, rootFrac - 2 * flankAxialExtraFrac);
  const chamferH = Math.min(1.65, heightMm * 0.14);

  function evalFemaleRadius(theta, y) {
    const phase = y / pitch + theta / (Math.PI * 2);
    const threadR = sampleTrapezoidProfile(phase, femaleMinorR, femaleMajorR, femCrestF, femRootF);

    const distEdge = Math.min(y - yJawBot, yJawTop - y);
    if (distEdge >= chamferH) return threadR;
    const f = Math.max(0, distEdge / chamferH);
    const chamferEnv = mouthR + (femaleMajorR - mouthR) * f;
    return Math.max(threadR, chamferEnv);
  }

  const dxRight = xBoreRight - xScrew;
  const dxLeft = xBoreLeft - xScrew;
  const c0 = Math.atan2(-zInner, dxRight);
  const c1 = Math.atan2(+zInner, dxRight);
  const c2 = Math.atan2(+zInner, dxLeft);
  const c3 = Math.atan2(-zInner, dxLeft);

  const angleSet = [c0, c1, c2, c3, 0, Math.PI * 0.5, -Math.PI * 0.5];
  for (let i = 0; i < radialSegs; i++) {
    angleSet.push(-Math.PI + (i / radialSegs) * Math.PI * 2);
  }
  angleSet.sort((a, b) => a - b);

  // ADJY: İlk açı eklenirken thetas[0] henüz yok; eski koşul NaN'a
  // düşüp hiçbir açıyı eklemiyordu. Dişi yuva hiç üretilmiyor, alt
  // çenede açık dikdörtgen bir pencere kalıyordu (basılamaz, vida tutmaz).
  const thetas = [];
  for (let i = 0; i < angleSet.length; i++) {
    if (thetas.length === 0) {
      thetas.push(angleSet[i]);
      continue;
    }
    if (Math.abs(angleSet[i] - thetas[thetas.length - 1]) > 1e-4 && Math.PI * 2 - (angleSet[i] - thetas[0]) > 1e-4) {
      thetas.push(angleSet[i]);
    }
  }
  const nT = thetas.length;

  const corners = [
    { x: xBoreRight, z: zc - zInner },
    { x: xBoreRight, z: zc + zInner },
    { x: xBoreLeft,  z: zc + zInner },
    { x: xBoreLeft,  z: zc - zInner }
  ];

  function getCornerIndexForAngle(ang) {
    if (ang >= -Math.PI * 0.5 && ang < 0) return 0;
    if (ang >= 0 && ang < Math.PI * 0.5) return 1;
    if (ang >= Math.PI * 0.5) return 2;
    return 3;
  }

  // 1. Internal Helical Bore Tunnel
  for (let j = 0; j < axialSegs; j++) {
    const y0 = yJawBot + (j / axialSegs) * heightMm;
    const y1 = yJawBot + ((j + 1) / axialSegs) * heightMm;

    for (let i = 0; i < nT; i++) {
      const iNext = (i + 1) % nT;
      const th0 = thetas[i];
      const th1 = thetas[iNext];
      const th1Phase = iNext === 0 ? th0 + (thetas[0] + Math.PI * 2 - th0) : th1;

      const r00 = evalFemaleRadius(th0, y0);
      const r10 = evalFemaleRadius(th1Phase, y0);
      const r11 = evalFemaleRadius(th1Phase, y1);
      const r01 = evalFemaleRadius(th0, y1);

      pushQuad(
        outTris,
        xScrew + r00 * Math.cos(th0), y0, zc + r00 * Math.sin(th0),
        xScrew + r10 * Math.cos(th1), y0, zc + r10 * Math.sin(th1),
        xScrew + r11 * Math.cos(th1), y1, zc + r11 * Math.sin(th1),
        xScrew + r01 * Math.cos(th0), y1, zc + r01 * Math.sin(th0)
      );
    }
  }

  // 2. Top (+Y) and Bottom (-Y) Annular Caps welded to the 4 window corners
  for (let i = 0; i < nT; i++) {
    const iNext = (i + 1) % nT;
    const th0 = thetas[i];
    const th1 = thetas[iNext];
    const th1Phase = iNext === 0 ? th0 + (thetas[0] + Math.PI * 2 - th0) : th1;

    const cIdx0 = getCornerIndexForAngle(th0);
    const cIdx1 = getCornerIndexForAngle(th1);

    const rt0 = evalFemaleRadius(th0, yJawTop);
    const rt1 = evalFemaleRadius(th1Phase, yJawTop);
    const xt0 = xScrew + rt0 * Math.cos(th0), zt0 = zc + rt0 * Math.sin(th0);
    const xt1 = xScrew + rt1 * Math.cos(th1), zt1 = zc + rt1 * Math.sin(th1);

    const rb0 = evalFemaleRadius(th0, yJawBot);
    const rb1 = evalFemaleRadius(th1Phase, yJawBot);
    const xb0 = xScrew + rb0 * Math.cos(th0), zb0 = zc + rb0 * Math.sin(th0);
    const xb1 = xScrew + rb1 * Math.cos(th1), zb1 = zc + rb1 * Math.sin(th1);

    const C0 = corners[cIdx0];
    pushTri(outTris, xt0, yJawTop, zt0, xt1, yJawTop, zt1, C0.x, yJawTop, C0.z);
    pushTri(outTris, xb0, yJawBot, zb0, C0.x, yJawBot, C0.z, xb1, yJawBot, zb1);

    if (cIdx0 !== cIdx1) {
      const C1 = corners[cIdx1];
      pushTri(outTris, xt1, yJawTop, zt1, C1.x, yJawTop, C1.z, C0.x, yJawTop, C0.z);
      pushTri(outTris, xb1, yJawBot, zb1, C0.x, yJawBot, C0.z, C1.x, yJawBot, C1.z);
    }
  }
}

/**
 * Builds the High-Precision Chamfered C-Clamp Body + Selected Hanger Architecture + Female Helical Jaw.
 */
export function buildCBodyWithHelicalJaw(rawParams) {
  const dim = deriveClampDimensions(rawParams);
  if (dim.moduler && dim.moduler.pano) {
    const g = buildPanoGovde(dim);
    g.userData = { outerPts: null, holeLoops: [], pano: dim.moduler.pano };
    return g;
  }
  const { outerPts, holeLoops } = build2DCBodyProfileData(dim);

  const tris = [];
  buildChamfered25DBodyTriangles(outerPts, holeLoops, dim.width, dim.sideChamfer, tris);
  buildFemaleHelicalBorePatch(dim, tris);

  const geom = finalizeCreasedCADGeometry(tris, 32);
  geom.userData = { outerPts, holeLoops };
  return geom;
}

/**
 * Builds the High-Detail Support-Free 60° Trapezoidal Screw (`Trapez_Sikma_Vidasi`)
 * featuring a dual-zone Tactical Scalloped + Knurled Handwheel Knob, filleted collar, and a neck + head that slides into the T-slot pad.
 */
export function buildTrapezoidalScrew(rawParams) {
  const dim = deriveClampDimensions(rawParams);
  const {
    pitch,
    maleMajorR,
    maleMinorR,
    crestFrac,
    rootFrac,
    knobRadius,
    knobHeight,
    shoulderH,
    threadLength,
    collarFilletR,
    headR,
    neckR,
    tipConeLen,
    headConeLen,
    neckLen
  } = dim;

  const radialSegs = 96;
  const tris = [];

  const yKnobBot = 0;
  const yKnobChamfer = 1.4;
  const yKnobTop = knobHeight;

  // 45° yaka (r + y = sabit) ile r = maleMinorR gövdesi arasına teğet iç
  // köşe yayı. Yay merkezi gövdenin dışında: (rS + Rf, yc).
  const rS = maleMinorR;
  const rf = collarFilletR;
  const coneC = knobRadius - 1.4 + yKnobTop;
  const yFilletTop = coneC + rf * Math.SQRT2 - rS - rf;
  const yThreadStart = Math.max(yKnobTop + shoulderH + 1.8, yFilletTop + 1.0);
  const yThreadEnd = yThreadStart + threadLength;
  const yNeckBot = yThreadEnd + tipConeLen;
  const yNeckTop = yNeckBot + neckLen;
  const yHeadTop = yNeckTop + headConeLen + 1.5;

  // Dual-zone ergonomic handwheel profile: 6 torque scallops + 36 crisp micro-knurl grooves
  function knobOuterR(theta, yFrac) {
    const scallop = 0.5 * (1 - Math.cos(theta * 6)); // 6 finger torque flutes
    const fineKnurl = 0.5 * (1 - Math.cos(theta * 36));
    const band = Math.sin(Math.PI * THREE.MathUtils.clamp(yFrac, 0, 1));
    return knobRadius - (0.95 * scallop + 0.52 * fineKnurl) * (0.25 + 0.75 * band);
  }

  const rings = [];
  function addRing(y, radiusFn) {
    const ring = [];
    for (let i = 0; i < radialSegs; i++) {
      const th = (i / radialSegs) * Math.PI * 2;
      const r = typeof radiusFn === 'function' ? radiusFn(th) : radiusFn;
      ring.push({ x: r * Math.cos(th), y, z: r * Math.sin(th) });
    }
    rings.push(ring);
  }

  // 1. Ergonomic Handwheel Knob with bottom medallion chamfer & upper step
  addRing(yKnobBot, knobRadius - 1.5);
  addRing(yKnobChamfer, (th) => knobOuterR(th, 0.08));
  const knobSlices = 8;
  for (let k = 1; k < knobSlices; k++) {
    const f = k / knobSlices;
    addRing(yKnobChamfer + f * (yKnobTop - 1.4 - yKnobChamfer), (th) => knobOuterR(th, f));
  }
  addRing(yKnobTop - 1.4, (th) => knobOuterR(th, 0.92));
  addRing(yKnobTop, knobRadius - 1.4);

  // 2. 45° destek gerektirmeyen yaka, gövdeye yuvarlatılmış iç köşeyle
  //    bağlanır (çentik yok). Yay 225°'den 180°'ye: koniden dik gövdeye.
  const filletSteps = 10;
  for (let s = 0; s <= filletSteps; s++) {
    const phi = Math.PI * 1.25 - (s / filletSteps) * Math.PI * 0.25;
    addRing(yFilletTop + rf * Math.sin(phi), rS + rf + rf * Math.cos(phi));
  }
  addRing(yThreadStart, maleMinorR);

  // 3. High-Resolution 60° Trapezoidal Helical Shaft
  const threadSlices = Math.max(96, Math.ceil((threadLength / pitch) * 22));
  const taperLen = pitch * 0.75;
  for (let k = 1; k <= threadSlices; k++) {
    const y = yThreadStart + (k / threadSlices) * threadLength;
    const env = THREE.MathUtils.clamp(Math.min(y - yThreadStart, yThreadEnd - y) / taperLen, 0, 1);

    addRing(y, (th) => {
      const phase = (y - yThreadStart) / pitch + th / (Math.PI * 2);
      const profR = sampleTrapezoidProfile(phase, maleMinorR, maleMajorR, crestFrac, rootFrac);
      return maleMinorR + (profR - maleMinorR) * env;
    });
  }

  // 4. Kayar pabucun T-yuvasına giren uç: 45° daralma → boyun → 45°
  //    genişleyen başlık (dik basılırken desteksiz) → düz → pah.
  //    Başlık çapı diş dibi çapında: vida somundan geçer.
  addRing(yNeckBot, neckR);
  addRing(yNeckTop, neckR);
  addRing(yNeckTop + headConeLen, headR);
  addRing(yHeadTop - 0.5, headR);
  addRing(yHeadTop, headR - 0.5);

  const yTopFlat = yHeadTop;

  const firstRing = rings[0];
  for (let i = 0; i < radialSegs; i++) {
    const iNext = (i + 1) % radialSegs;
    pushTri(tris, 0, yKnobBot, 0, firstRing[i].x, yKnobBot, firstRing[i].z, firstRing[iNext].x, yKnobBot, firstRing[iNext].z);
  }

  for (let rIdx = 0; rIdx < rings.length - 1; rIdx++) {
    const rA = rings[rIdx];
    const rB = rings[rIdx + 1];
    for (let i = 0; i < radialSegs; i++) {
      const iNext = (i + 1) % radialSegs;
      const p00 = rA[i], p10 = rA[iNext], p11 = rB[iNext], p01 = rB[i];
      pushQuad(tris, p00.x, p00.y, p00.z, p01.x, p01.y, p01.z, p11.x, p11.y, p11.z, p10.x, p10.y, p10.z);
    }
  }

  const lastRing = rings[rings.length - 1];
  for (let i = 0; i < radialSegs; i++) {
    const iNext = (i + 1) % radialSegs;
    pushTri(tris, 0, yTopFlat, 0, lastRing[iNext].x, yTopFlat, lastRing[iNext].z, lastRing[i].x, yTopFlat, lastRing[i].z);
  }

  const geom = finalizeCreasedCADGeometry(tris, 34);
  geom.userData = {
    yThreadStart,
    totalHeight: yTopFlat
  };
  return geom;
}

/**
 * Kayar baskı pabucu (T-yuva). Yerel eksen: Y yukarı, masaya basan yüz
 * Y = 0'da, pabuç aşağı doğru padTotalH kalınlığında. Üç kat:
 *
 *   plaka  [-padPlateH, 0]            tam disk, masaya basar
 *   oda    [.. , -padPlateH]          başlığın oturduğu, +X'e açık geniş yarık
 *   dudak  [-padTotalH, ..]           boyunun geçtiği, +X'e açık dar yarık;
 *                                     ağzında küçük tırnak
 *
 * Baskıda dudak tablada, masa yüzü üstte (son kat). Oda tavanı iki yandan
 * taşınan kısa bir köprü; destek gerekmez.
 *
 * Katlar ortak kenarlarla birleştirilir (aynı çember örnekleri, köşe
 * açıları her halkada): kapalı, tek kabuklu ağ.
 */
export function buildSlidePad(rawParams) {
  const dim = deriveClampDimensions(rawParams);
  const R = dim.padRadius;
  const hA = dim.padPlateH;
  const hB = dim.padChamberH;
  const H = dim.padTotalH;
  const wW = dim.padSlotWide;
  const wN = dim.padSlotNarrow;
  const d = dim.padDetent;

  const TAU = Math.PI * 2;
  const thW = Math.asin(wW / R);
  const thN = Math.asin(wN / R);

  // Çember örnekleri + dört köşe açısı
  const acilar = [];
  const N = 96;
  for (let i = 0; i < N; i++) acilar.push((i / N) * TAU);
  [thW, TAU - thW, thN, TAU - thN].forEach((a) => acilar.push(a));
  acilar.sort((a, b) => a - b);
  const temiz = acilar.filter((a, i) => i === 0 || a - acilar[i - 1] > 1e-6);
  const nokta = (a) => ({ u: R * Math.cos(a), v: R * Math.sin(a) });
  const yay = (a0, a1) => temiz.filter((a) => a >= a0 - 1e-9 && a <= a1 + 1e-9).map(nokta);
  // a0 > a1 ise 0'dan geçen yay (ör. -thW → thW)
  const yaySar = (a0, a1) =>
    temiz.filter((a) => a >= a0 - 1e-9).concat(temiz.filter((a) => a <= a1 + 1e-9)).map(nokta);

  /** Yarık yolu: üst köşeden içeri, yarım daire (sol), alt köşeye */
  function yarik(w, tirnak) {
    const uKenar = Math.sqrt(R * R - w * w);
    const ust = [{ u: uKenar, v: w }];
    if (tirnak) {
      [0.86, 0.82, 0.74, 0.7].forEach((f, i) => {
        const yw = i === 1 || i === 2 ? w - d : w;
        ust.push({ u: R * f, v: yw });
      });
    }
    ust.push({ u: 0, v: w });
    const yol = ust.slice();
    const S = 16;
    for (let s = 1; s < S; s++) {
      const a = Math.PI * 0.5 + (s / S) * Math.PI;
      yol.push({ u: w * Math.cos(a), v: w * Math.sin(a) });
    }
    for (let i = ust.length - 1; i >= 0; i--) yol.push({ u: ust[i].u, v: -ust[i].v });
    return yol;
  }

  function birlestir(...parcalar) {
    const out = [];
    for (const p of parcalar.flat()) {
      const son = out[out.length - 1];
      if (son && Math.abs(son.u - p.u) < 1e-7 && Math.abs(son.v - p.v) < 1e-7) continue;
      out.push(p);
    }
    const ilk = out[0], son = out[out.length - 1];
    if (Math.abs(ilk.u - son.u) < 1e-7 && Math.abs(ilk.v - son.v) < 1e-7) out.pop();
    return out;
  }

  const yW = yarik(wW, false);
  const yN = yarik(wN, true);

  const disA = temiz.map(nokta);
  const disB = birlestir(yay(thW, TAU - thW), yW.slice().reverse());
  const disC = birlestir(yay(thN, TAU - thN), yN.slice().reverse());
  const tavan = birlestir(yaySar(TAU - thW, thW), yW);
  const taban = birlestir(yay(thN, thW), yW, yay(TAU - thW, TAU - thN), yN.slice().reverse());

  const tris = [];
  // uv → xyz: x = u, z = -v. uv'de saat yönü tersi = normal +Y.
  function kapak(poli, y, yukari) {
    let kontur = poli.map((p) => new THREE.Vector2(p.u, p.v));
    if (THREE.ShapeUtils.isClockWise(kontur)) kontur = kontur.reverse();
    const yuzler = THREE.ShapeUtils.triangulateShape(kontur, []);
    for (const [a, b, c] of yuzler) {
      const A = kontur[a], B = kontur[b], C = kontur[c];
      if (yukari) pushTri(tris, A.x, y, -A.y, B.x, y, -B.y, C.x, y, -C.y);
      else pushTri(tris, A.x, y, -A.y, C.x, y, -C.y, B.x, y, -B.y);
    }
  }
  function duvar(poli, y0, y1) {
    let p = poli;
    const alan = p.reduce((s, q, i) => {
      const r = p[(i + 1) % p.length];
      return s + q.u * r.v - r.u * q.v;
    }, 0);
    if (alan < 0) p = p.slice().reverse();
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      pushQuadWall(a, b, y0, y1);
    }
  }
  function pushQuadWall(a, b, y0, y1) {
    pushTri(tris, a.u, y0, -a.v, b.u, y0, -b.v, b.u, y1, -b.v);
    pushTri(tris, a.u, y0, -a.v, b.u, y1, -b.v, a.u, y1, -a.v);
  }

  const yAB = -hA;
  const yBC = -hA - hB;
  kapak(disA, 0, true);        // masaya basan yüz
  duvar(disA, yAB, 0);
  kapak(tavan, yAB, false);    // oda tavanı (köprü)
  duvar(disB, yBC, yAB);
  kapak(taban, yBC, true);     // dudağın üstü (oda tabanı)
  duvar(disC, -H, yBC);
  kapak(disC, -H, false);      // tablaya oturan yüz

  const geom = finalizeCreasedCADGeometry(tris, 32);
  geom.userData = { totalHeight: H, plateH: hA };
  return geom;
}

/**
 * Computes exact signed-tetrahedron mesh volume (mm³ / cm³), surface area (cm²), bounding box, and triangle count.
 */
// ============================================================================
// MODÜLER RAY SİSTEMİ
//
// Gövdedeki erkek kırlangıç raylar (profilin içinde, Z boyunca) ve
// modüllerin arkasındaki dişi yuvalar. Modül raya ucundan sürülür, çekince
// çıkar; yük (ağırlık) kırlangıcın eğik yanaklarına biner, modül raydan
// dışarı kopamaz. Bütün modüller de yan yatık basılan profil
// prizmaları: yuva profilde olduğu için desteksiz çıkar.
//
// Yerel modül eksenleri:
//   yan → arka yüz x = 0 (panele yaslanır), ray ekseni y = 0, gövde +x
//   ust → alt yüz y = 0 (çenenin üstüne oturur), ray ekseni x = 0, gövde +y
// Z: modül eni, ortası z = 0.
// ============================================================================

export const RAY = { b0: 9, b1: 13, h: 4.5, c: 0.3, adim: 16, ilk: 12 };
// Kobra S1 tablası 250 × 250: kenar payı ve brim için gövdenin en uzun
// ölçüsü en fazla 236 mm. Sığmayan modül yerleştirilmez, arayüz uyarır.
export const TABLA_EN_COK = 236;
// Kulaklık kancası kolunun altında bırakılan boşluk (bant, kulaklık, el)
const KANCA_ALT_BOSLUK = 45;
const YUVA = {
  n0: RAY.b0 + 2 * RAY.c,
  n1: RAY.b1 + 2 * RAY.c,
  dn: RAY.h + RAY.c
};
const SIRT = YUVA.dn + 3.5; // yuvanın arkasında kalan et

export const KENAR_KURGULARI = {
  ikisi: 'Yan panel + masa üstü ray',
  pano: 'Geniş pano: modüller yan yana (şarj istasyonu)',
  yan: 'Yalnız yan panel (masa kenarından sarkar)',
  ust: 'Yalnız masa üstü ray'
};

export const MODUL_TURLERI = {
  yan: {
    bos: 'Boş ray',
    kulaklik: 'Kulaklık kancası',
    cep: 'Ayarlı cep (kulaklık kutusu, kalem)',
    kablo: 'Kablo tarağı',
    telefon: 'Telefon cebi',
    bardak: 'Bardak tutucu',
    kalemlik: 'Kalemlik',
    kanca: 'Kanca (çanta, anahtar)',
    sarj: 'Şarj kablosu yuvası',
    saat: 'Akıllı saat şarj tutucu'
  },
  ust: {
    bos: 'Boş ray',
    telefon: 'Telefon standı (şarj kablosu boşluklu)',
    cep: 'Masa üstü cep',
    kablo: 'Kablo tarağı',
    kalemlik: 'Kalemlik',
    tepsi: 'Tepsi'
  }
};

// Kanca en altta: altı boş, kulaklık serbest sarkar ve kolay alınır
export const MODUL_VARSAYILAN_YAN = ['cep', 'kablo', 'kulaklik'];
export const MODUL_YAN_EN_COK = 12;

export function modulAyarlari(raw) {
  const sayi = (k, d, a, b) => {
    const v = Number(raw[k]);
    return THREE.MathUtils.clamp(Number.isFinite(v) && raw[k] !== '' && raw[k] != null ? v : d, a, b);
  };
  const sec = (k, d, liste) => (raw[k] && liste[raw[k]] ? raw[k] : d);
  // Yan panel modülleri sıralı bir liste (ekle/sil); dizi ya da "a,b,c"
  const hamYan = Array.isArray(raw.Moduller_Yan)
    ? raw.Moduller_Yan
    : typeof raw.Moduller_Yan === 'string'
      ? raw.Moduller_Yan.split(',')
      : MODUL_VARSAYILAN_YAN;
  const panel = hamYan
    .map((s) => String(s).trim())
    .filter((s) => MODUL_TURLERI.yan[s] && s !== 'bos')
    .slice(0, MODUL_YAN_EN_COK);
  return {
    kurgu: sec('Kenar_Kurgusu', 'ikisi', KENAR_KURGULARI),
    panel,
    ust: sec('Modul_Ust', 'telefon', MODUL_TURLERI.ust),
    cepEn: sayi('Cep_Ic_Genislik_mm', 45, 20, 100),
    cepDerinlik: sayi('Cep_Ic_Derinlik_mm', 28, 12, 70),
    cepYukseklik: sayi('Cep_Ic_Yukseklik_mm', 38, 20, 80),
    telKalinlik: sayi('Telefon_Kalinlik_mm', 11, 7, 18),
    telGenislik: sayi('Telefon_Genislik_mm', 76, 60, 95),
    telAci: sayi('Telefon_Aci_deg', 68, 55, 80),
    telYon: raw.Telefon_Yonu === 'ice' ? -1 : 1,
    kabloSayi: Math.round(sayi('Kablo_Sayisi', 4, 1, 8)),
    kabloCap: sayi('Kablo_Capi_mm', 5, 3, 10),
    kulKol: sayi('Kulaklik_Kol_mm', 55, 35, 95),
    kulEn: sayi('Kulaklik_Eni_mm', 40, 24, 70),
    bardakCap: sayi('Bardak_Capi_mm', 82, 55, 100),
    panoEn: sayi('Pano_Genislik_mm', 160, 80, 236),
    saatCap: sayi('Saat_Sarj_Capi_mm', 28, 18, 45)
  };
}

const P = (x, y, r = 0, tag = null) => ({ x, y, r, tag });

/** Arka yüzdeki dişi yuva, arka yüz boyunca aşağı inerken */
function yuvaArka() {
  const { n0, n1, dn } = YUVA;
  return [P(0, n0 / 2), P(dn, n1 / 2, 0.4), P(dn, -n1 / 2, 0.4), P(0, -n0 / 2)];
}

/**
 * Yan modülün bütün arka kenarı, yukarıdan aşağı: köşeler, modülü
 * taşıyan raya yuva ve sırtın üstünden geçtiği komşu raylar için boşluk
 * kanalları (modül onlara takılmadan sürülür). Raya göre yerel y; raylar
 * RAY.adim aralıkla.
 */
function arkaKenar(yTop, yBot, rKose, hepsiYuva = false) {
  const { n1, dn } = YUVA;
  const pay = 0.4;
  const out = [];
  const kanallar = [];
  for (let j = Math.ceil((yBot - n1) / RAY.adim); j <= Math.floor((yTop + n1) / RAY.adim); j++) {
    if (j === 0) continue;
    const hi = j * RAY.adim + n1 / 2 + pay;
    const lo = j * RAY.adim - n1 / 2 - pay;
    if (lo >= yTop || hi <= yBot) continue;
    kanallar.push({ hi: Math.min(hi, yTop), lo: Math.max(lo, yBot), ustAcik: hi >= yTop - 0.6, altAcik: lo <= yBot + 0.6 });
  }
  kanallar.sort((a, b) => b.hi - a.hi);
  const ust = kanallar.find((k) => k.ustAcik);
  const alt = kanallar.find((k) => k.altAcik);
  out.push(ust ? P(dn, yTop, 0.6) : P(0, yTop, rKose));
  let anaEklendi = false;
  const anaEkle = () => {
    if (!anaEklendi) out.push(...yuvaArka());
    anaEklendi = true;
  };
  for (const k of kanallar) {
    if (k.hi < 0) anaEkle();
    const yc = (k.hi + k.lo) / 2;
    // Pano: kapsadığı her raya kırlangıç yuvayla oturur (tam boyda olanlara)
    if (hepsiYuva && !k.ustAcik && !k.altAcik) {
      const { n0 } = YUVA;
      out.push(P(0, yc + n0 / 2), P(dn, yc + n1 / 2, 0.4), P(dn, yc - n1 / 2, 0.4), P(0, yc - n0 / 2));
      continue;
    }
    if (!k.ustAcik) out.push(P(0, k.hi), P(dn, k.hi, 0.4));
    if (!k.altAcik) out.push(P(dn, k.lo, 0.4), P(0, k.lo));
  }
  anaEkle();
  out.push(alt ? P(dn, yBot, 0.6) : P(0, yBot, rKose));
  return out;
}
/** Alt yüzdeki dişi yuva, alt yüz boyunca +x giderken */
function yuvaAlt() {
  const { n0, n1, dn } = YUVA;
  return [P(-n0 / 2, 0), P(-n1 / 2, dn, 0.4), P(n1 / 2, dn, 0.4), P(n0 / 2, 0)];
}

/**
 * Kablo yuvaları: bir yüz boyunca, yüzün içine doğru açılan tıklamalı
 * yuvalar. Kablo dar boğazdan bastırılarak geçer, yuvada tutulur.
 *   yuzNoktalari: yüz üzerindeki yuva merkezleri (sıra: yüzün gidiş yönü)
 *   t: gidiş yönü (birim), n: yüzden içeri (birim)
 */
function kabloYuvalari(merkezler, t, n, d) {
  const r = d / 2 + 0.35;
  const wo = Math.max(1.8, d * 0.7);
  const boyun = 1.5;
  const h0 = Math.sqrt(r * r - (wo / 2) * (wo / 2));
  const B0 = boyun + h0;
  const nokta = (c, a, b, rr = 0) => P(c.x + t.x * a + n.x * b, c.y + t.y * a + n.y * b, rr);
  const psi0 = Math.atan2(-h0, -wo / 2);
  const psi1 = Math.atan2(-h0, wo / 2);
  const tarama = Math.PI * 2 - (psi1 - psi0);
  const out = [];
  merkezler.forEach((c) => {
    out.push(nokta(c, -wo / 2, 0, 0.5), nokta(c, -wo / 2, boyun));
    const S = 16;
    for (let s = 1; s < S; s++) {
      const psi = psi0 - (s / S) * tarama;
      out.push(nokta(c, r * Math.cos(psi), B0 + r * Math.sin(psi)));
    }
    out.push(nokta(c, wo / 2, boyun), nokta(c, wo / 2, 0, 0.5));
  });
  return { noktalar: out, derinlik: B0 + r, cap: 2 * r };
}

/**
 * Modülün profil tanımı. F: tam profil (uç duvarlar), U: orta kat
 * (cep boşluğu ya da kablo geçidi açılmış); U yoksa düz prizma.
 * acik1/acik2 etiketli noktalar F ile U'nun ayrıldığı yerler.
 */
export function modulTanimi(tur, yer, m) {
  const ts = SIRT;
  const { n1, dn } = YUVA;

  if (yer === 'yan') {
    if (tur === 'kulaklik') {
      // Kulaklık bandı geniş, yumuşak bir oturma yerine yatar. Ön dudak
      // alçak ve iç yüzü eğik: bant azıcık kaldırılınca öne kayıp çıkar,
      // yine de kendiliğinden düşmez.
      const L = Math.max(ts + 26, m.kulKol);
      const yA = 6, armT = 8, lipH = 10, lipT = 6, yTop = 12, yBot = -10.5;
      const F = [
        ...arkaKenar(yTop, yBot, 2.5),
        P(ts, yBot, 3), P(ts + 7, yA - armT, 6), P(L, yA - armT, 4.5),
        P(L + 1.5, yA + lipH, lipT * 0.5), P(L - lipT + 3.5, yA + lipH, lipT * 0.5),
        P(L - lipT, yA, 6), P(ts + (L - lipT - ts) * 0.5, yA - 3, 28),
        P(ts + 2, yA + 1, 4), P(ts, yTop, 2.5)
      ];
      return {
        ad: 'Kulaklik_Kancasi', F, U: null, W: m.kulEn, uc: 0, yMin: yBot, yMax: yA + lipH, xMin: 0, xMax: L + 1.5,
        // Kolun alt yüzü: altındaki modül buradan en az KANCA_ALT_BOSLUK aşağıda
        yKolAlt: yA - armT
      };
    }
    if (tur === 'kablo') {
      // Dikey, kompakt tarak: yuvalar öne açılır, alt alta dizilir.
      // Panelden taşması kablo kalınlığı + ~6 mm.
      const K = m.kabloSayi, d = m.kabloCap;
      const yuvaOrnek = kabloYuvalari([], { x: 0, y: 1 }, { x: -1, y: 0 }, d);
      const p = yuvaOrnek.cap + 2.2;
      const bw = yuvaOrnek.derinlik + 2.5;
      const xo = ts + bw;
      const yTop = 10;
      const ilk = yTop - 3 - p / 2;
      const merk = [];
      for (let k = K - 1; k >= 0; k--) merk.push({ x: xo, y: ilk - p * k });
      const yBot = Math.min(-10.5, ilk - p * (K - 1) - p / 2 - 3);
      const yuva = kabloYuvalari(merk, { x: 0, y: 1 }, { x: -1, y: 0 }, d);
      const F = [
        ...arkaKenar(yTop, yBot, 2.5),
        P(xo, yBot, 3), ...yuva.noktalar, P(xo, yTop, 3)
      ];
      return { ad: 'Kablo_Taragi', F, U: null, W: 18, uc: 0, yMin: yBot, yMax: yTop, xMin: 0, xMax: xo };
    }
    if (tur === 'sarj') {
      // Raf: kablolar içinden dikey geçer, fiş rafın üstünde bekler.
      // Yarıklar öne açık; orta katlarda rafın önü kesik (z aralıkları).
      // Önde kabloları tutan yarıklı dudak: kablolar dikey durur, fişler
      // dudağın üstünde bekler (masa kenarı şarj istasyonu).
      const K = m.kabloSayi, d = m.kabloCap;
      const D = d + 10, kalin = 6, yS = -2, yTop = 10, yBot = -10.5;
      const dudakH = 5, dudakT = 2.6;
      const xOn = ts + D;
      const xc = xOn - (d + 1.5);
      const xL = xOn - dudakT;
      const bas = [
        ...arkaKenar(yTop, yBot, 2.5),
        P(ts, yBot, 2.5), P(ts + 3, yS - kalin, 2.5), P(xc, yS - kalin, 0, 'acik1')
      ];
      const son = [P(xc, yS, 0, 'acik2'), P(ts + 2.5, yS, 2), P(ts, yTop, 2.5)];
      const F = [...bas, P(xOn, yS - kalin, 0), P(xOn, yS + dudakH, 0), P(xL, yS + dudakH, 0), P(xL, yS, 0), ...son];
      const U = [...bas, ...son];
      // Yan yatık basılırken yarığın tepesi havada kalmasın: kesik derinliği
      // yukarı doğru 45° basamaklarla azalır (kendini taşıyan çatı)
      // Yarık kablodan %15 dar: kablo önden bastırılınca sıkışır, düşmez
      const ws = Math.max(2, d * 0.85);
      const derin = xOn - xc;
      // Yarığın tepesi ~53° eğik bir huni: önde geniş, arkada kablo
      // kalınlığında. Kablo önden kolay girer, arkada sıkışır. Basamaklar
      // ~0,5 mm (2–3 katman): baskıda düzgün eğik yüzey, destek gerekmez.
      const cati = derin;
      const BAS = Math.max(6, Math.ceil(cati / 0.5));
      const DBAS = Math.ceil(dudakH / 0.5);
      const p = ws + cati + dudakH + 1.6;
      const W = K * p + 6;
      // Kesik xk'dan öne: dudak da kesilir; xk dudağa girince dudağın
      // arkası kalır (huninin üst ucu)
      // Önce raf (kesik arkadan öne kapanır), sonra dudak 45° yukarı büyür:
      // yan yatık basılırken hiçbir yüz havada kalmaz
      const basamakProfili = (xk) => [...bas, P(xk, yS - kalin, 0), P(xk, yS, 0), ...son];
      const dudakProfili = (hk) => [...bas, P(xOn, yS - kalin, 0), P(xOn, yS + hk, 0), P(xL, yS + hk, 0), P(xL, yS, 0), ...son];
      const araliklar = [];
      for (let k = 0; k < K; k++) {
        const z0k = -W / 2 + 3 + p * k + 0.8;
        araliklar.push([z0k, z0k + ws]);
        for (let b = 1; b < BAS; b++) {
          const za = z0k + ws + ((b - 1) / BAS) * cati;
          const zb = z0k + ws + (b / BAS) * cati;
          araliklar.push([za, zb, basamakProfili(xc + (b / BAS) * derin)]);
        }
        const zd = z0k + ws + ((BAS - 1) / BAS) * cati;
        for (let b = 0; b < DBAS; b++) {
          araliklar.push([zd + (b / DBAS) * dudakH, zd + ((b + 1) / DBAS) * dudakH, dudakProfili(((b + 1) / DBAS) * dudakH)]);
        }
      }
      return { ad: 'Sarj_Kablosu_Yuvasi', F, U, W, uc: 3, araliklar, yMin: yBot, yMax: yTop, xMin: 0, xMax: xOn };
    }
    if (tur === 'saat') {
      // Şarj diski önden yuvaya oturur, kablosu aşağı kanaldan iner; saat
      // diske tutunur, kayış bloğun çevresine sarılır. Yan yatık basılırken
      // yuvanın üstü damla biçiminde 45° kapanır, kanalın tavanı eğiktir.
      const r = m.saatCap / 2 + 0.4;
      const derinlik = 6.5; // disk ~7,5 mm: önden 1 mm taşar, saat rahat oturur
      const kanalD = 3.6, kanalYari = 2.2;
      const D = derinlik + 6;
      const xOn = ts + D;
      const yTop = 10;
      const yc = yTop - 6 - r;
      const yBot = Math.min(yc - r - 14, -16);
      const ust = P(xOn, yc + r + 1, 0, 'acik2');
      const bas = [...arkaKenar(yTop, yBot, 2.5), P(xOn - 6, yBot, 0, 'acik1')];
      const son = [ust, P(xOn, yTop, 2.5)];
      const F = [...bas, P(xOn, yBot, 2), ...son];
      // z dilimindeki profil: yuvanın yarı yüksekliği h, kanal derinliği g
      const dilim = (h, g) => {
        const out = [...bas];
        if (g > 0.05) {
          out.push(P(xOn - g, yBot, 0));
          if (h > 0.05) out.push(P(xOn - g, yc - h, 0), P(xOn - derinlik, yc - h, 0), P(xOn - derinlik, yc + h, 0), P(xOn, yc + h, 0));
          else out.push(P(xOn - g, yc, 0), P(xOn, yc, 0));
        } else {
          out.push(P(xOn, yBot, 0));
          if (h > 0.05) out.push(P(xOn, yc - h, 0), P(xOn - derinlik, yc - h, 0), P(xOn - derinlik, yc + h, 0), P(xOn, yc + h, 0));
        }
        return [...out, ...son];
      };
      const zUst = r * Math.SQRT2; // damlanın ucu
      const W = Math.ceil(2 * zUst + 8);
      const ADIM = 0.5;
      const araliklar = [];
      for (let z = -r; z < zUst - 1e-6; z += ADIM) {
        const zm = Math.min(z + ADIM / 2, zUst);
        const h = zm <= r / Math.SQRT2
          ? Math.sqrt(Math.max(0, r * r - zm * zm))
          : Math.max(0, r * Math.SQRT2 - zm);
        const g = Math.abs(zm) <= kanalYari ? kanalD : zm > kanalYari ? Math.max(0, kanalD - (zm - kanalYari)) : 0;
        araliklar.push([z, Math.min(z + ADIM, zUst), dilim(h, g)]);
      }
      return { ad: 'Saat_Sarj_Tutucu', F, U: F, W, uc: 0, araliklar, yMin: yBot, yMax: yTop, xMin: 0, xMax: xOn };
    }
    if (tur === 'kanca') {
      // Çanta, anahtar, şarj aleti için kalın J kanca; ucu yukarı kalkık
      const L = 34, kalin = 9, uc = 12, yTop = 12, yBot = -10.5;
      const yK = -2; // kolun üstü
      const F = [
        ...arkaKenar(yTop, yBot, 2.5),
        P(ts, yBot, 3), P(ts + 6, yK - kalin, 6), P(L, yK - kalin, kalin * 0.5),
        P(L, yK + uc, 3.2), P(L - 6.5, yK + uc, 3.2), P(L - 6.5, yK, 4),
        P(ts + 3, yK, 3), P(ts, yTop, 2.5)
      ];
      return { ad: 'Kanca', F, U: null, W: 18, uc: 0, yMin: yBot, yMax: yTop, xMin: 0, xMax: L, yKolAlt: yK - kalin };
    }
    if (tur === 'cep' || tur === 'telefon' || tur === 'bardak' || tur === 'kalemlik') {
      const telefon = tur === 'telefon';
      const bardak = tur === 'bardak';
      const kalem = tur === 'kalemlik';
      const w = bardak ? 3.5 : 3;
      const D = telefon ? m.telKalinlik + 1.5 : bardak ? m.bardakCap + 2 : kalem ? 40 : m.cepDerinlik;
      const Hc = telefon ? 72 : bardak ? 52 : kalem ? 75 : m.cepYukseklik;
      const Wi = telefon ? m.telGenislik + 2 : bardak ? m.bardakCap + 2 : kalem ? 40 : m.cepEn;
      const yTop = 10;
      const yF = yTop - Hc;
      const yBot = Math.min(yF - w, -n1 / 2 - 3.5);
      const xF = ts + D + w;
      // Telefon cebinin ön duvarı alçak: ekran görünür, telefon kolay alınır.
      // Bardak tutucunun önü 18 mm: bardak oturur, kulplu kupa da girer.
      const yOn = telefon ? yTop - Hc * 0.45 : bardak ? yF + 18 : yTop;
      const bas = [...arkaKenar(yTop, yBot, 2.5), P(xF, yBot, 6), P(xF, yOn, 1.4), P(xF - w, yOn, 0, 'acik1')];
      const F = [...bas, P(ts, yTop, 0, 'acik2')];
      const U = [...bas, P(xF - w, yF, 4), P(ts, yF, 4), P(ts, yTop, 0, 'acik2')];
      return {
        ad: telefon ? 'Telefon_Cebi' : bardak ? 'Bardak_Tutucu' : kalem ? 'Kalemlik' : 'Ayarli_Cep',
        F, U, W: Wi + 2 * w, uc: w, yMin: yBot, yMax: yTop, xMin: 0, xMax: xF
      };
    }
    return null;
  }

  // ---------------- masa üstü (alt yüzünden raya geçer) ----------------
  const bh = ts;
  if (tur === 'telefon') {
    const a = THREE.MathUtils.degToRad(m.telAci);
    const T = m.telKalinlik;
    const lipH = 9, lipT = 4, Ls = 62, slab = 5, xs = 4;
    const xLipIn = xs + T / Math.sin(a) + 1.0;
    const Lf = xLipIn + lipT;
    const S1 = { x: xs - Ls * Math.cos(a), y: bh + Ls * Math.sin(a) };
    const S2 = { x: S1.x - slab * Math.sin(a), y: S1.y - slab * Math.cos(a) };
    const Lb = Math.max(n1 / 2 + 6, -S2.x + 6);
    const bas = [P(-Lb, 0, 2), ...yuvaAlt(), P(Lf, 0, 1.5), P(Lf, bh, 0, 'acik1')];
    const son = [P(xLipIn, bh, 0, 'acik2'), P(xs, bh, 1.5), P(S1.x, S1.y, 2.5), P(S2.x, S2.y, 2.5), P(-Lb, bh + 4, 6)];
    // Ön dudak uçlarda kalır, ortası şarj kablosu için açık
    let F = [...bas, P(Lf, bh + lipH, 1.5), P(xLipIn, bh + lipH, 1.5), ...son];
    let U = [...bas, ...son];
    const dudak = (h) => [...bas, P(Lf, bh + h, 0), P(xLipIn, bh + h, 0), ...son];
    let xMin = -Lb, xMax = Lf;
    const ayna = (liste) => liste.map((q) => ({ ...q, x: -q.x }));
    const W = Math.max(50, m.telGenislik * 0.8);
    const uc = 8;
    // Yan yatık basılırken üstteki uç dudak havada kalmasın: altında dudak
    // yüksekliği 45° basamaklarla büyür
    const BAS = 6;
    const z2 = W / 2 - uc;
    const araliklar = [[-W / 2 + uc, z2 - lipH]];
    for (let b = 1; b <= BAS; b++) {
      araliklar.push([z2 - lipH + ((b - 1) / BAS) * lipH, z2 - lipH + (b / BAS) * lipH, dudak((b / (BAS + 1)) * lipH)]);
    }
    if (m.telYon < 0) {
      F = ayna(F);
      U = ayna(U);
      araliklar.forEach((a) => { if (a[2]) a[2] = ayna(a[2]); });
      [xMin, xMax] = [-Lf, Lb];
    }
    return { ad: 'Telefon_Standi', F, U, W, uc, araliklar, yMin: 0, yMax: S1.y, xMin, xMax };
  }
  if (tur === 'cep' || tur === 'tepsi' || tur === 'kalemlik') {
    const w = 3;
    const D = tur === 'tepsi' ? 60 : tur === 'kalemlik' ? 40 : m.cepDerinlik;
    const Hc = tur === 'tepsi' ? 14 : tur === 'kalemlik' ? 75 : m.cepYukseklik;
    const Wi = tur === 'tepsi' ? 66 : tur === 'kalemlik' ? 40 : m.cepEn;
    const X = Math.max(n1 / 2 + 4, D / 2 + w);
    const Ht = bh + Hc;
    const bas = [P(-X, 0, 2), ...yuvaAlt(), P(X, 0, 2), P(X, Ht, 1.2), P(X - w, Ht, 0, 'acik1')];
    const son = [P(-X + w, Ht, 0, 'acik2'), P(-X, Ht, 1.2)];
    const F = [...bas, ...son];
    const U = [...bas, P(X - w, bh, 2), P(-X + w, bh, 2), ...son];
    const ad = tur === 'tepsi' ? 'Tepsi' : tur === 'kalemlik' ? 'Masa_Kalemlik' : 'Masa_Ustu_Cep';
    return { ad, F, U, W: Wi + 2 * w, uc: w, yMin: 0, yMax: Ht, xMin: -X, xMax: X };
  }
  if (tur === 'kablo') {
    // Masa üstünde, kenara paralel kablolar: yuvalar yukarı açılır
    const K = m.kabloSayi, d = m.kabloCap;
    const yuvaOrnek = kabloYuvalari([], { x: -1, y: 0 }, { x: 0, y: -1 }, d);
    const p = yuvaOrnek.cap + 2.2;
    const X = Math.max(YUVA.n1 / 2 + 3, (K * p) / 2 + 3);
    const yT = bh + yuvaOrnek.derinlik + 1.5;
    const merk = [];
    for (let k = K - 1; k >= 0; k--) merk.push({ x: -(K * p) / 2 + p * (k + 0.5), y: yT });
    const yuva = kabloYuvalari(merk, { x: -1, y: 0 }, { x: 0, y: -1 }, d);
    const F = [P(-X, 0, 2), ...yuvaAlt(), P(X, 0, 2), P(X, yT, 3), ...yuva.noktalar, P(-X, yT, 3)];
    return { ad: 'Masa_Kablo_Taragi', F, U: null, W: 20, uc: 0, yMin: 0, yMax: yT, xMin: -X, xMax: X };
  }
  return null;
}

/**
 * Geniş pano: kelepçenin raylarına arkasındaki kırlangıç yuvalarla geçen,
 * masa kenarı boyunca uzanan levha. Ön yüzü boydan boya raylı; modüller
 * üzerine yan yana dizilir. Yan yatık basılır (profil tablada).
 */
export const PANO_KALINLIK = SIRT + 1.5;
function panoTanimi(yTop, yBot, W) {
  const tb = PANO_KALINLIK;
  const raylar = [];
  for (let j = 0; j * -RAY.adim - RAY.b1 / 2 - 4 >= yBot; j++) {
    if (j * -RAY.adim + RAY.b1 / 2 + 4 <= yTop) raylar.push(-j * RAY.adim);
  }
  const on = [];
  raylar
    .slice()
    .sort((a, b) => a - b)
    .forEach((yr) => {
      on.push(P(tb, yr - RAY.b0 / 2, 0.5), P(tb + RAY.h, yr - RAY.b1 / 2, 1.5));
      on.push(P(tb + RAY.h, yr + RAY.b1 / 2, 1.5), P(tb, yr + RAY.b0 / 2, 0.5));
    });
  const F = [...arkaKenar(yTop, yBot, 3, true), P(tb, yBot, 3), ...on, P(tb, yTop, 3)];
  return { ad: 'Genis_Pano', F, U: null, W, uc: 0, yMin: yBot, yMax: yTop, xMin: 0, xMax: tb + RAY.h, raylar };
}

/**
 * Modüllerin gövdedeki yeri ve gövdede açılacak raylar. Yan modüller
 * yukarıdan aşağı, her biri bir öncekinin altındaki ilk boş raya.
 * Panel son modülün rayına kadar iner; aradaki boş raylar sonradan
 * modül eklemek için kalır.
 */
export function modulYerlesimi(raw, { t, yJawBot, xJawTip, genislik = 30 }) {
  const m = modulAyarlari(raw);
  // Modüle özel ayar (ör. iki cebin ayrı ölçüsü): genel ayarların üstüne
  const ozelAyar = Array.isArray(raw.Modul_Ayar) ? raw.Modul_Ayar : [];
  const mi = (i) => (ozelAyar[i] && Object.keys(ozelAyar[i]).length ? modulAyarlari({ ...raw, ...ozelAyar[i] }) : m);
  const mUst = raw.Modul_Ust_Ayar && Object.keys(raw.Modul_Ust_Ayar).length
    ? modulAyarlari({ ...raw, ...raw.Modul_Ust_Ayar })
    : m;
  const konumlar = Array.isArray(raw.Modul_Konum) ? raw.Modul_Konum : [];
  const panelVar = m.kurgu !== 'ust';
  const ustVar = m.kurgu !== 'yan';
  const yRay = (k) => t - RAY.ilk - k * RAY.adim;
  const yerlesim = [];

  if (m.kurgu === 'pano') {
    // Tek parça pano: levha kelepçeyle bir bütün, iki ucunda çene ve vida.
    // Duvar organizatöründeki gibi her modül panonun bir yerinde (ray k,
    // ortadan z). Konumu verilmemiş modül alan hesabıyla ilk boş yere
    // yerleşir: önce üst ray soldan sağa, sonra alttaki raylar. Pano
    // tablaya sığdığı sürece (236 × 236 mm) modül eklenebilir.
    const Wc = genislik;
    const ARA = 6; // modüller arası
    const yAltSinir = t - TABLA_EN_COK + 4;
    const kEnCok = Math.floor((t - RAY.ilk - yAltSinir - 10) / RAY.adim);
    const sigmayan = [];
    const yerler = []; // { z0, z1, y0, y1 }
    // Modülün kapladığı alan; kanca ve kulaklığın altı boş kalır
    const alan = (tn, k, zc) => ({
      z0: zc - tn.W / 2,
      z1: zc + tn.W / 2,
      y0: yRay(k) + (tn.yKolAlt !== undefined ? tn.yKolAlt - KANCA_ALT_BOSLUK : tn.yMin),
      y1: yRay(k) + tn.yMax
    });
    const bosMu = (a, yari) =>
      a.z0 >= -yari && a.z1 <= yari && a.y0 >= yAltSinir &&
      !yerler.some((p) => a.z0 < p.z1 + ARA && a.z1 > p.z0 - ARA && a.y0 < p.y1 + 1.5 && a.y1 > p.y0 - 1.5);
    const bosYerBul = (tn) => {
      // Önce panonun seçilen eninde, yoksa tablanın izin verdiği en geniş panoda
      for (const yari of [m.panoEn / 2 - 4, TABLA_EN_COK / 2 - 4]) {
        for (let k = 0; k <= kEnCok; k++) {
          for (let zc = -yari + tn.W / 2; zc <= yari - tn.W / 2 + 1e-6; zc += 2) {
            const a = alan(tn, k, zc);
            if (bosMu(a, yari)) return { k, z: zc, a };
          }
        }
      }
      return null;
    };
    const tanimlar = m.panel.map((tur, i) => {
      const tn = modulTanimi(tur, 'yan', mi(i));
      if (tn) tn.sira = i;
      return tn;
    }).filter(Boolean);
    const yerlesen = [];
    // 1) Kullanıcının taşıdığı modüller (çakışmıyorsa) yerinde kalır
    tanimlar.forEach((tn) => {
      const kon = konumlar[tn.sira];
      if (!kon || !Number.isFinite(kon.z)) return;
      const k = THREE.MathUtils.clamp(Math.round(kon.k || 0), 0, kEnCok);
      const a = alan(tn, k, kon.z);
      if (!bosMu(a, TABLA_EN_COK / 2 - 4)) return;
      yerler.push(a);
      yerlesen.push({ tn, k, z: kon.z });
    });
    // 2) Ötekiler ilk boş yere
    tanimlar.forEach((tn) => {
      if (yerlesen.some((y) => y.tn === tn)) return;
      const yer = bosYerBul(tn);
      if (!yer) { sigmayan.push(tn.sira); return; }
      yerler.push(yer.a);
      yerlesen.push({ tn, k: yer.k, z: yer.z });
    });
    yerlesen.sort((a, b) => a.tn.sira - b.tn.sira);
    const genisMax = yerler.reduce((e, p) => Math.max(e, Math.abs(p.z0), Math.abs(p.z1)), 0);
    const W = Math.min(TABLA_EN_COK, Math.max(m.panoEn, genisMax * 2 + 8, Wc * 2 + 30));
    let enAltP = Math.min(yJawBot - 16, yRay(0) - RAY.adim * 2 - 10);
    yerlesen.forEach(({ tn, k, z }) => {
      yerlesim.push({ tur: m.panel[tn.sira], yer: 'yan', x: t, y: yRay(k), z, k, tanim: tn, sira: tn.sira });
      enAltP = Math.min(enAltP, yRay(k) + tn.yMin - 3);
    });
    const raylar = [];
    for (let k = 0; yRay(k) - RAY.b1 / 2 - 3 >= enAltP; k++) {
      if (yRay(k) + RAY.b1 / 2 <= t - 2) raylar.push(yRay(k));
    }
    // Alt kenar: en alt rayın boynundan 6 mm aşağıda biter, 45° pahlı
    const yPanelBot = Math.min(...raylar) - RAY.b0 / 2 - Math.min(6, t - 2);
    const pano = { W, Wc, zc: [-W / 2 + Wc / 2, W / 2 - Wc / 2] };
    return { ayar: m, panelVar: true, ustVar: false, yPanelBot, raylar, xUst: 0, yerlesim, pano, sigmayan };
  }

  // Panel en alttaki modülün altına kadar iner: modül boydan boya panele
  // yaslanır, sarkmaz. Modüller arasında 1,5 mm.
  //
  // Kulaklık kancasının altı boş kalır: bant ve kulaklıklar sarkar, el
  // girer. Altına modül gelirse en az KANCA_ALT_BOSLUK aşağıdan başlar ve
  // kanca kolu o modüllerin önüne kadar uzar.
  let enAlt = yJawBot - 4;
  const sigmayan = [];
  // Gövdenin profil boyu: üst çene (t) ile panelin altı arası
  const enAltSinir = t - TABLA_EN_COK;
  if (panelVar) {
    const tanimlar = m.panel.map((tur, i) => modulTanimi(tur, 'yan', mi(i)));
    let k = 0;
    let altSinir = Infinity;
    m.panel.forEach((tur, i) => {
      let tn = tanimlar[i];
      if (!tn) return;
      if (tur === 'kulaklik') {
        const alttakiler = tanimlar.slice(i + 1).filter((x) => x && x.ad !== 'Kulaklik_Kancasi');
        const derin = alttakiler.reduce((d, x) => Math.max(d, x.xMax), 0);
        // Kulaklıklar modülün iki yanından sarkar; kol en fazla 70 mm'ye uzar
        const hedef = Math.min(70, derin + 14);
        if (derin > 0 && mi(i).kulKol < hedef) tn = modulTanimi(tur, 'yan', { ...mi(i), kulKol: hedef });
      }
      let kk = k;
      while (yRay(kk) + tn.yMax > altSinir - 1.5) kk++;
      if (Math.min(yRay(kk) + tn.yMin, yRay(kk) - RAY.b1 / 2 - 4) < enAltSinir) { sigmayan.push(i); return; }
      k = kk;
      yerlesim.push({ tur, yer: 'yan', x: t, y: yRay(k), tanim: tn, sira: i });
      altSinir = tn.yKolAlt !== undefined
        ? yRay(k) + tn.yKolAlt - KANCA_ALT_BOSLUK
        : yRay(k) + tn.yMin;
      enAlt = Math.min(enAlt, yRay(k) + tn.yMin, yRay(k) - RAY.b1 / 2 - 4);
      k++;
    });
  }
  const yPanelBot = enAlt;
  const raylar = [];
  if (panelVar) {
    for (let k = 0; yRay(k) - RAY.b1 / 2 - 3 >= yPanelBot; k++) {
      if (yRay(k) + RAY.b1 / 2 <= t - 2) raylar.push(yRay(k));
    }
  }

  const xUst = (xJawTip + t) / 2 - 2;
  if (ustVar && m.ust !== 'bos') {
    const tn = modulTanimi(m.ust, 'ust', mUst);
    if (tn) yerlesim.push({ tur: m.ust, yer: 'ust', x: xUst, y: t + 0, tanim: tn });
  }

  return { ayar: m, panelVar, ustVar, yPanelBot, raylar, xUst, yerlesim, sigmayan };
}

/**
 * Üç katlı profil prizması (uç duvar – orta kat – uç duvar). U yoksa
 * düz prizma. Katlar ortak kenarlardan birleşir: kapalı tek kabuk.
 */
function katmanliPrizma(Fctrl, Uctrl, W, uc, araliklar = null, secenek = {}) {
  let F = tessellateFilletedPolygon(Fctrl);
  let U = Uctrl ? tessellateFilletedPolygon(Uctrl) : null;
  const ters = signedArea2D(F) < 0;
  if (ters) {
    F = F.slice().reverse();
    if (U) U = U.slice().reverse();
  }
  const tris = [];
  const v2 = (p) => new THREE.Vector2(p.x, p.y);

  function kapak(poli, z, artiZ) {
    const kontur = poli.map(v2);
    const yuzler = THREE.ShapeUtils.triangulateShape(kontur, []);
    for (const [ia, ib, ic] of yuzler) {
      const A = kontur[ia], B = kontur[ib], C = kontur[ic];
      const cr = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
      if (Math.abs(cr) < 1e-9) continue;
      const ccw = cr > 0;
      if (ccw === artiZ) pushTri(tris, A.x, A.y, z, B.x, B.y, z, C.x, C.y, z);
      else pushTri(tris, A.x, A.y, z, C.x, C.y, z, B.x, B.y, z);
    }
  }
  // Vida penceresi: o kenarın duvarını dişli yuva yaması kapatır
  const pencere = (a, b) => {
    if (!secenek.vidaPenceresi) return false;
    const c = (a.tag || '') + '>' + (b.tag || '');
    return c === 'bore_top_r>bore_top_l' || c === 'bore_top_l>bore_top_r' ||
      c === 'bore_bot_l>bore_bot_r' || c === 'bore_bot_r>bore_bot_l';
  };
  function duvar(poli, za, zb) {
    for (let i = 0; i < poli.length; i++) {
      const a = poli[i], b = poli[(i + 1) % poli.length];
      if (poli === F && pencere(a, b)) continue;
      pushTri(tris, a.x, a.y, za, b.x, b.y, za, b.x, b.y, zb);
      pushTri(tris, a.x, a.y, za, b.x, b.y, zb, a.x, a.y, zb);
    }
  }

  const z0 = -W / 2, z3 = W / 2;
  if (!U) {
    kapak(F, z0, false);
    kapak(F, z3, true);
    duvar(F, z0, z3);
  } else {
    // Aralıklar: [a, b] (U) ya da [a, b, ctrl] (o aralığa özel profil:
    // 45° basamaklarla daralan çıkıntılar için). Aralık dışı F.
    const tes = (c) => {
      const p = tessellateFilletedPolygon(c);
      return ters ? p.slice().reverse() : p;
    };
    const ara = (araliklar && araliklar.length ? araliklar : [[z0 + uc, z3 - uc]])
      .map(([a, b, c]) => [Math.max(z0 + 0.5, a), Math.min(z3 - 0.5, b), c ? tes(c) : U])
      .filter(([a, b]) => b - a > 0.05)
      .sort((p, q) => p[0] - q[0]);

    // T-birleşimi olmasın: her profile, öteki profillerin kendi kenarına
    // düşen noktaları da eklenir. Komşu katların ortak kenarları böylece
    // aynı alt kenarlara bölünür, ağ kapalı kalır.
    const profiller = [...new Set([F, U, ...ara.map((a) => a[2])].filter(Boolean))];
    const tum = new Map();
    profiller.forEach((pr) => pr.forEach((p) => tum.set(Math.round(p.x * 1e6) + ',' + Math.round(p.y * 1e6), p)));
    const noktalar = [...tum.values()];
    const zengin = new Map();
    profiller.forEach((pr) => {
      const out = [];
      for (let i = 0; i < pr.length; i++) {
        const a = pr[i], b = pr[(i + 1) % pr.length];
        out.push(a);
        const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
        if (L2 < 1e-12) continue;
        const ara2 = [];
        for (const c of noktalar) {
          const tt = ((c.x - a.x) * dx + (c.y - a.y) * dy) / L2;
          if (tt <= 1e-6 || tt >= 1 - 1e-6) continue;
          const px = a.x + tt * dx - c.x, py = a.y + tt * dy - c.y;
          if (px * px + py * py < 1e-10) ara2.push({ tt, p: { x: c.x, y: c.y, tag: null } });
        }
        ara2.sort((u, v) => u.tt - v.tt).forEach((q) => out.push(q.p));
      }
      zengin.set(pr, out);
    });
    F = zengin.get(F);
    U = zengin.get(U);
    ara.forEach((a) => { a[2] = zengin.get(a[2]); });
    kapak(F, z0, false);
    kapak(F, z3, true);
    const katlar = [];
    let zf = z0;
    for (const [a, b, P] of ara) {
      if (a - zf > 1e-6) katlar.push({ za: zf, zb: a, poli: F });
      katlar.push({ za: a, zb: b, poli: P });
      zf = b;
    }
    if (z3 - zf > 1e-6) katlar.push({ za: zf, zb: z3, poli: F });
    katlar.forEach((k) => duvar(k.poli, k.za, k.zb));
    // İki kat arasında profili farklı bölge: iki etiket arasındaki yollar
    const [s, e] = ters ? ['acik2', 'acik1'] : ['acik1', 'acik2'];
    const yol = (liste) => {
      const i0 = liste.findIndex((p) => p.tag === s);
      const i1 = liste.findIndex((p) => p.tag === e);
      const out = [];
      for (let i = i0; ; i = (i + 1) % liste.length) {
        out.push(liste[i]);
        if (i === i1) break;
      }
      return out;
    };
    for (let i = 0; i + 1 < katlar.length; i++) {
      const A = katlar[i].poli, B = katlar[i + 1].poli;
      if (A === B) continue;
      const N = [...yol(A), ...yol(B).slice(1, -1).reverse()];
      // Ortak kenarlarda gidip gelen sivri uçları temizle (A ve B aynı
      // alt kenarı paylaşıyorsa o kısım iki kat arasındaki yüze girmez)
      const ayni = (p, q) => Math.abs(p.x - q.x) < 1e-7 && Math.abs(p.y - q.y) < 1e-7;
      let degisti = true;
      while (degisti && N.length > 2) {
        degisti = false;
        for (let j = 0; j < N.length; j++) {
          const on = N[(j - 1 + N.length) % N.length], ar = N[(j + 1) % N.length];
          if (ayni(on, N[j]) || ayni(on, ar)) { N.splice(j, 1); degisti = true; break; }
        }
      }
      if (N.length < 3) continue;
      // Alttaki kat daha doluysa yüz yukarı bakar, değilse aşağı
      kapak(N, katlar[i].zb, Math.abs(signedArea2D(A)) > Math.abs(signedArea2D(B)));
    }
  }

  if (secenek.sonra) secenek.sonra(tris);
  return finalizeCreasedCADGeometry(tris, 30);
}

/**
 * Tek parça pano gövdesi (Geniş pano kurgusu): masa kenarı boyunca uzanan
 * raylı levha, iki ucunda birer kelepçe çenesi ve dişli vida yuvası.
 * Ortada yalnız levha (U), uçlarda bütün C profil (F).
 */
function buildPanoGovde(dim) {
  const { wallT: t, innerR: r, yJawTop, yJawBot, xJawTip, xBoreLeft, xBoreRight } = dim;
  const M = dim.moduler;
  const { b0, b1, h } = RAY;
  // Ön yüz tablada basılır: en üst rayın üstündeki ve en alttakinin
  // altındaki şerit havada kalmasın diye 45° pahlı. Üst pah yalnız
  // ortada (U); uçlardaki çenelerde profil tam kalır.
  const sirali = M.raylar.slice().sort((a, b) => a - b);
  const yUstRay = sirali[sirali.length - 1];
  const raylar = [];
  sirali.forEach((yr) => {
    const ust = yr === yUstRay;
    raylar.push(P(t, yr - b0 / 2, 0.5), P(t + h, yr - b1 / 2, 1.5), P(t + h, yr + b1 / 2, 1.5), P(t, yr + b0 / 2, ust ? 0 : 0.5, ust ? 'acik1' : null));
  });
  const altBosluk = sirali[0] - b0 / 2 - M.yPanelBot;
  const altPah = Math.min(t - 2, altBosluk);
  const ayirma = yJawBot - Math.max(6, r + 1);
  const panel = [P(0, M.yPanelBot, 2), P(t - altPah, M.yPanelBot, 0), ...raylar];
  const ustPah = Math.min(t - 2, t - (yUstRay + b0 / 2));
  const cene = [
    P(xJawTip, t, 3.6), P(xJawTip, 0, 2.2), P(0, 0, r), P(0, yJawTop, r),
    P(xBoreRight, yJawTop, 0, 'bore_top_r'), P(xBoreLeft, yJawTop, 0, 'bore_top_l'),
    P(xJawTip, yJawTop, 3.2), P(xJawTip, yJawBot, 3.8),
    P(xBoreLeft, yJawBot, 0, 'bore_bot_l'), P(xBoreRight, yJawBot, 0, 'bore_bot_r'),
    P(0, yJawBot, 5)
  ];
  const F = [P(0, ayirma, 0, 'acik2'), ...panel, P(t, t, 3), ...cene];
  const U = [P(0, ayirma, 0, 'acik2'), ...panel, P(t - ustPah, t, 0), P(0, t, 1)];
  const Wb = M.pano.W, Wc = M.pano.Wc;
  return katmanliPrizma(F, U, Wb, Wc, [[-Wb / 2 + Wc, Wb / 2 - Wc]], {
    vidaPenceresi: true,
    sonra: (tris) => {
      M.pano.zc.forEach((zc) => buildFemaleHelicalBorePatch(dim, tris, zc, Wc / 2));
    }
  });
}

/** Yerleşimdeki bir modülün ağı (yerel eksenlerde) */
export function buildModul(yerlesimOgesi) {
  const tn = yerlesimOgesi.tanim;
  const geom = katmanliPrizma(tn.F, tn.U, tn.W, tn.uc, tn.araliklar || null);
  geom.userData = { ad: tn.ad, yer: yerlesimOgesi.yer, W: tn.W, xMin: tn.xMin, xMax: tn.xMax, yMin: tn.yMin, yMax: tn.yMax };
  return geom;
}

export function computeMeshMetrology(geometry) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  const pos = nonIndexed.attributes.position;
  let volumeMm3 = 0;
  let areaMm2 = 0;

  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const p3 = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 3) {
    p1.fromBufferAttribute(pos, i);
    p2.fromBufferAttribute(pos, i + 1);
    p3.fromBufferAttribute(pos, i + 2);

    volumeMm3 += p1.dot(cross.crossVectors(p2, p3)) / 6.0;
    ab.subVectors(p2, p1);
    ac.subVectors(p3, p1);
    areaMm2 += cross.crossVectors(ab, ac).length() * 0.5;
  }

  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const size = new THREE.Vector3();
  bb.getSize(size);

  if (nonIndexed !== geometry) nonIndexed.dispose();

  return {
    volumeMm3: Math.abs(volumeMm3),
    volCm3: Math.abs(volumeMm3) / 1000.0,
    areaMm2,
    areaCm2: areaMm2 / 100.0,
    triangleCount: pos.count / 3,
    bbox: { x: size.x, y: size.y, z: size.z }
  };
}

/**
 * Computes structural load capacity (Upper Cradle + Lower J-Hook, Flat vs Upright delamination),
 * R6 stress concentration Kt, 60° thread clamping capacity, and TL cost breakdown.
 */
export function computeStructuralAndCostMetrics(rawParams, partMetrology) {
  const dim = deriveClampDimensions(rawParams);
  const matKey = rawParams.Malzeme && MATERIALS[rawParams.Malzeme] ? rawParams.Malzeme : 'petg';
  const mat = MATERIALS[matKey];

  const infillPct = THREE.MathUtils.clamp(Number(rawParams.Doluluk_Orani_pct) || 40, 15, 100);
  const perimeters = THREE.MathUtils.clamp(Number(rawParams.Duvar_Sayisi) || 4, 2, 8);
  const filamentPriceTL = Math.max(50, Number(rawParams.Filament_Kg_Fiyati_TL) || mat.defaultPriceTL);

  const kt = 1.0 + 0.54 * Math.pow(dim.wallT / Math.max(0.5, dim.innerR), 0.62);
  const ktSharp = 1.0 + 0.54 * Math.pow(dim.wallT / 1.0, 0.62);
  const stressReductionPct = ((ktSharp - kt) / ktSharp) * 100;

  const sectionModulusMm3 = (dim.width * dim.wallT * dim.wallT) / 6.0;
  const shellThicknessMm = perimeters * 0.42;
  const shellRatio = Math.min(0.95, (2 * shellThicknessMm) / dim.wallT);
  const printEfficiency = isMetalReference(matKey)
    ? 1.0
    : Math.min(0.98, shellRatio + (1 - shellRatio) * (infillPct / 100) * 0.85);

  // Structural reinforcement bonus for Dual J-Hook / Aero-Truss closed-web geometries
  const archBonus =
    dim.styleKey === 'kafes_truss_cift' ? 1.18 :
    dim.styleKey === 'cift_katli_j_kanca' ? 1.12 :
    dim.styleKey === 'derin_j_kanca' ? 1.24 : 1.04;

  const momentArmMm = dim.wallT * 0.5 + dim.armLen * 0.64;
  const safetyFactor = 2.5;

  const yieldLoadFlatN = (mat.yieldMPa * printEfficiency * sectionModulusMm3 * archBonus) / (kt * momentArmMm);
  const safeLoadFlatN = yieldLoadFlatN / safetyFactor;
  const safeLoadFlatKg = safeLoadFlatN / 9.81;
  const yieldLoadFlatKg = yieldLoadFlatN / 9.81;

  // Dedicated Lower J-Hook Bag/Equipment Safe Capacity (closer centroid to spine!)
  const jHookSafeKg = dim.hasLowerJ ? safeLoadFlatKg * 1.32 : safeLoadFlatKg;

  const safeLoadUprightN = safeLoadFlatN * mat.zLayerFactor;
  const safeLoadUprightKg = safeLoadUprightN / 9.81;
  const orientationGainPct = ((safeLoadFlatN - safeLoadUprightN) / Math.max(1e-6, safeLoadUprightN)) * 100;

  const inertiaMm4 = (dim.width * Math.pow(dim.wallT, 3)) / 12.0;
  const modulusMPa = mat.modulusGPa * 1000.0 * printEfficiency;
  const tipDeflectionMm = (safeLoadFlatN * Math.pow(dim.armLen, 3)) / (3.0 * modulusMPa * inertiaMm4 * archBonus);

  const coreAreaMm2 = Math.PI * dim.maleMinorR * dim.maleMinorR;
  const clearanceEngagementFactor = THREE.MathUtils.clamp(
    1.0 - (dim.clearance / Math.max(0.8, dim.radialDepth)) * 0.45,
    0.45,
    0.95
  );
  const shearAreaMm2 = Math.PI * dim.pitchDiameter * dim.nutHeight * 0.52 * clearanceEngagementFactor;
  const screwCoreAllowN = (coreAreaMm2 * mat.yieldMPa * 0.55) / safetyFactor;
  const threadShearAllowN = (shearAreaMm2 * mat.yieldMPa * 0.38) / safetyFactor;
  const maxClampingForceN = Math.min(screwCoreAllowN, threadShearAllowN);

  function calcPartPrintStats(metro, minInfillOverride = null) {
    const effInfill = isMetalReference(matKey)
      ? 1.0
      : Math.max(minInfillOverride || 0, infillPct / 100);

    const shellVolCm3 = Math.min(metro.volCm3 * 0.88, metro.areaCm2 * (shellThicknessMm / 10.0) * 0.72);
    const interiorVolCm3 = Math.max(0, metro.volCm3 - shellVolCm3);
    const printedVolCm3 = isMetalReference(matKey)
      ? metro.volCm3
      : shellVolCm3 + interiorVolCm3 * effInfill;

    const solidMassG = metro.volCm3 * mat.density;
    const printedMassG = printedVolCm3 * mat.density;
    const printMinutes = Math.round((printedVolCm3 * 1000.0) / (9.5 * 60.0) + 6);
    const materialCostTL = (printedMassG / 1000.0) * filamentPriceTL;
    const machineCostTL = (printMinutes / 60.0) * 14.0;
    const totalCostTL = materialCostTL + machineCostTL;

    return {
      ...metro,
      solidMassG,
      printedMassG,
      printMinutes,
      materialCostTL,
      machineCostTL,
      totalCostTL
    };
  }

  const bodyStats = calcPartPrintStats(partMetrology.body);
  const screwStats = calcPartPrintStats(partMetrology.screw, 0.55);
  const padStats = calcPartPrintStats(partMetrology.pad, 0.45);
  const modulStats = (partMetrology.moduller || []).map((mt) => calcPartPrintStats(mt));
  const modulTop = (k) => modulStats.reduce((t, x) => t + x[k], 0);

  const totalStats = {
    volCm3: bodyStats.volCm3 + screwStats.volCm3 + padStats.volCm3 + modulTop('volCm3'),
    areaCm2: bodyStats.areaCm2 + screwStats.areaCm2 + padStats.areaCm2 + modulTop('areaCm2'),
    triangleCount: bodyStats.triangleCount + screwStats.triangleCount + padStats.triangleCount + modulTop('triangleCount'),
    solidMassG: bodyStats.solidMassG + screwStats.solidMassG + padStats.solidMassG + modulTop('solidMassG'),
    printedMassG: bodyStats.printedMassG + screwStats.printedMassG + padStats.printedMassG + modulTop('printedMassG'),
    printMinutes: bodyStats.printMinutes + screwStats.printMinutes + padStats.printMinutes + modulTop('printMinutes'),
    materialCostTL: bodyStats.materialCostTL + screwStats.materialCostTL + padStats.materialCostTL + modulTop('materialCostTL'),
    machineCostTL: bodyStats.machineCostTL + screwStats.machineCostTL + padStats.machineCostTL + modulTop('machineCostTL'),
    totalCostTL: bodyStats.totalCostTL + screwStats.totalCostTL + padStats.totalCostTL + modulTop('totalCostTL')
  };

  return {
    dim,
    styleInfo: DESIGN_STYLES[dim.styleKey],
    material: mat,
    infillPct,
    perimeters,
    filamentPriceTL,
    safetyFactor,
    kt,
    ktSharp,
    stressReductionPct,
    sectionModulusMm3,
    momentArmMm,
    safeLoadFlatN,
    safeLoadFlatKg,
    jHookSafeKg,
    yieldLoadFlatN,
    yieldLoadFlatKg,
    safeLoadUprightN,
    safeLoadUprightKg,
    orientationGainPct,
    tipDeflectionMm,
    maxClampingForceN,
    engagedThreadTurns: dim.nutHeight / dim.pitch,
    parts: {
      body: bodyStats,
      screw: screwStats,
      pad: padStats,
      moduller: modulStats,
      total: totalStats
    }
  };
}

function isMetalReference(matKey) {
  return matKey === 'alu6061' || matKey === 'ss304';
}
