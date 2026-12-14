/**
 * High-Resolution Photographic Lithophane Pre-Press & Optical Linearization Engine
 * - Loads real continuous-tone master photographs from ./assets/photos/*.jpg (with canvas fallback)
 * - Applies Unsharp Mask (USM) pre-compensation for PLA subsurface lateral light scatter (~0.35mm PSF)
 * - Applies calibrated Beer-Lambert / perceptual tonal curve & wrap framing modes
 */

export const PRESET_SPECIMENS = [
  {
    id: 'galata_bosphorus',
    label: '01 · Galata Kulesi & Boğaz Vapuru (Leica S/B Fotoğraf)',
    url: './assets/photos/galata_bosphorus.jpg'
  },
  {
    id: 'rembrandt_portrait',
    label: '02 · Stüdyo Rembrandt Portre (Yüksek Detay Fotoğraf)',
    url: './assets/photos/rembrandt_portrait.jpg'
  },
  {
    id: 'kackar_alpine',
    label: '03 · Kaçkar Zirveleri & Ayna Göl (Ansel Adams Tonlama)',
    url: './assets/photos/kackar_alpine.jpg'
  },
  {
    id: 'marble_botanical',
    label: '04 · Osmanlı Mermer Rumi & Lotus Rölyefi (Makro)',
    url: './assets/photos/marble_botanical.jpg'
  },
  {
    id: 'ay_yuzeyi',
    label: '05 · Ay yüzeyi',
    uret: () => ayYuzeyiCanvas()
  }
];

const imageCache = new Map();

/**
 * Ay yüzeyi dokusu (tekrarlanabilir rastgele): koyu denizler + çok ölçekli kraterler.
 * Yatayda dikişsiz (360° sarım için), litofanda koyu = kalın.
 * Tuval ızgara oranında (3:2) üretilir ve tam sarılır; küre yüzeyi fiziksel olarak
 * ~4.2:1 olduğundan şekiller yatayda sx kadar sıkıştırılarak çizilir (yuvarlak görünsün).
 */
export function ayYuzeyiCanvas(w = 1440, h = 960, sx = 0.354) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let seed = 20261214;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  // Yatay dikişsiz çizim: kenara taşan şekil öbür kenara da çizilir.
  // ciz(): yerel koordinatta (0,0) merkezli çizer; yatay sıkıştırma burada uygulanır.
  const sarili = (x, y, r, ciz) => {
    const kopya = [x];
    if (x - r * sx < 0) kopya.push(x + w);
    if (x + r * sx > w) kopya.push(x - w);
    for (const cx of kopya) {
      ctx.save();
      ctx.translate(cx, y);
      ctx.scale(sx, 1);
      ciz();
      ctx.restore();
    }
  };

  ctx.fillStyle = 'rgb(158,158,158)';
  ctx.fillRect(0, 0, w, h);

  // Denizler (maria): her biri birkaç yumuşak koyu lekenin kümesi (düzensiz kenar)
  let mx = 0, my = 0, R0 = 0;
  for (let i = 0; i < 44; i++) {
    const kume = Math.floor(i / 4);
    if (i % 4 === 0) {
      mx = rnd() * w;
      my = h * (0.25 + rnd() * 0.5);
      R0 = h * (0.1 + rnd() * 0.14);
    }
    const x = (mx + (rnd() - 0.5) * R0 * 1.6 * sx + w) % w;
    const y = my + (rnd() - 0.5) * R0 * 1.2;
    const r = R0 * (0.45 + rnd() * 0.45);
    const koyu = (0.3 + rnd() * 0.25) * (kume % 3 === 0 ? 1.2 : 1);
    const en = 1.1 + rnd() * 0.5;
    const aci = rnd() * Math.PI;
    sarili(x, y, r * en, () => {
      const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      g.addColorStop(0, `rgba(48,48,48,${koyu})`);
      g.addColorStop(0.7, `rgba(48,48,48,${koyu * 0.6})`);
      g.addColorStop(1, 'rgba(48,48,48,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * en, r, aci, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // İnce yüzey dokusu (regolit)
  for (let i = 0; i < 26000; i++) {
    const v = rnd() < 0.5 ? 0 : 255;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.04 + rnd() * 0.05})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }

  // Kraterler: sol üstten ışık alır gibi — iç duvarın bir yanı gölgeli, öbür yanı parlak;
  // dışta hafif açık fırlatma halesi. Çoğu küçük, birkaçı büyük.
  const krater = (r, k) => {
    const hale = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 1.6);
    hale.addColorStop(0, `rgba(255,255,255,${0.24 * k})`);
    hale.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hale;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    const ic = ctx.createLinearGradient(-r * 0.75, -r * 0.75, r * 0.75, r * 0.75);
    ic.addColorStop(0, `rgba(18,18,18,${0.75 * k})`);
    ic.addColorStop(0.45, `rgba(40,40,40,${0.32 * k})`);
    ic.addColorStop(0.8, `rgba(255,255,255,${0.12 * k})`);
    ic.addColorStop(1, `rgba(255,255,255,${0.55 * k})`);
    ctx.fillStyle = ic;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  };
  for (let i = 0; i < 1100; i++) {
    const buyuk = i < 70;
    const r = buyuk ? 10 + Math.pow(rnd(), 1.6) * h * 0.06 : 2 + Math.pow(rnd(), 2.5) * 12;
    const x = rnd() * w;
    const y = h * 0.04 + rnd() * h * 0.92;
    const k = buyuk ? 0.7 + rnd() * 0.3 : 0.35 + rnd() * 0.45;
    sarili(x, y, r * 1.6, () => krater(r, k));
  }
  return canvas;
}

/** Türkçe büyük harf ve boşluk temizliği */
function buyukHarf(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().toLocaleUpperCase('tr');
}

/**
 * Alt yazı + tarih bandı: ışıkta parlayan ince bant, üstünde koyu (kalın) harfler.
 * Fiziksel ölçüde (mm) çizilir, sonra ızgara çözünürlüğüne indirilir.
 * Dönen: { satirSayisi, lum: Float32Array(cols × satirSayisi), üstten alta }
 */
function yaziBandiCiz(b, cols) {
  const s1 = buyukHarf(b.satir1);
  const s2 = buyukHarf(b.satir2);
  if (!s1 && !s2) return null;
  const iki = !!(s1 && s2);
  const ust = iki ? s1 : (s1 || s2);
  const aile = '"Space Grotesk", "Plus Jakarta Sans", Arial, sans-serif';
  const genMm = cols * b.mmSutun;
  const enFazlaMm = Math.min(genMm * 0.92, b.enFazlaGenMm || genMm);

  // 2B yerleşim: boyut (b.olcek) ve yatay kayma (b.kaymaMm). Varsayılan 1 / 0 eski bandın aynısı.
  const olc = olcuTuvali();
  olc.font = `700 100px ${aile}`;
  const capOlc = Math.max(0.55, Math.min(0.85, (olc.measureText('H').actualBoundingBoxAscent || 70) / 100));
  const birim = (m) => olc.measureText(m).width / 100 / capOlc; // genişlik (mm) / harf boyu (mm)
  const satirlar = iki ? [[ust, 7.0], [s2, 4.6]] : [[ust, 8.0]];
  let olcek = Math.max(0.6, Math.min(1.4, b.olcek ?? 1));
  // Büyütme en geniş satır bandın en fazla genişliğine değince durur
  if (olcek > 1) olcek = Math.min(olcek, Math.max(1, Math.min(...satirlar.map(([m, h]) => enFazlaMm / Math.max(1e-6, birim(m) * h)))));
  const harf1 = satirlar[0][1] * olcek;
  const harf2 = 4.6 * olcek;
  const araMm = 1.8 * olcek;
  const cizgiMm = 0.9;
  const bosMm = 1.6;
  const altPayMm = 3.0; // alt çerçeve geçişinde kalır
  const bandMm = cizgiMm + bosMm + harf1 + (iki ? araMm + harf2 : 0) + bosMm + altPayMm;
  const metinW = Math.max(...satirlar.map(([m, h]) => Math.min(enFazlaMm, birim(m) * h * olcek)));
  const sinir = Math.max(0, Math.max(enFazlaMm, b.sinirGenMm || 0) / 2 - metinW / 2);
  const kaymaMm = Math.max(-sinir, Math.min(sinir, b.kaymaMm || 0));

  const pxMm = 10;
  const W = Math.max(16, Math.round(genMm * pxMm));
  const H = Math.max(8, Math.round(bandMm * pxMm));
  const tuval = document.createElement('canvas');
  tuval.width = W;
  tuval.height = H;
  const ctx = tuval.getContext('2d', { willReadFrequently: true });

  const acik = 'rgb(230,230,230)';
  ctx.fillStyle = acik;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, Math.round(cizgiMm * pxMm));
  ctx.fillRect(0, H - Math.round(altPayMm * pxMm), W, Math.round(altPayMm * pxMm));

  ctx.font = `700 100px ${aile}`;
  const capOran = Math.max(0.55, Math.min(0.85, (ctx.measureText('H').actualBoundingBoxAscent || 70) / 100));
  const enFazla = enFazlaMm * pxMm;
  const merkezX = Math.round((b.merkezU ?? 0.5) * W + kaymaMm * pxMm);

  const yaz = (metin, harfMm, tabanY) => {
    let px = (harfMm * pxMm) / capOran;
    ctx.font = `700 ${px}px ${aile}`;
    const gen = ctx.measureText(metin).width;
    if (gen > enFazla) {
      px *= enFazla / gen;
      ctx.font = `700 ${px}px ${aile}`;
    }
    ctx.fillText(metin, merkezX, tabanY);
  };
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const taban1 = (cizgiMm + bosMm + harf1) * pxMm;
  yaz(ust, harf1, taban1);
  if (iki) yaz(s2, harf2, taban1 + (araMm + harf2) * pxMm);

  const satirSayisi = Math.max(4, Math.round(bandMm / b.mmSatir));
  const kucuk = document.createElement('canvas');
  kucuk.width = cols;
  kucuk.height = satirSayisi;
  const kctx = kucuk.getContext('2d', { willReadFrequently: true });
  kctx.imageSmoothingEnabled = true;
  kctx.imageSmoothingQuality = 'high';
  kctx.drawImage(tuval, 0, 0, cols, satirSayisi);
  const veri = kctx.getImageData(0, 0, cols, satirSayisi).data;
  const lum = new Float32Array(cols * satirSayisi);
  for (let i = 0; i < lum.length; i++) lum[i] = veri[i * 4] / 255;
  const yer = { olcek, kaymaMm, metinW, metinH: harf1 + (iki ? araMm + harf2 : 0), ustMm: cizgiMm + bosMm, mmSutun: b.mmSutun };
  return { satirSayisi, lum, yer };
}

let _olcuTuvali = null;
function olcuTuvali() {
  if (!_olcuTuvali) _olcuTuvali = document.createElement('canvas').getContext('2d');
  return _olcuTuvali;
}

/**
 * Fallback procedural canvas only if local asset fetch fails (e.g., opened via raw file://).
 */
export function renderFallbackCanvas(width = 960, height = 640) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const grad = ctx.createRadialGradient(width * 0.5, height * 0.42, 20, width * 0.5, height * 0.5, width * 0.6);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.5, '#7c7f87');
  grad.addColorStop(1, '#121316');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  return canvas;
}

/**
 * Loads one of the real photographic preset assets from ./assets/photos/*.jpg into a high-res canvas.
 */
export async function loadPresetPhotoCanvas(presetId = 'galata_bosphorus', maxDim = 1440) {
  if (imageCache.has(presetId)) {
    return imageCache.get(presetId);
  }

  const entry = PRESET_SPECIMENS.find((p) => p.id === presetId) || PRESET_SPECIMENS[0];

  if (entry.uret) {
    const canvas = entry.uret();
    const result = { canvas, width: canvas.width, height: canvas.height, name: entry.label };
    imageCache.set(presetId, result);
    return result;
  }

  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Asset load failed: ${entry.url}`));
      el.src = entry.url;
    });

    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (w > maxDim || h > maxDim) {
      const s = maxDim / Math.max(w, h);
      w = Math.round(w * s);
      h = Math.round(h * s);
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    const result = { canvas, width: w, height: h, name: entry.label };
    imageCache.set(presetId, result);
    return result;
  } catch {
    const canvas = renderFallbackCanvas(960, 640);
    return { canvas, width: 960, height: 640, name: entry.label };
  }
}

/**
 * Loads a user-uploaded image File into a high-resolution Canvas (up to 1600px).
 */
export function loadImageFileToCanvas(file, maxDim = 1600) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > maxDim || h > maxDim) {
        const scale = maxDim / Math.max(w, h);
        w = Math.max(64, Math.round(w * scale));
        h = Math.max(64, Math.round(h * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve({
        canvas,
        width: w,
        height: h,
        name: file.name
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Görsel okunamadı. Lütfen geçerli bir PNG/JPG/WEBP dosyası seçin.'));
    };
    img.src = url;
  });
}

/**
 * Separable 3-tap [1, 2, 1]/4 Gaussian blur helper on Float32Array.
 */
function gaussianBlurPass(src, dst, tmp, cols, rows, wrapHorizontal) {
  for (let r = 0; r < rows; r++) {
    const rowOff = r * cols;
    for (let c = 0; c < cols; c++) {
      const cPrev = wrapHorizontal ? (c - 1 + cols) % cols : Math.max(0, c - 1);
      const cNext = wrapHorizontal ? (c + 1) % cols : Math.min(cols - 1, c + 1);
      tmp[rowOff + c] = 0.25 * src[rowOff + cPrev] + 0.5 * src[rowOff + c] + 0.25 * src[rowOff + cNext];
    }
  }
  for (let r = 0; r < rows; r++) {
    const rPrev = Math.max(0, r - 1) * cols;
    const rCurr = r * cols;
    const rNext = Math.min(rows - 1, r + 1) * cols;
    for (let c = 0; c < cols; c++) {
      dst[rCurr + c] = 0.25 * tmp[rPrev + c] + 0.5 * tmp[rCurr + c] + 0.25 * tmp[rNext + c];
    }
  }
}

/**
 * Builds high-resolution DFM-calibrated luminance map [cols x rows] in [0..1]:
 *  - Supports wrapMode:
 *      'framed_window' -> Preserves photo aspect ratio on front 230° window + architectural fluted rear panel (zero distortion!)
 *      'dual_gallery'  -> Places 2 crisp aspect-matched panels (Front 0° & Rear 180°) separated by mullions
 *      'full_360'      -> Continuous 360° panoramic wrap with cosine seam feathering
 *  - Applies Unsharp Mask (USM) micro-detail pre-sharpening to counteract PLA subsurface blur
 *  - Applies Beer-Lambert optical midtone curve so shadows/midtones don't plug up in print
 */
export function buildLuminanceGrid(sourceCanvas, options = {}) {
  const {
    cols = 360,
    rows = 240,
    contrast = 1.12,
    sharpenAmount = 0.55,
    smoothingPasses = 1,
    invert = false,
    wrapHorizontal = false,
    wrapMode = 'full_360',
    targetAspect = cols / rows,
    previewCanvas = null,
    yaziBandi = null,
    kirp = null // 2B yerleşim: { zoom, xMm, yMm, mmSutun, mmSatir }; yoksa eski ortalanmış kırpma
  } = options;

  // Alt yazı bandı ızgaranın en alt satırlarını alır; fotoğraf üstte kalan alana sığar
  const bant = yaziBandi ? yaziBandiCiz(yaziBandi, cols) : null;
  const bantSatir = bant ? Math.min(Math.floor(rows * 0.4), bant.satirSayisi) : 0;
  const pRows = rows - bantSatir;

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  const sctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';

  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;
  const srcAspect = srcW / srcH;

  // 2B yerleşim: kaplama kırpmasına yakınlaştırma ve kaydırma (mm). Kaydırma,
  // fotoğraf pencereyi hep dolduracak kadar sınırlanır; etkin değer fotoYer'e yazılır.
  let fotoYer = null;
  const kirpUygula = (sx, sy, sw, sh, dx, dy, dw, dh, kaydet) => {
    if (!kirp) return [sx, sy, sw, sh];
    const z = Math.max(1, Math.min(3, kirp.zoom || 1));
    const sw2 = sw / z, sh2 = sh / z;
    const wMm = dw * kirp.mmSutun, hMm = dh * kirp.mmSatir;
    const imgW = (srcW * wMm) / sw2, imgH = (srcH * hMm) / sh2;
    const limX = Math.max(0, (imgW - wMm) / 2), limY = Math.max(0, (imgH - hMm) / 2);
    const xMm = Math.max(-limX, Math.min(limX, kirp.xMm || 0));
    const yMm = Math.max(-limY, Math.min(limY, kirp.yMm || 0));
    if (kaydet) fotoYer = { zoom: z, xMm, yMm, wMm, hMm, imgW, imgH, dx, dy, dw, dh };
    if (z === 1 && xMm === 0 && yMm === 0) return [sx, sy, sw, sh];
    const cx = srcW / 2 - (xMm * sw2) / wMm, cy = srcH / 2 + (yMm * sh2) / hMm;
    return [cx - sw2 / 2, cy - sh2 / 2, sw2, sh2];
  };

  // Helper to draw cover-fitted image into a sub-rectangle [dx, dy, dw, dh]
  const drawCoverRect = (dx, dy, dw, dh) => {
    const boxAspect = dw / Math.max(1, dh);
    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (Math.abs(srcAspect - boxAspect) > 0.02) {
      if (srcAspect > boxAspect) {
        sw = srcH * boxAspect;
        sx = (srcW - sw) * 0.5;
      } else {
        sh = srcW / boxAspect;
        sy = (srcH - sh) * 0.5;
      }
    }
    [sx, sy, sw, sh] = kirpUygula(sx, sy, sw, sh, dx, dy, dw, dh, true);
    sctx.drawImage(sourceCanvas, sx, sy, sw, sh, dx, dy, dw, dh);
  };

  if (bantSatir > 0) {
    sctx.fillStyle = '#808080';
    sctx.fillRect(0, pRows, cols, bantSatir);
  }

  if (!wrapHorizontal || wrapMode === 'full_360') {
    drawCoverRect(0, 0, cols, pRows);
  } else if (wrapMode === 'dual_gallery') {
    // Two symmetric 180° panels (centered at Front col=cols/2 and Rear col=0/cols) separated by crisp dark architectural mullions
    sctx.fillStyle = '#18181b';
    sctx.fillRect(0, 0, cols, pRows);
    const mullionPx = Math.max(4, Math.round(cols * 0.022));
    const panelW = Math.floor((cols - mullionPx * 2) * 0.5);

    // Front panel centered at cols * 0.5
    const frontX = Math.round(cols * 0.5 - panelW * 0.5);
    drawCoverRect(frontX, 0, panelW, pRows);

    // Rear panel split seamlessly across seam col=0 / col=cols
    const offPanel = document.createElement('canvas');
    offPanel.width = panelW;
    offPanel.height = pRows;
    const octx = offPanel.getContext('2d');
    const boxAspect = panelW / pRows;
    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (srcAspect > boxAspect) {
      sw = srcH * boxAspect;
      sx = (srcW - sw) * 0.5;
    } else {
      sh = srcW / boxAspect;
      sy = (srcH - sh) * 0.5;
    }
    [sx, sy, sw, sh] = kirpUygula(sx, sy, sw, sh, 0, 0, panelW, pRows, false);
    octx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, panelW, pRows);

    const halfP = Math.floor(panelW * 0.5);
    // Right half of rear panel -> left edge of canvas (cols 0 .. halfP)
    sctx.drawImage(offPanel, halfP, 0, panelW - halfP, pRows, 0, 0, panelW - halfP, pRows);
    // Left half of rear panel -> right edge of canvas (cols - halfP .. cols)
    sctx.drawImage(offPanel, 0, 0, halfP, pRows, cols - halfP, 0, halfP, pRows);
  } else {
    // 'framed_window': True-aspect front panoramic window (~66% of circumference) + architectural fluted rear column
    sctx.fillStyle = '#1f2024';
    sctx.fillRect(0, 0, cols, pRows);

    // Bant fotoğrafın fiziksel yüksekliğini kısaltır: pencere genişliği de aynı oranda daralır
    const winW = Math.min(Math.round(cols * 0.72), Math.max(Math.round(cols * 0.48), Math.round(srcAspect * (cols / targetAspect) * (pRows / rows))));
    const winX = Math.round((cols - winW) * 0.5);

    // Subtle vertical architectural flutes on rear dark column (gives gorgeous structural ribs & warm pinstriped glow!)
    for (let x = 0; x < cols; x++) {
      if (x >= winX - 4 && x <= winX + winW + 4) continue;
      const flute = 0.22 + 0.14 * Math.cos((x / cols) * Math.PI * 2 * 36);
      const g = Math.round(flute * 255);
      sctx.fillStyle = `rgb(${g},${g},${g})`;
      sctx.fillRect(x, 0, 1, pRows);
    }
    // Crisp dark frame pilaster on either side of photo window
    sctx.fillStyle = '#121316';
    sctx.fillRect(winX - 5, 0, winW + 10, pRows);
    drawCoverRect(winX, 0, winW, pRows);
  }

  const imgData = sctx.getImageData(0, 0, cols, rows).data;
  const rawLum = new Float32Array(cols * rows);

  // 1) Extract perceptual luminance + optical Beer-Lambert midtone compensation
  let pMin = 1.0, pMax = 0.0;
  for (let r = 0; r < rows; r++) {
    const imgRow = rows - 1 - r;
    for (let c = 0; c < cols; c++) {
      const idx = (imgRow * cols + c) * 4;
      const red = imgData[idx] / 255;
      const green = imgData[idx + 1] / 255;
      const blue = imgData[idx + 2] / 255;
      const alpha = imgData[idx + 3] / 255;

      let y = (0.2126 * red + 0.7152 * green + 0.0722 * blue) * alpha + (1 - alpha);
      if (invert) y = 1.0 - y;
      rawLum[r * cols + c] = y;
      if (y < pMin) pMin = y;
      if (y > pMax) pMax = y;
    }
  }

  // Auto dynamic-range stretch (soft 1%–99% normalization so dull uploads still achieve crisp 0.8–3.2mm relief)
  const dynSpan = Math.max(0.25, pMax - pMin);
  for (let i = 0; i < rawLum.length; i++) {
    let y = (rawLum[i] - pMin * 0.65) / Math.min(1.0, dynSpan + pMin * 0.35);
    y = Math.max(0, Math.min(1, y));
    // Contrast S-curve + slight gamma lift (0.90) to open up midtone PLA transmission
    y = Math.pow(y, 0.90);
    y = (y - 0.5) * contrast + 0.5;
    rawLum[i] = Math.max(0, Math.min(1, y));
  }

  // 2) Unsharp Mask (USM) micro-detail booster before DFM nozzle smoothing
  const blurred = new Float32Array(cols * rows);
  const tmp = new Float32Array(cols * rows);
  gaussianBlurPass(rawLum, blurred, tmp, cols, rows, wrapHorizontal);
  gaussianBlurPass(blurred, blurred, tmp, cols, rows, wrapHorizontal);

  const lum = new Float32Array(cols * rows);
  for (let i = 0; i < rawLum.length; i++) {
    const detail = rawLum[i] - blurred[i];
    lum[i] = Math.max(0, Math.min(1, rawLum[i] + detail * sharpenAmount));
  }

  // 3) Controlled sub-nozzle anti-aliasing smoothing pass (eliminates single-pixel spikes while keeping USM edges crisp)
  const passCount = Math.max(0, Math.min(3, Math.round(smoothingPasses)));
  for (let p = 0; p < passCount; p++) {
    gaussianBlurPass(lum, lum, tmp, cols, rows, wrapHorizontal);
  }

  // 4) Cosine seam feathering on full_360 wrap so 0°/360° back seam has zero step discontinuity
  if (wrapHorizontal && wrapMode === 'full_360' && cols >= 24) {
    const blendSpan = 6;
    for (let r = 0; r < rows; r++) {
      const rowOff = r * cols;
      const seamAvg = 0.5 * (lum[rowOff] + lum[rowOff + cols - 1]);
      for (let k = 0; k < blendSpan; k++) {
        const w = 0.5 * (1 + Math.cos((k / blendSpan) * Math.PI));
        lum[rowOff + k] = lum[rowOff + k] * (1 - 0.5 * w) + seamAvg * (0.5 * w);
        lum[rowOff + cols - 1 - k] = lum[rowOff + cols - 1 - k] * (1 - 0.5 * w) + seamAvg * (0.5 * w);
      }
    }
  }

  // 5) Alt yazı bandı: ızgaranın alt satırlarına doğrudan yazılır (negatif/kontrast etkilemez)
  if (bantSatir > 0) {
    const kayma = bant.satirSayisi - bantSatir;
    for (let r = 0; r < bantSatir; r++) {
      const y = kayma + (bantSatir - 1 - r);
      for (let c = 0; c < cols; c++) {
        lum[r * cols + c] = bant.lum[y * cols + c];
      }
    }
  }

  let minLum = 1, maxLum = 0, sumLum = 0;
  for (let i = 0; i < lum.length; i++) {
    const v = lum[i];
    if (v < minLum) minLum = v;
    if (v > maxLum) maxLum = v;
    sumLum += v;
  }

  if (previewCanvas) {
    const pctx = previewCanvas.getContext('2d');
    const pw = previewCanvas.width;
    const ph = previewCanvas.height;
    const outImg = pctx.createImageData(cols, rows);
    for (let r = 0; r < rows; r++) {
      const imgRow = rows - 1 - r;
      for (let c = 0; c < cols; c++) {
        const v = lum[r * cols + c];
        const idx = (imgRow * cols + c) * 4;
        outImg.data[idx] = Math.round(20 + v * 235);
        outImg.data[idx + 1] = Math.round(18 + v * 222);
        outImg.data[idx + 2] = Math.round(15 + v * 198);
        outImg.data[idx + 3] = 255;
      }
    }
    const off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    off.getContext('2d').putImageData(outImg, 0, 0);
    pctx.clearRect(0, 0, pw, ph);
    pctx.drawImage(off, 0, 0, pw, ph);
  }

  return {
    luminance: lum,
    cols,
    rows,
    minLum,
    maxLum,
    meanLum: sumLum / lum.length,
    bantSatir,
    // 2B yerleşim düzenleyicisi için: fotoğrafın ve alt yazının etkin yeri
    yer: { foto: fotoYer, bant: bant ? bant.yer : null, pRows }
  };
}
