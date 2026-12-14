import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

import { generateQrMatrix } from './qr-encoder.js';
import {
  computeSlicerPlan,
  buildPlaqueManifoldGeometry,
  buildStandFootManifoldGeometry,
  buildSlottedBlockGeometry,
  standBlokMu,
  computeMeshMetrology,
  verifyWatertightManifold,
  buildBinaryStlBuffer,
  designLayoutPreview,
  duzenBayraklari
} from './cad-geometry.js';
import { geoHazir } from '../../_adjy/geo.js';
import {
  computePlateNesting,
  computeB2BPricing,
  generateImalatAntetiSvg,
  generateB2BPricingCsv,
  generateProfileDxf,
  generateOpenScadScript
} from './nesting-b2b.js';

// ============================================================================
// 1. CURATED CUSTOMIZABLE DESIGN PRESETS & STATE
// ============================================================================
// Mühendislik değerleri her hazır pakette aynı; paket yalnızca görünen seçimleri değiştirir
const PAKET_TABAN = {
  Kose_Radyus_mm: 7,
  Cerceve_Stili: 'Kabartma_Cerceve',
  Yazi_Hizalama: 'Orta',
  QR_Kaydir_X_mm: 0,
  QR_Kaydir_Y_mm: 0,
  Yazi_Kaydir_X_mm: 0,
  Yazi_Kaydir_Y_mm: 0,
  Logo_Olcek_Yuzde: 100,
  Logo_Kaydir_X_mm: 0,
  Logo_Kaydir_Y_mm: 0,
  Taban_Kalinligi_mm: 3.2,
  QR_Kabartma_mm: 1.0,
  Katman_Yuksekligi_mm: 0.20,
  NFC_Yuva_Capi_mm: 26,
  // NFC çıkartması plakanın arkasındaki 0,8 mm cebe yapıştırılır: baskıda duraklatma yok
  NFC_Yuva_Tipi: 'Arka_Cep',
  // Stand: plaka yarıklı taban bloğuna oturur (eski iki ayaklı stand: 'Iki_Ayak')
  Stand_Tipi: 'Taban_Blok',
  Yildiz_Sirasi: 'Yok',
  Alt_Simge: 'Yok',
  Siparis_Adedi: 100,
  Tabla_Boyutu_mm: 220
};

const PRESETS = {
  kafe_menu: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Angled_Stand',
    Govde_Sekli: 'Kemer_Stand',
    En_Boy_Orani: '3:4',
    Halka_Konumu: 'Yok',
    Duzen_Modu: 'QR_Yazi',
    Yerlesim_Duzeni: 'Cift_Satir_Simetrik',
    QR_Baglanti_URL: 'https://menu.ornekfirma.com.tr/masa-12',
    Ust_Baslik_Metni: 'MENÜ & NFC',
    Alt_Metin: 'TELEFONU YAKLAŞTIR',
    Yazi_Fontu: 'Kalin_Tabela',
    Sembol_Ikon: 'Kahve_Fincan',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 84,
    Yazi_Boyut_Yuzde: 108,
    Taban_En_Boy_mm: 85,
    baseHex: '#17181C',
    embossHex: '#F4F1EA'
  },
  otel_anahtarlik: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Keychain',
    Govde_Sekli: 'Otel_Fob',
    En_Boy_Orani: '1:1',
    Halka_Konumu: 'Ust_Orta',
    Duzen_Modu: 'Logo_Yazi',
    Yerlesim_Duzeni: 'Ust_Baslik_Alt_QR',
    QR_Baglanti_URL: 'https://otel.ornekfirma.com.tr/oda-204',
    Ust_Baslik_Metni: 'BAHÇE OTEL',
    Alt_Metin: 'ODA 204',
    Yazi_Fontu: 'Klasik_Serif',
    Sembol_Ikon: 'Yok',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 84,
    Yazi_Boyut_Yuzde: 104,
    Taban_En_Boy_mm: 84,
    baseHex: '#142238',
    embossHex: '#E8C266'
  },
  logolu_stand: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Angled_Stand',
    Govde_Sekli: 'Yuvarlatilmis_Kare',
    En_Boy_Orani: '3:4',
    Kose_Radyus_mm: 9,
    Halka_Konumu: 'Yok',
    Duzen_Modu: 'QR_Logo',
    Yerlesim_Duzeni: 'Ust_Baslik_Alt_QR',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/yorum',
    Ust_Baslik_Metni: 'KAHVE EVİ',
    Alt_Metin: '',
    Yazi_Fontu: 'Kalin_Tabela',
    Sembol_Ikon: 'Yok',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 84,
    Yazi_Boyut_Yuzde: 100,
    Taban_En_Boy_mm: 85,
    baseHex: '#F2EFE9',
    embossHex: '#141518'
  },
  kartvizit: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Angled_Stand',
    Govde_Sekli: 'Yuvarlatilmis_Kare',
    En_Boy_Orani: '4:3',
    Kose_Radyus_mm: 8,
    Cerceve_Stili: 'Cift_Cizgi_Cerceve',
    Stand_Tipi: 'Iki_Ayak',
    Halka_Konumu: 'Yok',
    Duzen_Modu: 'QR_Yazi',
    Yerlesim_Duzeni: 'Sol_QR_Sag_Metin',
    QR_Baglanti_URL: 'https://kart.ornekfirma.com.tr/iletisim',
    Ust_Baslik_Metni: 'DİJİTAL KART',
    Alt_Metin: 'DOKUN VEYA OKUT',
    Yazi_Fontu: 'Kalin_Tabela',
    Yazi_Hizalama: 'Sol',
    Sembol_Ikon: 'NFC_Dalga',
    Ikon_Konumu: 'Ust_Merkez',
    QR_Olcek_Yuzde: 88,
    Yazi_Boyut_Yuzde: 108,
    Taban_En_Boy_mm: 86,
    baseHex: '#18191D',
    embossHex: '#E04F33'
  },
  sade_nfc: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Keychain',
    Govde_Sekli: 'Altigen_Anahtarlik',
    En_Boy_Orani: '1:1',
    Halka_Konumu: 'Ust_Orta',
    Duzen_Modu: 'Logo',
    Yerlesim_Duzeni: 'Ust_Baslik_Alt_QR',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/profil',
    Ust_Baslik_Metni: 'ATÖLYE',
    Alt_Metin: '',
    Yazi_Fontu: 'Kalin_Tabela',
    Sembol_Ikon: 'Yok',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 84,
    Yazi_Boyut_Yuzde: 100,
    Logo_Olcek_Yuzde: 92,
    Taban_En_Boy_mm: 62,
    baseHex: '#162B24',
    embossHex: '#F3EFE6'
  },
  kalkan_anahtarlik: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Keychain',
    Govde_Sekli: 'Kalkan_Anahtarlik',
    En_Boy_Orani: '3:4',
    Halka_Konumu: 'Ust_Orta',
    Duzen_Modu: 'Logo_Yazi',
    Yerlesim_Duzeni: 'Ust_Baslik_Alt_QR',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/kulup',
    Ust_Baslik_Metni: 'SPOR KULÜBÜ',
    Alt_Metin: 'ÜYE KARTI',
    Yazi_Fontu: 'Kalin_Tabela',
    Sembol_Ikon: 'Yok',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 88,
    Yazi_Boyut_Yuzde: 100,
    Taban_En_Boy_mm: 72,
    baseHex: '#18191D',
    embossHex: '#E8C266'
  },
  // Renderlardaki ürün tipleri (yeni/assets/renders)
  yorum_standi: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Angled_Stand',
    Govde_Sekli: 'Yuvarlatilmis_Kare',
    En_Boy_Orani: '3:4',
    Kose_Radyus_mm: 6,
    Cerceve_Stili: 'Ince_Cerceve',
    Halka_Konumu: 'Yok',
    Duzen_Modu: 'QR_Yazi',
    Yerlesim_Duzeni: 'Cift_Satir_Simetrik',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/yorum',
    Ust_Baslik_Metni: 'LİMAN KAHVE',
    Alt_Metin: 'DOKUN · QR OKUT',
    Alt_Simge: 'NFC_Dalga',
    Yildiz_Sirasi: 'Var',
    Yazi_Fontu: 'Klasik_Serif',
    Sembol_Ikon: 'Kahve_Fincan',
    Ikon_Konumu: 'Ust_Merkez',
    QR_Olcek_Yuzde: 88,
    Yazi_Boyut_Yuzde: 100,
    Taban_En_Boy_mm: 90,
    baseHex: '#17181C',
    embossHex: '#CFA54E'
  },
  klinik_standi: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Angled_Stand',
    Govde_Sekli: 'Yuvarlatilmis_Kare',
    En_Boy_Orani: '3:4',
    Kose_Radyus_mm: 6,
    Cerceve_Stili: 'Ince_Cerceve',
    Halka_Konumu: 'Yok',
    Duzen_Modu: 'QR_Yazi',
    Yerlesim_Duzeni: 'Cift_Satir_Simetrik',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/klinik',
    Ust_Baslik_Metni: 'GÜLÜŞ KLİNİĞİ',
    Alt_Metin: 'DENEYİMİNİ PAYLAŞ',
    Alt_Simge: 'NFC_Dalga',
    Yildiz_Sirasi: 'Var',
    Yazi_Fontu: 'Modern_Sans',
    Sembol_Ikon: 'Saglik_Arti',
    Ikon_Konumu: 'Ust_Merkez',
    QR_Olcek_Yuzde: 88,
    Yazi_Boyut_Yuzde: 100,
    Taban_En_Boy_mm: 90,
    baseHex: '#F4F1EA',
    embossHex: '#C0603A'
  },
  logolu_kemer: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Angled_Stand',
    Govde_Sekli: 'Kemer_Stand',
    En_Boy_Orani: '3:4',
    Cerceve_Stili: 'Ince_Cerceve',
    Halka_Konumu: 'Yok',
    Duzen_Modu: 'Logo',
    Yerlesim_Duzeni: 'Ust_Baslik_Alt_QR',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/atolye',
    Ust_Baslik_Metni: 'ADA ATÖLYE',
    Alt_Metin: '',
    Yazi_Fontu: 'Kalin_Tabela',
    Sembol_Ikon: 'Yok',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 84,
    Yazi_Boyut_Yuzde: 100,
    Logo_Olcek_Yuzde: 70,
    Taban_En_Boy_mm: 85,
    baseHex: '#4E6A55',
    embossHex: '#E2C36E'
  },
  altigen_stand: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Angled_Stand',
    Govde_Sekli: 'Altigen_Rozet',
    En_Boy_Orani: '3:4',
    Cerceve_Stili: 'Ince_Cerceve',
    Halka_Konumu: 'Yok',
    Duzen_Modu: 'QR_Yazi',
    Yerlesim_Duzeni: 'Cift_Satir_Simetrik',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/petek',
    Ust_Baslik_Metni: 'PETEK LAB',
    Alt_Metin: 'DOKUN · OKUT',
    Alt_Simge: 'NFC_Dalga',
    Yazi_Fontu: 'Teknik_Mono',
    Sembol_Ikon: 'Yok',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 88,
    Yazi_Boyut_Yuzde: 100,
    Taban_En_Boy_mm: 92,
    baseHex: '#142238',
    embossHex: '#F4F1EA'
  },
  elmas_fob: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Keychain',
    Govde_Sekli: 'Elmas_Fob',
    En_Boy_Orani: '1:1',
    Cerceve_Stili: 'Ince_Cerceve',
    Halka_Konumu: 'Ust_Orta',
    Duzen_Modu: 'QR_Yazi',
    Yerlesim_Duzeni: 'Ust_Baslik_Alt_QR',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/oda12',
    Ust_Baslik_Metni: 'LALE KONAK',
    Alt_Metin: 'ODA 12',
    Yazi_Fontu: 'Klasik_Serif',
    Sembol_Ikon: 'Yok',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 90,
    Yazi_Boyut_Yuzde: 100,
    Taban_En_Boy_mm: 88,
    baseHex: '#5A3A22',
    embossHex: '#F1E6CF'
  },
  hap_anahtarlik: {
    ...PAKET_TABAN,
    Urun_Tipi: 'Keychain',
    Govde_Sekli: 'Hap_Anahtarlik',
    En_Boy_Orani: '1:1',
    Halka_Konumu: 'Ust_Orta',
    Duzen_Modu: 'QR_Yazi',
    Yerlesim_Duzeni: 'Ust_Baslik_Alt_QR',
    QR_Baglanti_URL: 'https://ornekfirma.com.tr/k',
    Ust_Baslik_Metni: 'KAPTAN',
    Alt_Metin: '',
    Yazi_Fontu: 'Kalin_Tabela',
    Sembol_Ikon: 'Yok',
    Ikon_Konumu: 'Baslik_Solu',
    QR_Olcek_Yuzde: 92,
    Yazi_Boyut_Yuzde: 100,
    Taban_En_Boy_mm: 76,
    baseHex: '#17181C',
    embossHex: '#CFA54E'
  }
};

const state = {
  ...PRESETS.kafe_menu,
  Logo_Esik: 50,
  Logo_Ters: false,
  Logo_Oran: 1,
  QR_Modul_Sayisi: 25,
  Malzeme_Tipi: 'PLA',
  layoutMode: 'split',
  displayMode: 'shaded',
  cameraProj: 'persp',
  partPose: 'assembled',
  platePreview: 'full',
  clipAxis: 'none',
  clipOffset: 2.0,
  nudgeTarget: 'qr', // 'qr' | 'txt'
  theme: 'dark'
};

let latestBuild = null;
let parcaPlakaMesh = null;

// ============================================================================
// 1b. LOGO: görsel → eşik → maske (alfa) → yazılarla aynı konturlama hattı
// ============================================================================
let logoGorsel = null; // yüklenen görsel (Image); yoksa baş harf monogramı
let logoAdi = '';
let logoMaskeOnbellek = { anahtar: '', maske: null };

/** Görseli eşikler: zemin rengi kenarlardan okunur, ona zıt pikseller kabartma olur */
function gorseldenMaske(img, esikYuzde, ters) {
  const MAX = 640;
  const w0 = img.naturalWidth || img.width || 512;
  const h0 = img.naturalHeight || img.height || 512;
  const k = Math.min(1, MAX / Math.max(w0, h0));
  const w = Math.max(8, Math.round(w0 * k));
  const h = Math.max(8, Math.round(h0 * k));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data;
  const lum = (i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

  // Kenar pikselleri: saydam mı, açık mı koyu mu
  let saydam = 0;
  let opak = 0;
  let lumTop = 0;
  const kenar = (x, y) => {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 128) saydam++;
    else {
      opak++;
      lumTop += lum(i);
    }
  };
  for (let x = 0; x < w; x++) { kenar(x, 0); kenar(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { kenar(0, y); kenar(w - 1, y); }
  const saydamZemin = saydam > opak;
  const zeminAcik = opak ? lumTop / opak >= 128 : true;
  const kesim = (Math.max(5, Math.min(95, Number(esikYuzde) || 50)) / 100) * 255;

  const on = new Uint8Array(w * h);
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let v;
      if (d[i + 3] < 128) v = false;
      else if (saydamZemin) v = true;
      else v = zeminAcik ? lum(i) < kesim : lum(i) > kesim;
      if (ters) v = !v;
      if (v) {
        on[y * w + x] = 1;
        n++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (n < 24 || x1 - x0 < 3 || y1 - y0 < 3) return null;

  const pad = 2;
  const mw = x1 - x0 + 1 + pad * 2;
  const mh = y1 - y0 + 1 + pad * 2;
  const m = document.createElement('canvas');
  m.width = mw;
  m.height = mh;
  const mx = m.getContext('2d');
  const out = mx.createImageData(mw, mh);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!on[y * w + x]) continue;
      const j = ((y - y0 + pad) * mw + (x - x0 + pad)) * 4;
      out.data[j] = 255;
      out.data[j + 1] = 255;
      out.data[j + 2] = 255;
      out.data[j + 3] = 255;
    }
  }
  mx.putImageData(out, 0, 0);
  return { canvas: m, oran: mw / mh };
}

/** Logo yüklenmediyse: başlığın baş harfleri halka içinde */
function basHarfler(metin) {
  const kelimeler = String(metin || '')
    .toLocaleUpperCase('tr')
    .split(/[\s&\-_.@#/]+/)
    .filter((k) => /[\p{L}\p{N}]/u.test(k));
  const harf = kelimeler.slice(0, 2).map((k) => (k.match(/[\p{L}\p{N}]/u) || [''])[0]).join('');
  return harf || 'N';
}

function monogramMaskesi(harf) {
  const N = 480;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const x = c.getContext('2d');
  x.strokeStyle = '#fff';
  x.fillStyle = '#fff';
  x.lineWidth = 30;
  x.beginPath();
  x.arc(N / 2, N / 2, N / 2 - 20, 0, Math.PI * 2);
  x.stroke();
  const px = harf.length > 1 ? 178 : 230;
  x.font = `700 ${px}px "Segoe UI", Arial, sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(harf, N / 2, N / 2 + px * 0.04, N * 0.66);
  return { canvas: c, oran: 1 };
}

function etkinLogoMaskesi() {
  const anahtar = logoGorsel
    ? `g|${logoAdi}|${state.Logo_Esik}|${state.Logo_Ters ? 1 : 0}`
    : `m|${basHarfler(state.Ust_Baslik_Metni)}`;
  if (logoMaskeOnbellek.anahtar === anahtar) return logoMaskeOnbellek.maske;
  let maske = null;
  if (logoGorsel) {
    maske = gorseldenMaske(logoGorsel, state.Logo_Esik, state.Logo_Ters);
    logoDurumYaz(maske ? `${logoAdi}` : 'Logoda kabartılacak şekil bulunamadı; eşiği ya da ters çevirmeyi deneyin.', !maske);
  }
  if (!maske) maske = monogramMaskesi(basHarfler(state.Ust_Baslik_Metni));
  logoMaskeOnbellek = { anahtar, maske };
  logoOnizlemeCiz(maske);
  return maske;
}

function logoDurumYaz(metin, uyari) {
  const el = document.getElementById('logo-durum');
  if (!el) return;
  el.textContent = metin;
  el.classList.toggle('uyari', !!uyari);
}

function logoOnizlemeCiz(maske) {
  const c = document.getElementById('logo-onizleme');
  if (!c || !maske) return;
  const x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  x.fillStyle = state.baseHex;
  x.fillRect(0, 0, c.width, c.height);
  const pad = 6;
  const k = Math.min((c.width - pad * 2) / maske.canvas.width, (c.height - pad * 2) / maske.canvas.height);
  const w = maske.canvas.width * k;
  const h = maske.canvas.height * k;
  // Maskeyi kabartma rengine boya
  const t = document.createElement('canvas');
  t.width = maske.canvas.width;
  t.height = maske.canvas.height;
  const tx = t.getContext('2d');
  tx.drawImage(maske.canvas, 0, 0);
  tx.globalCompositeOperation = 'source-in';
  tx.fillStyle = state.embossHex;
  tx.fillRect(0, 0, t.width, t.height);
  x.drawImage(t, (c.width - w) / 2, (c.height - h) / 2, w, h);
}

function gorselYukle(dosya) {
  return new Promise((coz, reddet) => {
    const url = URL.createObjectURL(dosya);
    const img = new Image();
    img.onload = () => {
      // Boyutsuz SVG: 512 px kare varsay
      if (!img.naturalWidth || !img.naturalHeight) {
        img.width = 512;
        img.height = 512;
      }
      coz(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reddet(new Error('Görsel okunamadı'));
    };
    img.src = url;
  });
}

// ============================================================================
// 1c. RENK KARŞITLIĞI (WCAG oranı): QR ve yazının okunabilirliği için
// ============================================================================
function goreliParlaklik(hex) {
  const h = String(hex || '#000').replace('#', '');
  const t = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
  const n = parseInt(t, 16);
  const kanal = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * kanal((n >> 16) & 255) + 0.7152 * kanal((n >> 8) & 255) + 0.0722 * kanal(n & 255);
}

function karsitlikOrani(a, b) {
  const la = goreliParlaklik(a);
  const lb = goreliParlaklik(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function renkUyarisiniGuncelle() {
  const el = document.getElementById('renk-uyari');
  if (!el) return;
  const oran = karsitlikOrani(state.baseHex, state.embossHex);
  const zayif = oran < 3;
  el.classList.toggle('nfc-gizli', !zayif);
  if (zayif) {
    el.textContent = duzenBayraklari(state).qr
      ? 'Renkler birbirine çok yakın: QR kod okunmayabilir. Daha zıt bir renk seçin.'
      : 'Renkler birbirine çok yakın: logo ve yazı seçilmez. Daha zıt bir renk seçin.';
  }
}

/**
 * QR modülü küçülünce uyarı (renk uyarısıyla aynı yol). Uzun adres küçük
 * anahtarlıkta QR'ı sıklaştırır; 0,8 mm altı telefonla zor okunur.
 */
let qrUyariMetni = '';
function qrUyarisiniGuncelle(modulMm) {
  const el = document.getElementById('qr-uyari');
  let metin = '';
  // Yerleşim QR karesini 0,8 mm'nin altına ancak yüze sığmadığında indirir
  if (modulMm != null && modulMm < 0.795) {
    metin = `QR çok sık (kare ${modulMm.toFixed(2).replace('.', ',')} mm): telefon okumayabilir. Adresi kısaltın ya da boyu büyütün.`;
  }
  qrUyariMetni = metin;
  if (!el) return;
  el.textContent = metin;
  el.classList.toggle('nfc-gizli', !metin);
}

// ============================================================================
// 2. SHARED SINGLE-RENDERER DUAL-SCISSOR THREE.JS CAD STUDIO
// ============================================================================
const sharedCanvas = document.getElementById('webgl-shared-canvas');
const vpPartEl = document.getElementById('vp-part');
const vpPlateEl = document.getElementById('vp-plate');

const renderer = new THREE.WebGLRenderer({
  canvas: sharedCanvas,
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true;

const pmrem = new THREE.PMREMGenerator(renderer);
const studioEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

const scenePart = new THREE.Scene();
scenePart.environment = studioEnvTex;

const scenePlate = new THREE.Scene();
scenePlate.environment = studioEnvTex;

function setupLights(scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x333640, 0.75);
  hemi.position.set(0, 0, 200);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.35);
  keyLight.position.set(120, -160, 220);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdce6ff, 0.65);
  rimLight.position.set(-150, 140, 120);
  scene.add(rimLight);
}
setupLights(scenePart);
setupLights(scenePlate);

function createCadCameraPair(domEl, initPos, targetZ = 15) {
  const persp = new THREE.PerspectiveCamera(35, 1, 1, 3000);
  persp.up.set(0, 0, 1);
  persp.position.copy(initPos);

  const ortho = new THREE.OrthographicCamera(-120, 120, 120, -120, -1000, 3000);
  ortho.up.set(0, 0, 1);
  ortho.position.copy(initPos);

  const controls = new OrbitControls(persp, domEl);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0, targetZ);
  controls.maxDistance = 1200;
  controls.minDistance = 25;
  controls.update();

  return { persp, ortho, active: persp, controls };
}

const camRigPart = createCadCameraPair(vpPartEl, new THREE.Vector3(115, -160, 118), 26);
const camRigPlate = createCadCameraPair(vpPlateEl, new THREE.Vector3(175, -245, 235), 0);

const activeClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);

const matBase = new THREE.MeshStandardMaterial({
  color: new THREE.Color(state.baseHex),
  roughness: 0.68,
  metalness: 0.06,
  envMapIntensity: 0.45,
  side: THREE.DoubleSide
});

const matEmboss = new THREE.MeshStandardMaterial({
  color: new THREE.Color(state.embossHex),
  roughness: 0.34,
  metalness: 0.04,
  envMapIntensity: 0.68,
  side: THREE.DoubleSide
});

const matEdgeLine = new THREE.LineBasicMaterial({
  color: 0x8e929c,
  transparent: true,
  opacity: 0.15
});

const partRootGroup = new THREE.Group();
scenePart.add(partRootGroup);

const partRefGridGroup = new THREE.Group();
scenePart.add(partRefGridGroup);

const plateRootGroup = new THREE.Group();
scenePlate.add(plateRootGroup);

const plateBedGroup = new THREE.Group();
scenePlate.add(plateBedGroup);

function buildPartReferenceGrid() {
  partRefGridGroup.clear();
  const grid = new THREE.GridHelper(160, 16, 0x5c606b, 0x2a2d34);
  grid.rotation.x = Math.PI * 0.5;
  grid.material.transparent = true;
  grid.material.opacity = 0.45;
  partRefGridGroup.add(grid);
}
buildPartReferenceGrid();

function updateMaterialDisplayModes() {
  const isClip = state.clipAxis !== 'none';
  if (isClip) {
    if (state.clipAxis === 'z') activeClipPlane.set(new THREE.Vector3(0, 0, -1), state.clipOffset);
    else if (state.clipAxis === 'x') activeClipPlane.set(new THREE.Vector3(-1, 0, 0), state.clipOffset);
    else if (state.clipAxis === 'y') activeClipPlane.set(new THREE.Vector3(0, -1, 0), state.clipOffset);
  }

  const clipArr = isClip ? [activeClipPlane] : [];
  matBase.clippingPlanes = clipArr;
  matEmboss.clippingPlanes = clipArr;
  matEdgeLine.clippingPlanes = clipArr;

  matBase.wireframe = false;
  matEmboss.wireframe = false;
  matBase.transparent = false;
  matBase.opacity = 1.0;
  matBase.depthWrite = true;
  matEmboss.transparent = false;
  matEmboss.opacity = 1.0;

  if (state.displayMode === 'blueprint') {
    matBase.color.set('#0e2a47');
    matEmboss.color.set('#d8ecff');
    matBase.roughness = 0.85;
    matEmboss.roughness = 0.7;
    matEdgeLine.color.set('#62b6ff');
    matEdgeLine.opacity = 0.75;
  } else if (state.displayMode === 'xray') {
    matBase.color.set(state.baseHex);
    matEmboss.color.set(state.embossHex);
    matBase.transparent = true;
    matBase.opacity = 0.28;
    matBase.depthWrite = false;
    matEmboss.transparent = true;
    matEmboss.opacity = 0.82;
    matEdgeLine.color.set('#d89b38');
    matEdgeLine.opacity = 0.35;
  } else if (state.displayMode === 'wireframe') {
    matBase.color.set(state.baseHex);
    matEmboss.color.set(state.embossHex);
    matBase.wireframe = true;
    matEmboss.wireframe = true;
    matEdgeLine.opacity = 0.0;
  } else {
    matBase.color.set(state.baseHex);
    matEmboss.color.set(state.embossHex);
    matBase.roughness = 0.68;
    matEmboss.roughness = 0.34;
    matEdgeLine.color.set(state.theme === 'light' ? '#33353a' : '#8e929c');
    matEdgeLine.opacity = 0.15;
  }

  matBase.needsUpdate = true;
  matEmboss.needsUpdate = true;
  renkUyarisiniGuncelle();
  if (logoMaskeOnbellek.maske) logoOnizlemeCiz(logoMaskeOnbellek.maske);
}

function createVirtualNfcTagVisual(nfcDiaMm) {
  const group = new THREE.Group();
  const tagR = Math.max(6, (nfcDiaMm - 1.2) * 0.5);

  const subGeom = new THREE.CylinderGeometry(tagR, tagR, 0.35, 48);
  subGeom.rotateX(Math.PI * 0.5);
  const subMat = new THREE.MeshStandardMaterial({ color: 0xfaf6eb, roughness: 0.35, metalness: 0.05 });
  group.add(new THREE.Mesh(subGeom, subMat));

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd98a2b,
    emissive: 0x4a2800,
    roughness: 0.25,
    metalness: 0.88
  });
  for (let i = 0; i < 3; i++) {
    const rOuter = tagR - 1.1 - i * 1.45;
    if (rOuter <= 3) break;
    const ringGeom = new THREE.RingGeometry(rOuter - 0.75, rOuter, 48);
    const ringTop = new THREE.Mesh(ringGeom, copperMat);
    ringTop.position.z = 0.20;
    group.add(ringTop);
  }

  const chipGeom = new THREE.BoxGeometry(2.8, 2.2, 0.32);
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, metalness: 0.6, roughness: 0.2 });
  const chip = new THREE.Mesh(chipGeom, chipMat);
  chip.position.z = 0.25;
  group.add(chip);

  return group;
}

function rebuildPlateBedVisual(bedSizeMm, edgeMarginMm) {
  plateBedGroup.clear();

  const bedGeom = new THREE.BoxGeometry(bedSizeMm, bedSizeMm, 2.0);
  bedGeom.translate(0, 0, -1.02);
  const bedMat = new THREE.MeshStandardMaterial({
    color: state.theme === 'light' ? 0xd2cec4 : 0x181a1f,
    roughness: 0.72,
    metalness: 0.22
  });
  plateBedGroup.add(new THREE.Mesh(bedGeom, bedMat));

  const divisions = Math.max(4, Math.round(bedSizeMm / 10));
  const grid = new THREE.GridHelper(bedSizeMm, divisions, 0x5d6270, 0x2c303a);
  grid.rotation.x = Math.PI * 0.5;
  grid.position.z = 0.02;
  plateBedGroup.add(grid);

  const halfSafe = bedSizeMm * 0.5 - edgeMarginMm;
  const safePts = [
    new THREE.Vector3(-halfSafe, -halfSafe, 0.06),
    new THREE.Vector3(halfSafe, -halfSafe, 0.06),
    new THREE.Vector3(halfSafe, halfSafe, 0.06),
    new THREE.Vector3(-halfSafe, halfSafe, 0.06),
    new THREE.Vector3(-halfSafe, -halfSafe, 0.06)
  ];
  const safeGeom = new THREE.BufferGeometry().setFromPoints(safePts);
  plateBedGroup.add(new THREE.Line(
    safeGeom,
    new THREE.LineBasicMaterial({ color: 0xe04f33, transparent: true, opacity: 0.65 })
  ));
}

function disposeGroupGeometries(group) {
  group.traverse((obj) => {
    if (obj.geometry && !obj.userData.sharedGeom) {
      obj.geometry.dispose();
    }
  });
  group.clear();
}

// ============================================================================
// 3. REBUILD CAD GEOMETRY, NESTING, SLICER Z-PLAN & B2B TELEMETRY
// ============================================================================
function render2DQrPreview(qrData) {
  const canvas = document.getElementById('qr-2d-preview');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const qz = 2;
  const totalMods = qrData.size + qz * 2;
  const pxSize = 108;
  canvas.width = pxSize;
  canvas.height = pxSize;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, pxSize, pxSize);
  const scale = pxSize / totalMods;
  ctx.fillStyle = '#0B0C0E';
  for (let r = 0; r < qrData.size; r++) {
    for (let c = 0; c < qrData.size; c++) {
      if (qrData.get(r, c)) {
        ctx.fillRect((c + qz) * scale, (r + qz) * scale, Math.ceil(scale), Math.ceil(scale));
      }
    }
  }
}

let geoTamam = false; // manifold-3d yüklenmeden model kurulmaz (açılıştaki tek bekleme)
function rebuildAll() {
  if (!geoTamam) return;
  if (latestBuild) {
    latestBuild.plaqueGeom.dispose();
    if (latestBuild.footGeom) latestBuild.footGeom.dispose();
    if (latestBuild.plaqueEdgesGeom) latestBuild.plaqueEdgesGeom.dispose();
    if (latestBuild.footEdgesGeom) latestBuild.footEdgesGeom.dispose();
  }
  disposeGroupGeometries(partRootGroup);
  disposeGroupGeometries(plateRootGroup);

  const qrData = generateQrMatrix(state.QR_Baglanti_URL);
  render2DQrPreview(qrData);
  state.QR_Modul_Sayisi = qrData.size;

  const duzen = duzenBayraklari(state);
  const logoMaske = duzen.logo ? etkinLogoMaskesi() : null;
  if (logoMaske) state.Logo_Oran = +logoMaske.oran.toFixed(4);

  const slicerPlan = computeSlicerPlan(state);
  const { geometry: plaqueGeom, meta: plaqueMeta } = buildPlaqueManifoldGeometry(state, qrData, slicerPlan, { logoMaske });
  const plaqueMetrology = computeMeshMetrology(plaqueGeom);
  const manifoldCheck = verifyWatertightManifold(plaqueGeom);

  const isStand = state.Urun_Tipi === 'Angled_Stand';
  let footGeom = null;
  let footMeta = null;
  let footMetrology = null;
  let footManifold = { isWatertight: true, boundaryEdges: 0, nonManifoldEdges: 0 };

  if (isStand) {
    const blok = standBlokMu(state);
    const footRes = blok
      ? buildSlottedBlockGeometry(state, slicerPlan, plaqueMeta)
      : buildStandFootManifoldGeometry(state, slicerPlan);
    footGeom = footRes.geometry;
    footMeta = footRes.footMeta;
    footMetrology = computeMeshMetrology(footGeom);
    footManifold = verifyWatertightManifold(footGeom);
    if (blok) {
      // Tıknaz blok dolu basılmaz: kabuk (~0,85 mm duvar + alt/üst katman) + %15 dolgu.
      // Fiyat hesabı hacmi 0,84 dolulukla çarpıyor; eşdeğer hacim ona göre verilir.
      const kabuk = Math.min(footMetrology.volumeMm3, footMetrology.areaMm2 * 0.85);
      const etkin = kabuk + (footMetrology.volumeMm3 - kabuk) * 0.15;
      footMetrology = { ...footMetrology, gercekCm3: footMetrology.volCm3, volCm3: etkin / 1000 / 0.84, adet: 1 };
    }
  }

  plaqueGeom.userData.sharedGeom = true;
  if (footGeom) footGeom.userData.sharedGeom = true;

  const plaqueEdgesGeom = new THREE.EdgesGeometry(plaqueGeom, 42);
  plaqueEdgesGeom.userData.sharedGeom = true;
  const footEdgesGeom = footGeom ? new THREE.EdgesGeometry(footGeom, 42) : null;
  if (footEdgesGeom) footEdgesGeom.userData.sharedGeom = true;

  const nesting = computePlateNesting(state, plaqueMeta, footMeta);
  const pricing = computeB2BPricing(state, plaqueMetrology, footMetrology, slicerPlan, nesting);

  latestBuild = {
    qrData,
    slicerPlan,
    plaqueGeom,
    plaqueEdgesGeom,
    plaqueMeta,
    plaqueMetrology,
    manifoldCheck: {
      isWatertight: manifoldCheck.isWatertight && footManifold.isWatertight,
      boundaryEdges: manifoldCheck.boundaryEdges + footManifold.boundaryEdges,
      nonManifoldEdges: manifoldCheck.nonManifoldEdges + footManifold.nonManifoldEdges,
      uniqueVertices: manifoldCheck.uniqueVertices,
      totalEdges: manifoldCheck.totalEdges
    },
    footGeom,
    footEdgesGeom,
    footMeta,
    footMetrology,
    nesting,
    pricing
  };

  const clipSlider = document.getElementById('rng-clip-offset');
  if (state.clipAxis === 'z') {
    const maxZ = (isStand && state.partPose === 'assembled') ? plaqueMeta.plaqueLengthMm + 16 : slicerPlan.totalHeightMm + 2;
    clipSlider.min = '0';
    clipSlider.max = maxZ.toFixed(2);
    clipSlider.step = '0.05';
  } else if (state.clipAxis !== 'none') {
    const halfSpan = Math.max(plaqueMeta.plaqueWidthMm, plaqueMeta.plaqueLengthMm) * 0.65;
    clipSlider.min = (-halfSpan).toFixed(1);
    clipSlider.max = halfSpan.toFixed(1);
    clipSlider.step = '0.5';
  }

  updateMaterialDisplayModes();
  populateScenePart();
  populateScenePlate();
  updateHudAndDom();
}

function populateScenePart() {
  disposeGroupGeometries(partRootGroup);
  if (!latestBuild) return;

  const { plaqueGeom, plaqueEdgesGeom, plaqueMeta, footGeom, footEdgesGeom, footMeta, slicerPlan } = latestBuild;
  const isStand = state.Urun_Tipi === 'Angled_Stand';
  const pose = state.partPose;

  const plaqueAssembly = new THREE.Group();
  const plaqueMesh = new THREE.Mesh(plaqueGeom, [matBase, matEmboss]);
  plaqueMesh.userData.sharedGeom = true;
  parcaPlakaMesh = plaqueMesh;
  plaqueMesh.geometry.userData.sharedGeom = true;
  plaqueAssembly.add(plaqueMesh);

  const plaqueLines = new THREE.LineSegments(plaqueEdgesGeom, matEdgeLine);
  plaqueAssembly.add(plaqueLines);

  const nfcTagObj = createVirtualNfcTagVisual(plaqueMeta.nfcDiaMm);
  const zNfcMid = 0.5 * (plaqueMeta.zNfcBot + plaqueMeta.zNfcTop);
  nfcTagObj.position.set(
    plaqueMeta.nfcCenterX,
    plaqueMeta.nfcCenterY,
    pose === 'exploded' ? -16.0 : zNfcMid
  );
  plaqueAssembly.add(nfcTagObj);

  if (pose === 'exploded') {
    const ringGeom = new THREE.RingGeometry(plaqueMeta.nfcDiaMm * 0.48, plaqueMeta.nfcDiaMm * 0.5, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xd89b38, side: THREE.DoubleSide });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.set(plaqueMeta.nfcCenterX, plaqueMeta.nfcCenterY, -0.15);
    plaqueAssembly.add(ringMesh);
  }

  if (isStand && footGeom && footMeta && footMeta.blok && pose === 'assembled') {
    // Taban bloğu masada; plaka dili yarıkta, 70° arkaya yaslı
    const blokGrup = new THREE.Group();
    blokGrup.add(new THREE.Mesh(footGeom, matBase), new THREE.LineSegments(footEdgesGeom, matEdgeLine));
    partRootGroup.add(blokGrup);
    const { egimRad, p0 } = footMeta.yerlesim;
    plaqueAssembly.rotation.x = egimRad;
    plaqueAssembly.position.set(p0[0], p0[1], p0[2]);
    partRootGroup.add(plaqueAssembly);
  } else if (isStand && footGeom && footMeta && pose === 'assembled') {
    const uprightBasis = new THREE.Matrix4().set(
      0, 0, 1, 0,
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 0, 1
    );
    const footSpreadX = plaqueMeta.footSpreadX;
    for (const side of [-1, 1]) {
      const footHolder = new THREE.Group();
      const fMesh = new THREE.Mesh(footGeom, matBase);
      const fEdges = new THREE.LineSegments(footEdgesGeom, matEdgeLine);
      footHolder.add(fMesh, fEdges);
      footHolder.applyMatrix4(uprightBasis);
      footHolder.position.set(
        side * footSpreadX - footMeta.thicknessZ * 0.5,
        0,
        -footMeta.baseYOffset
      );
      partRootGroup.add(footHolder);
    }

    const tiltRad = (68 * Math.PI) / 180;
    const wySlotFront = footMeta.slotAnchorLocalX;
    const wzSlotFront = footMeta.slotAnchorLocalY - footMeta.baseYOffset;

    const yBotContact = plaqueMeta.bottomYAtFoot;
    const rimT = footMeta.plaqueOuterRimT;
    const localFrontBottomY = yBotContact * Math.cos(tiltRad) - rimT * Math.sin(tiltRad);
    const localFrontBottomZ = yBotContact * Math.sin(tiltRad) + rimT * Math.cos(tiltRad);

    plaqueAssembly.rotation.x = tiltRad;
    plaqueAssembly.position.set(
      0,
      wySlotFront - localFrontBottomY,
      wzSlotFront - localFrontBottomZ
    );
    partRootGroup.add(plaqueAssembly);
  } else {
    plaqueAssembly.position.set(0, 0, pose === 'exploded' ? 20 : 0);
    partRootGroup.add(plaqueAssembly);

    if (isStand && footGeom && footMeta) {
      const footOffsetY = plaqueMeta.bboxMinY - footMeta.heightY * 0.5 - 8;
      for (const side of footMeta.blok ? [0] : [-1, 1]) {
        const footHolder = new THREE.Group();
        const fMesh = new THREE.Mesh(footGeom, matBase);
        const fEdges = new THREE.LineSegments(footEdgesGeom, matEdgeLine);
        footHolder.add(fMesh, fEdges);
        footHolder.position.set(
          side * (footMeta.widthX * 0.5 + 4),
          pose === 'exploded' ? footOffsetY - 10 : footOffsetY,
          0
        );
        partRootGroup.add(footHolder);
      }
    }

    const hx = plaqueMeta.plaqueWidthMm * 0.55;
    const hy = plaqueMeta.plaqueLengthMm * 0.55;
    const addLaserOutline = (zHeight, hexColor) => {
      const pts = [
        new THREE.Vector3(-hx, -hy, zHeight),
        new THREE.Vector3(hx, -hy, zHeight),
        new THREE.Vector3(hx, hy, zHeight),
        new THREE.Vector3(-hx, hy, zHeight),
        new THREE.Vector3(-hx, -hy, zHeight)
      ];
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: hexColor, transparent: true, opacity: 0.75 }));
      if (pose === 'exploded') l.position.z = 20;
      partRootGroup.add(l);
    };
    addLaserOutline(slicerPlan.nfcPauseBedZ, 0xd89b38);
    addLaserOutline(slicerPlan.m600PauseBedZ, 0xe04f33);
  }
}

function populateScenePlate() {
  disposeGroupGeometries(plateRootGroup);
  if (!latestBuild) return;

  const { plaqueGeom, plaqueMeta, footGeom, slicerPlan, nesting } = latestBuild;
  rebuildPlateBedVisual(nesting.bedSizeMm, nesting.edgeMarginMm);

  const countToShow = state.platePreview === 'last'
    ? nesting.lastPlateCount
    : nesting.maxPerPlate;

  const activePlaques = nesting.plaques.slice(0, countToShow);
  const activeFeet = state.Urun_Tipi === 'Angled_Stand'
    ? nesting.feet.slice(0, countToShow * ((latestBuild.footMeta && latestBuild.footMeta.adet) || 2))
    : [];

  if (activePlaques.length > 0) {
    const instPlaque = new THREE.InstancedMesh(plaqueGeom, [matBase, matEmboss], activePlaques.length);
    instPlaque.userData.sharedGeom = true;
    const dummy = new THREE.Object3D();

    activePlaques.forEach((p, idx) => {
      dummy.position.set(p.originX, p.originY, 0);
      dummy.rotation.set(0, 0, (p.rotZDeg * Math.PI) / 180);
      dummy.updateMatrix();
      instPlaque.setMatrixAt(idx, dummy.matrix);

      const nfcRingG = new THREE.RingGeometry(plaqueMeta.nfcDiaMm * 0.46, plaqueMeta.nfcDiaMm * 0.50, 36);
      const nfcRingM = new THREE.MeshBasicMaterial({
        color: 0xd89b38,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(nfcRingG, nfcRingM);
      ring.position.set(p.nfcWorldX, p.nfcWorldY, slicerPlan.totalHeightMm + 0.12);
      plateRootGroup.add(ring);
    });
    instPlaque.instanceMatrix.needsUpdate = true;
    plateRootGroup.add(instPlaque);
  }

  if (footGeom && activeFeet.length > 0) {
    const instFeet = new THREE.InstancedMesh(footGeom, matBase, activeFeet.length);
    instFeet.userData.sharedGeom = true;
    const dummy = new THREE.Object3D();
    activeFeet.forEach((f, idx) => {
      dummy.position.set(f.cx, f.cy, 0);
      dummy.rotation.set(0, 0, (f.rotZDeg * Math.PI) / 180);
      dummy.updateMatrix();
      instFeet.setMatrixAt(idx, dummy.matrix);
    });
    instFeet.instanceMatrix.needsUpdate = true;
    plateRootGroup.add(instFeet);
  }
}

// ============================================================================
// 4. HUD, Z-PAUSE TIMELINE & B2B PRICING DOM UPDATES
// ============================================================================
function updateHudAndDom() {
  if (!latestBuild) return;
  const { qrData, slicerPlan, plaqueMeta, plaqueMetrology, manifoldCheck, nesting, pricing } = latestBuild;
  const q = pricing.activeQuote;

  const mBadge = document.getElementById('manifold-badge');
  if (manifoldCheck.isWatertight) {
    mBadge.textContent = `MANIFOLD: 0 AÇIK KENAR (100% SU GEÇİRMEZ)`;
    mBadge.className = 'manifold-badge ok';
  } else {
    mBadge.textContent = `KENAR KONTROL: ${manifoldCheck.boundaryEdges} AÇIK`;
    mBadge.className = 'manifold-badge warn';
  }

  document.getElementById('hud-nfc-pause').textContent =
    `KATMAN #${slicerPlan.nfcPauseLayer} · Z=${slicerPlan.nfcPauseBedZ.toFixed(2)}mm`;
  document.getElementById('hud-m600-pause').textContent =
    `KATMAN #${slicerPlan.m600PauseLayer} · Z=${slicerPlan.m600PauseBedZ.toFixed(2)}mm`;
  document.getElementById('hud-plate-cap').textContent =
    `${nesting.maxPerPlate} ADET / ${nesting.totalPlates} TABLA`;
  document.getElementById('hud-b2b-price').textContent =
    `${q.unitSaleNetTry.toFixed(2)} TL · Top: ${Math.round(q.totalNetTry).toLocaleString('tr-TR')} TL`;

  const qrVar = plaqueMeta.qrSizeMm > 0;
  document.getElementById('qr-meta-tag').textContent = qrVar
    ? `V${qrData.version}-${qrData.ecLevel} · ${qrData.size}×${qrData.size} (${plaqueMeta.modulePitchMm.toFixed(2)}mm)`
    : 'QR yok · yalnız NFC';

  qrUyarisiniGuncelle(qrVar ? plaqueMeta.modulePitchMm : null);

  const typeText = state.Urun_Tipi === 'Angled_Stand'
    ? (standBlokMu(state) ? 'Bloklu stand' : '68° Stand')
    : 'Anahtarlık';
  document.getElementById('vp-part-subtitle').textContent =
    `${typeText} · ${plaqueMeta.shapeType.replace('_', ' ')} (${state.En_Boy_Orani}) · ` +
    (qrVar ? `QR Adım: ${plaqueMeta.modulePitchMm.toFixed(2)}mm` : 'QR yok');
  document.getElementById('vp-part-dims').textContent =
    `${plaqueMeta.plaqueWidthMm.toFixed(1)} × ${plaqueMeta.plaqueLengthMm.toFixed(1)} × ${slicerPlan.totalHeightMm.toFixed(2)} mm`;
  document.getElementById('vp-part-vol').textContent =
    `Hacim: ${pricing.unitVolCm3.toFixed(2)} cm³ · Kütle: ${pricing.unitMassG.toFixed(2)} g`;

  document.getElementById('vp-plate-title').textContent =
    `[ GÖRÜNÜM B / ${nesting.bedSizeMm}×${nesting.bedSizeMm}mm ÇOKLU ÜRETİM TABLASI ]`;
  const shownCount = state.platePreview === 'last' ? nesting.lastPlateCount : nesting.maxPerPlate;
  document.getElementById('vp-plate-subtitle').textContent =
    state.platePreview === 'last'
      ? `Son Parti Tablası (${shownCount} Adet) · Toplam ${nesting.totalPlates} Tabla`
      : `Maksimum Otomatik Dizilim (${shownCount} Adet) · 3.0mm Nozzle Boşluğu`;
  document.getElementById('vp-plate-stats').textContent =
    `${nesting.maxPerPlate} Adet / Tabla · %${nesting.bedUtilizationPct} Alan Verimi`;
  document.getElementById('vp-plate-time').textContent =
    `Tam Tabla Süresi: ~${pricing.fullPlatePrintMin} dk`;

  document.getElementById('z-lbl-emboss').textContent =
    `Katman ${slicerPlan.m600PauseLayer}–${slicerPlan.totalLayers}`;
  document.getElementById('z-sub-emboss').textContent =
    `Z = ${slicerPlan.actualBaseMm.toFixed(2)} → ${slicerPlan.totalHeightMm.toFixed(2)} mm (${slicerPlan.embossLayers} Katman · 2. Renk)`;

  document.getElementById('z-callout-m600').textContent =
    `Katman #${slicerPlan.m600PauseLayer} Başlangıcı (Z = ${slicerPlan.m600PauseBedZ.toFixed(2)} mm)`;
  document.getElementById('z-ruler-m600').textContent =
    `Slicer Cetveli: ${slicerPlan.m600PauseSlicerRulerZ.toFixed(2)} mm · Stand ayakları bu katmandan önce biter`;

  document.getElementById('z-lbl-bridge').textContent =
    `Katman ${slicerPlan.nfcPauseLayer}–${slicerPlan.baseLayers}`;
  document.getElementById('z-sub-bridge').textContent =
    `Z = ${slicerPlan.zNfcTop.toFixed(2)} → ${slicerPlan.actualBaseMm.toFixed(2)} mm (${slicerPlan.topBridgeLayers} Katman Üst Köprü)`;

  document.getElementById('z-callout-nfc').textContent =
    `Katman #${slicerPlan.nfcPauseLayer} Başlangıcı (Z = ${slicerPlan.nfcPauseBedZ.toFixed(2)} mm)`;
  document.getElementById('z-ruler-nfc').textContent = plaqueMeta.nfcArkaCep
    ? `Arka cep Ø${plaqueMeta.nfcDiaMm.toFixed(1)}×${plaqueMeta.zNfcTop.toFixed(2)}mm · duraklatma yok, NFC çıkartması baskıdan sonra arkaya yapıştırılır`
    : `Slicer Cetveli: ${slicerPlan.nfcPauseSlicerRulerZ.toFixed(2)} mm · Ø${plaqueMeta.nfcDiaMm.toFixed(1)}×${slicerPlan.pocketHeightMm.toFixed(2)}mm yuvaya NFC bırakın`;

  document.getElementById('z-lbl-pocket').textContent =
    `Katman ${slicerPlan.bottomFloorLayers + 1}–${slicerPlan.bottomFloorLayers + slicerPlan.pocketLayers}`;
  document.getElementById('z-sub-pocket').textContent =
    `Z = ${slicerPlan.zNfcBottom.toFixed(2)} → ${slicerPlan.zNfcTop.toFixed(2)} mm (Ø${plaqueMeta.nfcDiaMm.toFixed(1)} × ${slicerPlan.pocketHeightMm.toFixed(2)} mm Cep)`;

  document.getElementById('z-lbl-floor').textContent =
    `Katman 1–${slicerPlan.bottomFloorLayers}`;
  document.getElementById('z-sub-floor').textContent =
    `Z = 0.00 → ${slicerPlan.zNfcBottom.toFixed(2)} mm (${slicerPlan.bottomFloorLayers} Katman Alt Kabuk)`;

  document.getElementById('m-vol-mass').textContent =
    `${pricing.unitVolCm3.toFixed(2)} cm³ / ${pricing.unitMassG.toFixed(2)} g`;
  document.getElementById('m-fil-split').textContent =
    `Taban ${pricing.baseMassG}g + QR ${pricing.embossMassG}g`;
  document.getElementById('m-tris').textContent =
    `${plaqueMetrology.triangleCount.toLocaleString('tr-TR')} Üçgen · 0 Açık`;
  document.getElementById('m-plates').textContent =
    `${nesting.maxPerPlate} Adet/Tabla × ${nesting.totalPlates} Tabla`;
  document.getElementById('m-hours').textContent =
    `${q.totalPrintHours} Saat (${q.totalFilamentKg} kg)`;
  document.getElementById('m-raw-cost').textContent =
    `${q.unitRawCostTry.toFixed(2)} TL (NFC: ${q.nfcTagUnitCostTry.toFixed(2)} TL)`;
  document.getElementById('m-unit-sale').textContent =
    `${q.unitSaleNetTry.toFixed(2)} TL (${q.discountLabel})`;
  document.getElementById('m-grand-total').textContent =
    `${q.grandTotalTry.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TL`;

  document.getElementById('lbl-dl-plate-sub').textContent =
    `${nesting.bedSizeMm}×${nesting.bedSizeMm}mm Çoklu Üretim STL (${nesting.maxPerPlate} Adet)`;

  const tiersEl = document.getElementById('b2b-tiers-grid');
  tiersEl.innerHTML = '';
  for (const t of pricing.tiers) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tier-cell';
    if (t.qty === state.Siparis_Adedi) {
      btn.style.borderColor = 'var(--accent-emerald)';
    }
    btn.innerHTML = `<span class="t-qty">${t.qty} ADET</span><span class="t-prc">${t.unitSaleNetTry.toFixed(2)} TL</span>`;
    btn.addEventListener('click', () => {
      state.Siparis_Adedi = t.qty;
      document.getElementById('rng-siparis-adedi').value = Math.min(1000, t.qty);
      document.getElementById('num-siparis-adedi').value = t.qty;
      rebuildAll();
    });
    tiersEl.appendChild(btn);
  }
}

// ============================================================================
// 5. CAMERA PROJECTION, VIEWS & RENDER LOOP
// ============================================================================
function syncOrthoFrustum(rig, width, height) {
  const aspect = Math.max(0.2, width / Math.max(1, height));
  const dist = rig.persp.position.distanceTo(rig.controls.target);
  const halfH = dist * Math.tan(THREE.MathUtils.degToRad(rig.persp.fov * 0.5));
  const halfW = halfH * aspect;
  rig.ortho.left = -halfW;
  rig.ortho.right = halfW;
  rig.ortho.top = halfH;
  rig.ortho.bottom = -halfH;
  rig.ortho.position.copy(rig.persp.position);
  rig.ortho.quaternion.copy(rig.persp.quaternion);
  rig.ortho.updateProjectionMatrix();
}

/** Parça kamerasını modele oturtur (bloklu stand ayaklıdan uzun; sabit kamera tepesini kesiyordu) */
function parcayiKadrajla() {
  const kutu = new THREE.Box3().setFromObject(partRootGroup);
  if (kutu.isEmpty()) return;
  const merkez = kutu.getCenter(new THREE.Vector3());
  const r = kutu.getSize(new THREE.Vector3()).length() * 0.5;
  const yon = new THREE.Vector3(0.52, -0.72, 0.46).normalize();
  const d = (r / Math.sin(THREE.MathUtils.degToRad(camRigPart.persp.fov * 0.5))) * 0.88;
  camRigPart.controls.target.copy(merkez);
  camRigPart.persp.position.copy(merkez).addScaledVector(yon, d);
  camRigPart.controls.update();
}

function setStandardCadView(viewName) {
  const applyToRig = (rig, radius, zCenter) => {
    rig.controls.target.set(0, 0, zCenter);
    if (viewName === 'iso') {
      rig.persp.position.set(radius * 0.78, -radius * 1.05, radius * 0.82 + zCenter);
    } else if (viewName === 'top') {
      rig.persp.position.set(0, -0.05, radius * 1.65 + zCenter);
    } else if (viewName === 'front') {
      rig.persp.position.set(0, -radius * 1.55, zCenter + 4);
    } else if (viewName === 'right') {
      rig.persp.position.set(radius * 1.55, 0, zCenter + 4);
    }
    rig.controls.update();
  };

  const pSpan = latestBuild ? Math.max(latestBuild.plaqueMeta.plaqueWidthMm, latestBuild.plaqueMeta.plaqueLengthMm) * 1.45 : 135;
  const pZ = (state.Urun_Tipi === 'Angled_Stand' && state.partPose === 'assembled') ? 28 : 4;
  applyToRig(camRigPart, pSpan, pZ);

  const bedSpan = latestBuild ? latestBuild.nesting.bedSizeMm * 1.15 : 260;
  applyToRig(camRigPlate, bedSpan, 0);
}

function renderViewportPane(paneEl, scene, rig, bgHex) {
  if (paneEl.offsetParent === null) return;
  const stageRect = sharedCanvas.getBoundingClientRect();
  const rect = paneEl.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;

  const left = Math.round(rect.left - stageRect.left);
  const bottom = Math.round(stageRect.bottom - rect.bottom);
  const width = Math.round(rect.width);
  const height = Math.round(rect.height);

  renderer.setViewport(left, bottom, width, height);
  renderer.setScissor(left, bottom, width, height);
  renderer.setClearColor(bgHex, 1);

  rig.controls.update();
  if (state.cameraProj === 'ortho') {
    syncOrthoFrustum(rig, width, height);
    renderer.render(scene, rig.ortho);
  } else {
    rig.persp.aspect = width / height;
    rig.persp.updateProjectionMatrix();
    renderer.render(scene, rig.persp);
  }
}

function animate() {
  requestAnimationFrame(animate);

  const stageRect = sharedCanvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(stageRect.width));
  const h = Math.max(1, Math.round(stageRect.height));
  if (sharedCanvas.width !== Math.round(w * renderer.getPixelRatio()) ||
      sharedCanvas.height !== Math.round(h * renderer.getPixelRatio())) {
    renderer.setSize(w, h, false);
  }

  renderer.setScissorTest(true);
  const bgPart = state.displayMode === 'blueprint'
    ? 0x07182b
    : (state.theme === 'light' ? 0xe4e0d6 : 0x0c0d10);
  const bgPlate = state.displayMode === 'blueprint'
    ? 0x061424
    : (state.theme === 'light' ? 0xdedad0 : 0x090a0d);

  renderViewportPane(vpPartEl, scenePart, camRigPart, bgPart);
  renderViewportPane(vpPlateEl, scenePlate, camRigPlate, bgPlate);
  renderer.setScissorTest(false);
}

// ============================================================================
// 6. DOWNLOAD & EXPORT HANDLERS
// ============================================================================
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function slugBaseName() {
  const t = state.Urun_Tipi === 'Angled_Stand' ? 'Stand' : 'Anahtarlik';
  return `NFC_QR_${t}_${state.Govde_Sekli}_${state.Taban_En_Boy_mm}mm`;
}

function exportUnitWatertightStl() {
  if (!latestBuild) return;
  const { plaqueGeom, plaqueMeta, footGeom, footMeta } = latestBuild;
  const parts = [{ geometry: plaqueGeom, matrix: null }];

  if (state.Urun_Tipi === 'Angled_Stand' && footGeom && footMeta) {
    const footY = plaqueMeta.bboxMinY - footMeta.heightY * 0.5 - 5.0;
    for (const side of footMeta.blok ? [0] : [-1, 1]) {
      const m = new THREE.Matrix4().makeTranslation(side * (footMeta.widthX * 0.5 + 3.0), footY, 0);
      parts.push({ geometry: footGeom, matrix: m });
    }
  }

  const stlBuf = buildBinaryStlBuffer(parts);
  triggerDownload(new Blob([stlBuf], { type: 'application/octet-stream' }), `${slugBaseName()}_Tekil_Uretim.stl`);
}

function exportFullPlateStl() {
  if (!latestBuild) return;
  const { plaqueGeom, footGeom, nesting } = latestBuild;
  const parts = [];

  for (const p of nesting.plaques) {
    const m = new THREE.Matrix4()
      .makeTranslation(p.originX, p.originY, 0)
      .multiply(new THREE.Matrix4().makeRotationZ((p.rotZDeg * Math.PI) / 180));
    parts.push({ geometry: plaqueGeom, matrix: m });
  }

  if (state.Urun_Tipi === 'Angled_Stand' && footGeom) {
    for (const f of nesting.feet) {
      const m = new THREE.Matrix4()
        .makeTranslation(f.cx, f.cy, 0)
        .multiply(new THREE.Matrix4().makeRotationZ((f.rotZDeg * Math.PI) / 180));
      parts.push({ geometry: footGeom, matrix: m });
    }
  }

  const stlBuf = buildBinaryStlBuffer(parts);
  triggerDownload(
    new Blob([stlBuf], { type: 'application/octet-stream' }),
    `${slugBaseName()}_Tabla_${nesting.bedSizeMm}mm_${nesting.maxPerPlate}Adet.stl`
  );
}

function exportAntetSvg() {
  if (!latestBuild) return;
  const svg = generateImalatAntetiSvg(
    state,
    latestBuild.qrData,
    latestBuild.plaqueMeta,
    latestBuild.slicerPlan,
    latestBuild.nesting,
    latestBuild.pricing
  );
  triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `Imalat_Anteti_${slugBaseName()}.svg`);
}

function exportB2BCsv() {
  if (!latestBuild) return;
  const csv = generateB2BPricingCsv(
    state,
    latestBuild.qrData,
    latestBuild.slicerPlan,
    latestBuild.nesting,
    latestBuild.pricing
  );
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `B2B_Maliyet_Teklifi_${slugBaseName()}_${state.Siparis_Adedi}Adet.csv`);
}

function exportObjFile() {
  if (!latestBuild) return;
  const exporter = new OBJExporter();
  const mesh = new THREE.Mesh(latestBuild.plaqueGeom);
  const objText = exporter.parse(mesh);
  triggerDownload(new Blob([objText], { type: 'text/plain;charset=utf-8' }), `${slugBaseName()}.obj`);
}

function exportGlbFile() {
  if (!latestBuild) return;
  const exporter = new GLTFExporter();
  exporter.parse(
    partRootGroup,
    (result) => {
      if (result instanceof ArrayBuffer) {
        triggerDownload(new Blob([result], { type: 'model/gltf-binary' }), `${slugBaseName()}.glb`);
      }
    },
    () => {},
    { binary: true }
  );
}

function exportDxfFile() {
  if (!latestBuild) return;
  const dxf = generateProfileDxf(latestBuild.plaqueMeta, latestBuild.qrData);
  triggerDownload(new Blob([dxf], { type: 'application/dxf;charset=utf-8' }), `${slugBaseName()}_2D.dxf`);
}

function exportScadFile() {
  if (!latestBuild) return;
  const scad = generateOpenScadScript(state, latestBuild.qrData, latestBuild.plaqueMeta, latestBuild.slicerPlan);
  triggerDownload(new Blob([scad], { type: 'text/plain;charset=utf-8' }), `${slugBaseName()}.scad`);
}

// ============================================================================
// 7. UI EVENT WIRING (3-TAB STUDIO, SHAPE CARDS, TYPOGRAPHY & QUICK D-PAD)
// ============================================================================
function bindSyncedSliderNumber(rangeId, numId, stateKey, isFloat = false) {
  const rng = document.getElementById(rangeId);
  const num = document.getElementById(numId);
  if (!rng || !num) return;

  const applyVal = (raw, fromRange) => {
    let v = isFloat ? parseFloat(raw) : parseInt(raw, 10);
    if (Number.isNaN(v)) return;
    const min = parseFloat(num.min);
    const max = parseFloat(num.max);
    v = Math.max(min, Math.min(max, v));
    state[stateKey] = v;
    if (fromRange) {
      if (stateKey === 'Katman_Yuksekligi_mm') num.value = v.toFixed(2);
      else if (isFloat) num.value = v.toFixed(1);
      else num.value = String(v);
    } else {
      rng.value = String(Math.min(parseFloat(rng.max), Math.max(parseFloat(rng.min), v)));
    }
    rebuildAll();
  };

  rng.addEventListener('input', () => applyVal(rng.value, true));
  num.addEventListener('change', () => applyVal(num.value, false));
}

function syncDomInputsFromState() {
  document.getElementById('inp-urun-tipi').value = state.Urun_Tipi;
  document.querySelectorAll('#seg-urun-tipi .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === state.Urun_Tipi);
  });

  document.querySelectorAll('#seg-stand-tipi .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.stand === state.Stand_Tipi);
  });
  const grpStand = document.getElementById('grp-stand-tipi');
  if (grpStand) grpStand.classList.toggle('nfc-gizli', state.Urun_Tipi !== 'Angled_Stand');
  const chkYildiz = document.getElementById('chk-yildiz');
  if (chkYildiz) chkYildiz.checked = state.Yildiz_Sirasi === 'Var';
  const chkNfcSimge = document.getElementById('chk-nfc-simge');
  if (chkNfcSimge) chkNfcSimge.checked = state.Alt_Simge === 'NFC_Dalga';
  const selNfcTip = document.getElementById('sel-nfc-tip');
  if (selNfcTip) selNfcTip.value = state.NFC_Yuva_Tipi || 'Ic_Yuva';

  document.getElementById('inp-qr-url').value = state.QR_Baglanti_URL;
  document.getElementById('inp-ust-baslik').value = state.Ust_Baslik_Metni;
  document.getElementById('inp-ust-baslik-2').value = state.Ust_Baslik_Metni;
  document.getElementById('inp-alt-metin').value = state.Alt_Metin || '';

  // Shape cards & aspect
  document.querySelectorAll('#shape-selector-grid .shape-card').forEach((c) => {
    c.classList.toggle('active', c.dataset.shape === state.Govde_Sekli);
  });
  document.getElementById('grp-corner-radius').style.opacity =
    state.Govde_Sekli === 'Yuvarlatilmis_Kare' ? '1' : '0.45';

  document.querySelectorAll('#seg-aspect .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.aspect === state.En_Boy_Orani);
  });

  document.getElementById('sel-border-style').value = state.Cerceve_Stili;
  document.getElementById('sel-lug-pos').value = state.Halka_Konumu;
  document.getElementById('sel-layout').value = state.Yerlesim_Duzeni;
  document.getElementById('sel-font').value = state.Yazi_Fontu;
  document.getElementById('sel-align').value = state.Yazi_Hizalama;
  document.getElementById('sel-icon').value = state.Sembol_Ikon;
  document.getElementById('sel-icon-pos').value = state.Ikon_Konumu;

  document.getElementById('clr-custom-base').value = state.baseHex;
  document.getElementById('clr-custom-emboss').value = state.embossHex;

  const pairs = [
    ['rng-taban-en-boy', 'num-taban-en-boy', state.Taban_En_Boy_mm],
    ['rng-taban-kalinlik', 'num-taban-kalinlik', state.Taban_Kalinligi_mm.toFixed(1)],
    ['rng-qr-kabartma', 'num-qr-kabartma', state.QR_Kabartma_mm.toFixed(1)],
    ['rng-katman-yukseklik', 'num-katman-yukseklik', state.Katman_Yuksekligi_mm.toFixed(2)],
    ['rng-nfc-cap', 'num-nfc-cap', state.NFC_Yuva_Capi_mm],
    ['rng-siparis-adedi', 'num-siparis-adedi', state.Siparis_Adedi],
    ['rng-tabla-boyutu', 'num-tabla-boyutu', state.Tabla_Boyutu_mm],
    ['rng-kose-radyus', 'num-kose-radyus', state.Kose_Radyus_mm],
    ['rng-qr-scale', 'num-qr-scale', state.QR_Olcek_Yuzde],
    ['rng-qr-off-x', 'num-qr-off-x', state.QR_Kaydir_X_mm],
    ['rng-qr-off-y', 'num-qr-off-y', state.QR_Kaydir_Y_mm],
    ['rng-txt-scale', 'num-txt-scale', state.Yazi_Boyut_Yuzde],
    ['rng-txt-off-x', 'num-txt-off-x', state.Yazi_Kaydir_X_mm],
    ['rng-txt-off-y', 'num-txt-off-y', state.Yazi_Kaydir_Y_mm],
    ['rng-logo-scale', 'num-logo-scale', state.Logo_Olcek_Yuzde],
    ['rng-logo-off-x', 'num-logo-off-x', state.Logo_Kaydir_X_mm],
    ['rng-logo-off-y', 'num-logo-off-y', state.Logo_Kaydir_Y_mm],
    ['rng-logo-esik', 'num-logo-esik', state.Logo_Esik]
  ];
  for (const [rId, nId, val] of pairs) {
    const rEl = document.getElementById(rId);
    const nEl = document.getElementById(nId);
    if (rEl && nEl) {
      rEl.value = val;
      nEl.value = val;
    }
  }

  document.querySelectorAll('.quick-beds .mini-chip').forEach((c) => {
    c.classList.toggle('active', Number(c.dataset.bed) === Number(state.Tabla_Boyutu_mm));
  });

  document.querySelectorAll('#seg-duzen [data-duzen]').forEach((b) => {
    b.classList.toggle('active', b.dataset.duzen === state.Duzen_Modu);
  });
  const ters = document.getElementById('chk-logo-ters');
  if (ters) ters.checked = !!state.Logo_Ters;
  duzenGorunumu();
}

/** Düzende olmayan öğenin ayarları gizlenir (QR'sız düzende QR ayarları vb.) */
const DUZEN_GRUPLARI = {
  qr: [
    '.param-group:has(#sel-layout)',
    '.param-group:has(#rng-qr-scale)',
    '.param-group:has(#rng-qr-off-x)',
    '.param-group:has(#rng-qr-off-y)',
    '.nudge-target[data-ntarget="qr"]'
  ],
  // Başlık, logo yüklenmediyse monogramın harflerini de verir
  baslik: ['.param-group:has(#inp-ust-baslik)'],
  yazi: [
    '.param-group:has(#inp-alt-metin)',
    '.param-group:has(#chk-yildiz)',
    '.two-col-row:has(#sel-font)',
    '.param-group:has(#rng-txt-scale)',
    '.param-group:has(#rng-txt-off-x)',
    '.param-group:has(#rng-txt-off-y)',
    '.nudge-target[data-ntarget="txt"]'
  ],
  logo: [
    '#grp-logo',
    '.param-group:has(#rng-logo-esik)',
    '.param-group:has(#rng-logo-scale)',
    '.param-group:has(#rng-logo-off-x)',
    '.param-group:has(#rng-logo-off-y)'
  ],
  simge: ['.two-col-row:has(#sel-icon)']
};

function duzenGorunumu() {
  const f = duzenBayraklari(state);
  const acik = { qr: f.qr, yazi: f.yazi, baslik: f.yazi || (f.logo && !logoGorsel), logo: f.logo, simge: !f.logo };
  for (const [ad, seciciler] of Object.entries(DUZEN_GRUPLARI)) {
    for (const s of seciciler) {
      document.querySelectorAll(s).forEach((el) => el.classList.toggle('nfc-gizli', !acik[ad]));
    }
  }
  document.documentElement.dataset.duzen = f.mod;
  renkUyarisiniGuncelle();
}

function initUiListeners() {
  // Left Studio 3-Tab Switcher
  document.querySelectorAll('.studio-tabs .st-tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      document.querySelectorAll('.studio-tabs .st-tab').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
      tabBtn.classList.add('active');
      document.getElementById(tabBtn.dataset.tab).classList.add('active');
    });
  });

  // Core & Customization Sliders
  bindSyncedSliderNumber('rng-taban-en-boy', 'num-taban-en-boy', 'Taban_En_Boy_mm', false);
  bindSyncedSliderNumber('rng-taban-kalinlik', 'num-taban-kalinlik', 'Taban_Kalinligi_mm', true);
  bindSyncedSliderNumber('rng-qr-kabartma', 'num-qr-kabartma', 'QR_Kabartma_mm', true);
  bindSyncedSliderNumber('rng-katman-yukseklik', 'num-katman-yukseklik', 'Katman_Yuksekligi_mm', true);
  bindSyncedSliderNumber('rng-nfc-cap', 'num-nfc-cap', 'NFC_Yuva_Capi_mm', true);
  bindSyncedSliderNumber('rng-siparis-adedi', 'num-siparis-adedi', 'Siparis_Adedi', false);
  bindSyncedSliderNumber('rng-tabla-boyutu', 'num-tabla-boyutu', 'Tabla_Boyutu_mm', false);
  bindSyncedSliderNumber('rng-kose-radyus', 'num-kose-radyus', 'Kose_Radyus_mm', true);
  bindSyncedSliderNumber('rng-qr-scale', 'num-qr-scale', 'QR_Olcek_Yuzde', false);
  bindSyncedSliderNumber('rng-qr-off-x', 'num-qr-off-x', 'QR_Kaydir_X_mm', true);
  bindSyncedSliderNumber('rng-qr-off-y', 'num-qr-off-y', 'QR_Kaydir_Y_mm', true);
  bindSyncedSliderNumber('rng-txt-scale', 'num-txt-scale', 'Yazi_Boyut_Yuzde', false);
  bindSyncedSliderNumber('rng-txt-off-x', 'num-txt-off-x', 'Yazi_Kaydir_X_mm', true);
  bindSyncedSliderNumber('rng-txt-off-y', 'num-txt-off-y', 'Yazi_Kaydir_Y_mm', true);
  bindSyncedSliderNumber('rng-logo-scale', 'num-logo-scale', 'Logo_Olcek_Yuzde', false);
  bindSyncedSliderNumber('rng-logo-off-x', 'num-logo-off-x', 'Logo_Kaydir_X_mm', true);
  bindSyncedSliderNumber('rng-logo-off-y', 'num-logo-off-y', 'Logo_Kaydir_Y_mm', true);
  bindSyncedSliderNumber('rng-logo-esik', 'num-logo-esik', 'Logo_Esik', false);

  // Düzen: QR + yazı / QR + logo / yalnız logo / logo + yazı
  document.querySelectorAll('#seg-duzen [data-duzen]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.Duzen_Modu = btn.dataset.duzen;
      syncDomInputsFromState();
      rebuildAll();
    });
  });

  // Logo yükleme (PNG / JPG / SVG)
  document.getElementById('btn-logo-yukle').addEventListener('click', () => document.getElementById('inp-logo').click());
  document.getElementById('inp-logo').addEventListener('change', async (e) => {
    const el = e.target;
    const dosya = el.files && el.files[0];
    if (!dosya) return;
    try {
      logoGorsel = await gorselYukle(dosya);
      logoAdi = dosya.name;
    } catch (err) {
      logoDurumYaz('Bu dosya açılamadı. PNG, JPG ya da SVG deneyin.', true);
      return;
    }
    logoMaskeOnbellek = { anahtar: '', maske: null };
    // Müşteri logo yükledi ama düzende logo yok: logoyu hemen görsün (kayıttan geri yüklemede değil)
    if (!el.__adjyYukleniyor && !duzenBayraklari(state).logo) state.Duzen_Modu = 'QR_Logo';
    syncDomInputsFromState();
    rebuildAll();
  });
  document.getElementById('chk-logo-ters').addEventListener('change', (e) => {
    state.Logo_Ters = e.target.checked;
    rebuildAll();
  });

  // Urun_Tipi Toggle
  document.querySelectorAll('#seg-urun-tipi .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.Urun_Tipi = btn.dataset.val;
      if (state.Urun_Tipi === 'Keychain' && state.Halka_Konumu === 'Yok') {
        state.Halka_Konumu = 'Ust_Orta';
      } else if (state.Urun_Tipi === 'Angled_Stand') {
        state.Halka_Konumu = 'Yok';
      }
      syncDomInputsFromState();
      rebuildAll();
      parcayiKadrajla();
    });
  });

  // Stand tabanı: yarıklı blok ya da iki geçmeli ayak
  document.querySelectorAll('#seg-stand-tipi .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.Stand_Tipi = btn.dataset.stand;
      syncDomInputsFromState();
      rebuildAll();
      parcayiKadrajla();
    });
  });

  // Beş yıldız sırası ve alt yazıdaki NFC simgesi
  document.getElementById('chk-yildiz').addEventListener('change', (e) => {
    state.Yildiz_Sirasi = e.target.checked ? 'Var' : 'Yok';
    rebuildAll();
  });
  document.getElementById('chk-nfc-simge').addEventListener('change', (e) => {
    state.Alt_Simge = e.target.checked ? 'NFC_Dalga' : 'Yok';
    rebuildAll();
  });
  document.getElementById('sel-nfc-tip').addEventListener('change', (e) => {
    state.NFC_Yuva_Tipi = e.target.value;
    rebuildAll();
  });

  // Shape Selector Cards
  document.querySelectorAll('#shape-selector-grid .shape-card').forEach((card) => {
    card.addEventListener('click', () => {
      state.Govde_Sekli = card.dataset.shape;
      syncDomInputsFromState();
      rebuildAll();
    });
  });

  // Aspect Ratio
  document.querySelectorAll('#seg-aspect .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.En_Boy_Orani = btn.dataset.aspect;
      syncDomInputsFromState();
      rebuildAll();
    });
  });

  // Select Dropdowns (Border, Keyhole, Layout, Font, Align, Icon, IconPos)
  const selectMap = [
    ['sel-border-style', 'Cerceve_Stili'],
    ['sel-lug-pos', 'Halka_Konumu'],
    ['sel-layout', 'Yerlesim_Duzeni'],
    ['sel-font', 'Yazi_Fontu'],
    ['sel-align', 'Yazi_Hizalama'],
    ['sel-icon', 'Sembol_Ikon'],
    ['sel-icon-pos', 'Ikon_Konumu']
  ];
  for (const [id, key] of selectMap) {
    document.getElementById(id).addEventListener('change', (e) => {
      state[key] = e.target.value;
      rebuildAll();
    });
  }

  // Live Text / URL Debounced Rebuild (keeping Tab 1 & Tab 3 title inputs synced)
  let textTimer = null;
  const scheduleTextRebuild = () => {
    clearTimeout(textTimer);
    textTimer = setTimeout(() => rebuildAll(), 80);
  };
  document.getElementById('inp-qr-url').addEventListener('input', (e) => {
    state.QR_Baglanti_URL = e.target.value;
    scheduleTextRebuild();
  });
  document.getElementById('inp-ust-baslik').addEventListener('input', (e) => {
    state.Ust_Baslik_Metni = e.target.value;
    document.getElementById('inp-ust-baslik-2').value = e.target.value;
    scheduleTextRebuild();
  });
  document.getElementById('inp-ust-baslik-2').addEventListener('input', (e) => {
    state.Ust_Baslik_Metni = e.target.value;
    document.getElementById('inp-ust-baslik').value = e.target.value;
    scheduleTextRebuild();
  });
  document.getElementById('inp-alt-metin').addEventListener('input', (e) => {
    state.Alt_Metin = e.target.value;
    scheduleTextRebuild();
  });

  // Reset Position Offsets Button
  document.getElementById('btn-reset-offsets').addEventListener('click', () => {
    state.QR_Olcek_Yuzde = 88;
    state.QR_Kaydir_X_mm = 0;
    state.QR_Kaydir_Y_mm = 0;
    state.Yazi_Boyut_Yuzde = 100;
    state.Yazi_Kaydir_X_mm = 0;
    state.Yazi_Kaydir_Y_mm = 0;
    state.Logo_Olcek_Yuzde = 100;
    state.Logo_Kaydir_X_mm = 0;
    state.Logo_Kaydir_Y_mm = 0;
    syncDomInputsFromState();
    rebuildAll();
  });

  // Floating On-Viewport Quick Nudge D-Pad
  document.querySelectorAll('.nudge-target').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nudge-target').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.nudgeTarget = btn.dataset.ntarget;
    });
  });

  document.querySelectorAll('.nudge-pad button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = btn.dataset.ndir;
      const step = 2.0;
      const xKey = state.nudgeTarget === 'qr' ? 'QR_Kaydir_X_mm' : 'Yazi_Kaydir_X_mm';
      const yKey = state.nudgeTarget === 'qr' ? 'QR_Kaydir_Y_mm' : 'Yazi_Kaydir_Y_mm';
      const lim = state.nudgeTarget === 'qr' ? 30 : 25;

      if (dir === 'center') {
        state[xKey] = 0;
        state[yKey] = 0;
      } else if (dir === 'left') {
        state[xKey] = Math.max(-lim, state[xKey] - step);
      } else if (dir === 'right') {
        state[xKey] = Math.min(lim, state[xKey] + step);
      } else if (dir === 'up') {
        state[yKey] = Math.min(lim, state[yKey] + step);
      } else if (dir === 'down') {
        state[yKey] = Math.max(-lim, state[yKey] - step);
      }
      syncDomInputsFromState();
      rebuildAll();
    });
  });

  // Quick Bed Size Chips
  document.querySelectorAll('.quick-beds .mini-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.Tabla_Boyutu_mm = Number(chip.dataset.bed);
      syncDomInputsFromState();
      rebuildAll();
    });
  });

  // Presets
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      Object.assign(state, p);
      state.partPose = 'assembled';
      document.querySelectorAll('#vp-part .pose-btn').forEach((b) => b.classList.remove('active'));
      document.getElementById('btn-pose-assembled').classList.add('active');
      syncDomInputsFromState();
      rebuildAll();
      parcayiKadrajla();
    });
  });

  // Material, Color Swatches & Custom Color Pickers
  document.getElementById('sel-material').addEventListener('change', (e) => {
    state.Malzeme_Tipi = e.target.value;
    rebuildAll();
  });

  document.querySelectorAll('#color-pair-swatches .swatch-pair').forEach((sw) => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('#color-pair-swatches .swatch-pair').forEach((s) => s.classList.remove('active'));
      sw.classList.add('active');
      state.baseHex = sw.dataset.base;
      state.embossHex = sw.dataset.emboss;
      document.getElementById('clr-custom-base').value = state.baseHex;
      document.getElementById('clr-custom-emboss').value = state.embossHex;
      updateMaterialDisplayModes();
    });
  });

  document.getElementById('clr-custom-base').addEventListener('input', (e) => {
    state.baseHex = e.target.value;
    document.querySelectorAll('#color-pair-swatches .swatch-pair').forEach((s) => s.classList.remove('active'));
    updateMaterialDisplayModes();
  });
  document.getElementById('clr-custom-emboss').addEventListener('input', (e) => {
    state.embossHex = e.target.value;
    document.querySelectorAll('#color-pair-swatches .swatch-pair').forEach((s) => s.classList.remove('active'));
    updateMaterialDisplayModes();
  });

  // Layout Split / Part / Plate
  const stageEl = document.getElementById('viewports-stage');
  document.querySelectorAll('[data-layout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-layout]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.layoutMode = btn.dataset.layout;
      stageEl.className = `viewports-stage layout-${state.layoutMode}`;
    });
  });

  // Display Modes
  document.querySelectorAll('[data-display]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-display]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.displayMode = btn.dataset.display;
      updateMaterialDisplayModes();
    });
  });

  // Camera Projection & Views
  const projBtn = document.getElementById('btn-cam-proj');
  projBtn.addEventListener('click', () => {
    state.cameraProj = state.cameraProj === 'persp' ? 'ortho' : 'persp';
    projBtn.textContent = state.cameraProj === 'persp' ? 'PERSPEKTİF' : 'ORTOGRAFİK';
    projBtn.classList.toggle('active', state.cameraProj === 'ortho');
  });

  document.querySelectorAll('[data-camview]').forEach((btn) => {
    btn.addEventListener('click', () => setStandardCadView(btn.dataset.camview));
  });

  // Part Pose Toggles
  const setPose = (pose, btnId) => {
    state.partPose = pose;
    document.querySelectorAll('#vp-part .pose-btn').forEach((b) => b.classList.remove('active'));
    document.getElementById(btnId).classList.add('active');
    populateScenePart();
    parcayiKadrajla();
  };
  document.getElementById('btn-pose-assembled').addEventListener('click', () => setPose('assembled', 'btn-pose-assembled'));
  document.getElementById('btn-pose-flat').addEventListener('click', () => setPose('flat', 'btn-pose-flat'));
  document.getElementById('btn-pose-exploded').addEventListener('click', () => setPose('exploded', 'btn-pose-exploded'));

  // Plate Preview Toggles
  document.getElementById('btn-plate-full').addEventListener('click', () => {
    state.platePreview = 'full';
    document.getElementById('btn-plate-full').classList.add('active');
    document.getElementById('btn-plate-order').classList.remove('active');
    populateScenePlate();
    updateHudAndDom();
  });
  document.getElementById('btn-plate-order').addEventListener('click', () => {
    state.platePreview = 'last';
    document.getElementById('btn-plate-order').classList.add('active');
    document.getElementById('btn-plate-full').classList.remove('active');
    populateScenePlate();
    updateHudAndDom();
  });

  // Cross-Section Clipping Controls
  const clipSel = document.getElementById('sel-clip-axis');
  const clipRng = document.getElementById('rng-clip-offset');
  const clipLbl = document.getElementById('lbl-clip-val');

  const syncClipUi = () => {
    if (state.clipAxis === 'none') {
      clipRng.disabled = true;
      clipLbl.textContent = 'KAPALI';
    } else {
      clipRng.disabled = false;
      clipLbl.textContent = `${state.clipAxis.toUpperCase()} = ${Number(state.clipOffset).toFixed(2)} mm`;
    }
    updateMaterialDisplayModes();
  };

  clipSel.addEventListener('change', () => {
    state.clipAxis = clipSel.value;
    if (state.clipAxis === 'z') {
      if (state.partPose === 'assembled' && state.Urun_Tipi === 'Angled_Stand') {
        setPose('flat', 'btn-pose-flat');
      }
      state.clipOffset = latestBuild ? latestBuild.slicerPlan.nfcPauseBedZ : 2.0;
      clipRng.min = '0';
      clipRng.max = latestBuild ? (latestBuild.slicerPlan.totalHeightMm + 0.5).toFixed(2) : '5';
      clipRng.step = '0.05';
      clipRng.value = String(state.clipOffset);
    } else if (state.clipAxis !== 'none') {
      state.clipOffset = 0;
      const span = latestBuild ? Math.max(latestBuild.plaqueMeta.plaqueWidthMm, latestBuild.plaqueMeta.plaqueLengthMm) * 0.6 : 50;
      clipRng.min = (-span).toFixed(1);
      clipRng.max = span.toFixed(1);
      clipRng.step = '0.5';
      clipRng.value = '0';
    }
    syncClipUi();
  });

  clipRng.addEventListener('input', () => {
    state.clipOffset = parseFloat(clipRng.value);
    syncClipUi();
  });

  document.getElementById('btn-jump-nfc').addEventListener('click', () => {
    if (!latestBuild) return;
    setPose('flat', 'btn-pose-flat');
    state.clipAxis = 'z';
    clipSel.value = 'z';
    const midNfc = +(0.5 * (latestBuild.slicerPlan.zNfcBottom + latestBuild.slicerPlan.zNfcTop)).toFixed(2);
    state.clipOffset = midNfc;
    clipRng.min = '0';
    clipRng.max = (latestBuild.slicerPlan.totalHeightMm + 0.5).toFixed(2);
    clipRng.step = '0.05';
    clipRng.value = String(midNfc);
    syncClipUi();
  });

  document.getElementById('btn-jump-m600').addEventListener('click', () => {
    if (!latestBuild) return;
    setPose('flat', 'btn-pose-flat');
    state.clipAxis = 'z';
    clipSel.value = 'z';
    const zM600 = latestBuild.slicerPlan.m600PauseBedZ;
    state.clipOffset = zM600;
    clipRng.min = '0';
    clipRng.max = (latestBuild.slicerPlan.totalHeightMm + 0.5).toFixed(2);
    clipRng.step = '0.05';
    clipRng.value = String(zM600);
    syncClipUi();
  });

  // Theme Toggle
  document.getElementById('btn-theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    updateMaterialDisplayModes();
    if (latestBuild) rebuildPlateBedVisual(latestBuild.nesting.bedSizeMm, latestBuild.nesting.edgeMarginMm);
  });

  // Antet Modal Preview
  const modalEl = document.getElementById('antet-modal');
  const openAntetModal = () => {
    if (!latestBuild) return;
    const svg = generateImalatAntetiSvg(
      state,
      latestBuild.qrData,
      latestBuild.plaqueMeta,
      latestBuild.slicerPlan,
      latestBuild.nesting,
      latestBuild.pricing
    );
    document.getElementById('antet-svg-container').innerHTML = svg;
    modalEl.classList.remove('hidden');
  };
  document.getElementById('btn-preview-antet').addEventListener('click', openAntetModal);
  document.getElementById('btn-modal-close').addEventListener('click', () => modalEl.classList.add('hidden'));
  document.getElementById('btn-modal-dl-svg').addEventListener('click', exportAntetSvg);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') modalEl.classList.add('hidden');
  });

  // Exports
  document.getElementById('btn-export-stl').addEventListener('click', exportUnitWatertightStl);
  document.getElementById('btn-dl-stl-unit').addEventListener('click', exportUnitWatertightStl);
  document.getElementById('btn-dl-stl-plate').addEventListener('click', exportFullPlateStl);
  document.getElementById('btn-dl-antet-svg').addEventListener('click', exportAntetSvg);
  document.getElementById('btn-dl-b2b-csv').addEventListener('click', exportB2BCsv);
  document.getElementById('btn-dl-obj').addEventListener('click', exportObjFile);
  document.getElementById('btn-dl-glb').addEventListener('click', exportGlbFile);
  document.getElementById('btn-dl-dxf').addEventListener('click', exportDxfFile);
  document.getElementById('btn-dl-scad').addEventListener('click', exportScadFile);
}

// ============================================================================
// 8. BOOTSTRAP
// ============================================================================
syncDomInputsFromState();
initUiListeners();
// Taban bloğu ve plaka dili manifold-3d ile kurulur. Dinleyiciler önce bağlanır:
// köprü sayfa yüklenince görünüm düğmesine tıklıyor, bu bekleme onu kaçırmamalı.
await geoHazir();
geoTamam = true;
rebuildAll();
parcayiKadrajla();
animate();

// ADJY: 2B yerleşim düzenleyicisi (adjy.js → yerlesim2b) plakanın yüzünü buradan okur
window.__ADJY_NFC = {
  yerlesim: () => designLayoutPreview(state),
  durum: state,
  /** Yüzdeki (x, y) mm noktasının dünyadaki yeri [x, y, z] (adım iğneleri için) */
  dunyaNoktasi: (x, y) => {
    if (!parcaPlakaMesh || !latestBuild) return null;
    parcaPlakaMesh.updateWorldMatrix(true, false);
    const p = new THREE.Vector3(x, y, latestBuild.slicerPlan.totalHeightMm).applyMatrix4(parcaPlakaMesh.matrixWorld);
    return [p.x, p.y, p.z];
  },
  /** Denetim için plaka ağı ve ölçüleri */
  geometri: () => (latestBuild ? latestBuild.plaqueGeom : null),
  meta: () => (latestBuild ? latestBuild.plaqueMeta : null),
  /** Taban bloğu (ya da ayak) ağı, ölçüleri ve plakanın bloktaki yeri */
  taban: () => (latestBuild && latestBuild.footGeom ? { geometri: latestBuild.footGeom, meta: latestBuild.footMeta } : null),
  /** Gösterilen QR uyarısı (boşsa sorun yok) */
  uyari: () => qrUyariMetni
};
