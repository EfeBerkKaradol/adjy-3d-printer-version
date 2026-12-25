// ==========================================
// SLICER TAHMİN MOTORU
//
// Yüklenen STL modelinin hacim/yüzey alanı verisinden
// filament ağırlığı, baskı süresi ve fiyat tahmini üretir.
//
// Mantık (gerçek slicer yaklaşımı):
//   kabukHacmi   = yüzeyAlanı × duvarKalınlığı (model hacmiyle sınırlı)
//   içHacim      = toplamHacim - kabukHacmi
//   filamentHacmi = kabukHacmi + içHacim × dolulukOranı
//   ağırlık      = filamentHacmi × malzemeYoğunluğu × fireKatsayısı
// ==========================================

import { BUILD, MARGIN, OVERHEAD, RAW, machineRateFor, setupFeeFor } from "./production";

// --- Dosya ve boyut sınırları (referans servisle birebir) ---
export const ACCEPTED_EXTENSIONS = [".stl"];
export const MAX_FILE_SIZE_MB = 25;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
export const MAX_MODEL_DIMENSION_MM = BUILD.maxMm;

// Dosya limitini aşan müşteriler için alternatif teklif kanalı
export const BIG_FILE_CONTACT_EMAIL = "info@adjy3d.com";

// --- Baskı sabitleri ---
const WALL_THICKNESS_MM = 1.2; // 3 çevre duvarı × 0.4mm nozzle
const WASTE_FACTOR = 1.05; // %5 fire (purge, brim, ilk katman)
const SETUP_TIME_MIN = 8; // tabla ısıtma + kalibrasyon
const LAYER_OVERHEAD_SEC = 2; // katman başına hareket/geri çekme kaybı

// ==========================================
// FİYAT SABİTLERİ
//
// Fiyatı etkileyen TÜM ayarlar buradan düzenlenir.
// Çarpan (multiplier) mantığı: 1 = fiyata etkisi yok,
// 1.2 = %20 zam, 0.9 = %10 indirim.
//
// Çarpanlar minimum fiyat tabanından SONRA uygulanır;
// böylece küçük modellerde de seçenek değişimi fiyata yansır.
//
// Seçenek bazlı çarpanlar aşağıdaki listelerde:
//   - Baskı kalitesi  → LAYER_HEIGHTS[].priceMultiplier
//   - Doluluk oranı   → INFILL_PRICE_MULTIPLIERS
//   - Malzeme         → MATERIALS[].priceMultiplier (+ pricePerGram)
//   - Renk            → FILAMENT_COLORS[].priceMultiplier
//   - Adet indirimi   → QUANTITY_DISCOUNTS
// ==========================================
// Makine ücreti ve hazırlık artık ölçüye göre:
// bkz. machineRateFor / setupFeeFor
const MIN_UNIT_PRICE = 40; // ₺ minimum birim fiyat
export const VAT_RATE = 0.2; // KDV %20 (lib/production ile aynı)

// --- Malzemeler ---
export interface Material {
  id: string;
  name: string;
  density: number; // g/cm³
  pricePerGram: number; // ₺/g
  priceMultiplier: number; // birim fiyat çarpanı (1 = etkisiz)
  description: string;
}

// Gram fiyatı tek kaynaktan: lib/production.
// Burada 4 ₺/g yazıyordu, gerçeği 0,85 ₺/g (850 ₺/kg).
// Aradaki fark kâr marjıydı ve ayarlanamıyordu; marj artık
// ayrı bir sayı, ham madde ise gerçek fiyatı.
const PRICE_PER_GRAM = RAW.filament;

export const MATERIALS: Material[] = [
  { id: "pla", name: "PLA", density: 1.24, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Genel kullanım, kolay baskı" },
  { id: "silk-pla", name: "Silk PLA", density: 1.24, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Parlak ipeksi yüzey" },
  { id: "star-pla", name: "Star PLA (Simli)", density: 1.24, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Simli dekoratif görünüm" },
  { id: "glow-pla", name: "Ultra-Glow PLA", density: 1.3, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Karanlıkta parlar" },
  { id: "abs", name: "ABS", density: 1.04, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Isıya dayanıklı, mukavemetli" },
  { id: "petg", name: "PETG", density: 1.27, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Darbe ve neme dayanıklı" },
  { id: "petg-cf", name: "PETG-CF", density: 1.3, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Karbon fiber takviyeli PETG" },
  { id: "tpu", name: "TPU (95A)", density: 1.21, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Esnek, kauçuk benzeri" },
  { id: "asa", name: "ASA", density: 1.07, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "UV dayanımlı, dış mekan" },
  { id: "pla-cf", name: "PLA-CF", density: 1.29, pricePerGram: PRICE_PER_GRAM, priceMultiplier: 1, description: "Karbon fiber takviyeli PLA" },
];

// --- Katman yükseklikleri (baskı kalitesi) ---
export interface LayerHeightOption {
  value: number; // mm
  label: string;
  hint: string; // müşteri dostu açıklama (teknik olmayan)
  flowRate: number; // mm³/s ortalama ekstrüzyon debisi
  priceMultiplier: number; // birim fiyat çarpanı (1 = etkisiz)
}

export const LAYER_HEIGHTS: LayerHeightOption[] = [
  { value: 0.2, label: "Yüksek", hint: "Detaylı · yavaş · daha pahalı", flowRate: 13, priceMultiplier: 1.3 },
  { value: 0.4, label: "Orta", hint: "Dengeli", flowRate: 20, priceMultiplier: 1.15 },
  { value: 0.6, label: "Standart", hint: "Hızlı · ekonomik · büyük yüzey", flowRate: 28, priceMultiplier: 1 },
];

export function getLayerPriceMultiplier(layerHeight: number): number {
  return LAYER_HEIGHTS.find((l) => l.value === layerHeight)?.priceMultiplier ?? 1;
}

// --- Doluluk oranları ---
export const INFILL_OPTIONS = [20, 30, 40, 50, 60, 70, 80, 90, 100];

// Doluluk oranı birim fiyat çarpanları (malzeme artışına ek olarak uygulanır)
export const INFILL_PRICE_MULTIPLIERS: Record<number, number> = {
  20: 1,
  30: 1.03,
  40: 1.06,
  50: 1.09,
  60: 1.12,
  70: 1.15,
  80: 1.18,
  90: 1.21,
  100: 1.25,
};

export function getInfillPriceMultiplier(infillPercent: number): number {
  return INFILL_PRICE_MULTIPLIERS[infillPercent] ?? 1;
}

// --- Renkler ---
export interface FilamentColor {
  id: string;
  name: string;
  hex: string;
  priceMultiplier: number; // birim fiyat çarpanı (1 = etkisiz)
}

export const FILAMENT_COLORS: FilamentColor[] = [
  { id: "siyah", name: "Siyah", hex: "#2b2b2b", priceMultiplier: 1 },
  { id: "beyaz", name: "Beyaz", hex: "#f2f2f2", priceMultiplier: 1 },
  { id: "gri", name: "Gri", hex: "#9ca3af", priceMultiplier: 1 },
  { id: "kirmizi", name: "Kırmızı", hex: "#dc2626", priceMultiplier: 1 },
  { id: "turuncu", name: "Turuncu", hex: "#f97316", priceMultiplier: 1 },
  { id: "sari", name: "Sarı", hex: "#eab308", priceMultiplier: 1 },
  { id: "yesil", name: "Yeşil", hex: "#16a34a", priceMultiplier: 1 },
  { id: "mavi", name: "Mavi", hex: "#2563eb", priceMultiplier: 1 },
  { id: "mor", name: "Mor", hex: "#7c3aed", priceMultiplier: 1 },
];

export function getColorPriceMultiplier(colorId: string): number {
  return FILAMENT_COLORS.find((c) => c.id === colorId)?.priceMultiplier ?? 1;
}

// --- Adet bazlı indirim tablosu (referans servisle birebir) ---
export interface DiscountTier {
  minQty: number;
  maxQty: number | null;
  rate: number; // 0-1
}

export const QUANTITY_DISCOUNTS: DiscountTier[] = [
  { minQty: 1, maxQty: 9, rate: 0 },
  { minQty: 10, maxQty: 49, rate: 0.05 },
  { minQty: 50, maxQty: 199, rate: 0.1 },
  { minQty: 200, maxQty: 499, rate: 0.15 },
  { minQty: 500, maxQty: 999, rate: 0.2 },
  { minQty: 1000, maxQty: 1999, rate: 0.25 },
  { minQty: 2000, maxQty: null, rate: 0.3 },
];

export function getDiscountRate(quantity: number): number {
  const tier = QUANTITY_DISCOUNTS.find(
    (t) => quantity >= t.minQty && (t.maxQty === null || quantity <= t.maxQty)
  );
  return tier?.rate ?? 0;
}

// ==========================================
// MESH ANALİZİ
// STL geometrisinin pozisyon verisinden hacim (mm³),
// yüzey alanı (mm²) hesaplar. İndekssiz üçgen soup
// (STLLoader çıktısı) ile çalışır.
// ==========================================

export interface MeshStats {
  volumeMm3: number;
  areaMm2: number;
  triangleCount: number;
}

export function analyzeMeshPositions(positions: ArrayLike<number>): MeshStats {
  let volume = 0;
  let area = 0;
  const triCount = Math.floor(positions.length / 9);

  for (let i = 0; i < triCount * 9; i += 9) {
    const ax = positions[i], ay = positions[i + 1], az = positions[i + 2];
    const bx = positions[i + 3], by = positions[i + 4], bz = positions[i + 5];
    const cx = positions[i + 6], cy = positions[i + 7], cz = positions[i + 8];

    // İşaretli tetrahedron hacmi: (a · (b × c)) / 6
    volume +=
      (ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx)) / 6;

    // Üçgen alanı: |AB × AC| / 2
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    area += Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
  }

  return {
    volumeMm3: Math.abs(volume),
    areaMm2: area,
    triangleCount: triCount,
  };
}

// ==========================================
// BASKI TAHMİNİ
// ==========================================

export interface PrintEstimateInput {
  volumeMm3: number;
  areaMm2: number;
  heightMm: number; // baskı yönündeki yükseklik (katman sayısı için)
  infillPercent: number;
  layerHeight: number;
  materialId: string;
}

export interface PrintEstimate {
  filamentVolumeMm3: number;
  weightGrams: number;
  printTimeMinutes: number;
}

export function estimatePrint(input: PrintEstimateInput): PrintEstimate {
  const material = MATERIALS.find((m) => m.id === input.materialId) ?? MATERIALS[0];
  const layer = LAYER_HEIGHTS.find((l) => l.value === input.layerHeight) ?? LAYER_HEIGHTS[2];

  // Kabuk (duvar + üst/alt yüzeyler) hacmi — model hacmini aşamaz
  const shellVolume = Math.min(input.volumeMm3, input.areaMm2 * WALL_THICKNESS_MM);
  const interiorVolume = Math.max(0, input.volumeMm3 - shellVolume);
  const filamentVolume =
    (shellVolume + interiorVolume * (input.infillPercent / 100)) * WASTE_FACTOR;

  const weightGrams = (filamentVolume / 1000) * material.density;

  // Süre: ekstrüzyon süresi + katman başı hareket kaybı + hazırlık
  const extrusionSec = filamentVolume / layer.flowRate;
  const layerCount = Math.max(1, Math.ceil(input.heightMm / layer.value));
  const overheadSec = layerCount * LAYER_OVERHEAD_SEC;
  const printTimeMinutes = (extrusionSec + overheadSec) / 60 + SETUP_TIME_MIN;

  return { filamentVolumeMm3: filamentVolume, weightGrams, printTimeMinutes };
}

// ==========================================
// FİYAT HESABI
// ==========================================

export interface PriceBreakdown {
  unitPriceNet: number; // KDV hariç birim (indirim uygulanmış)
  unitVat: number;
  unitPriceGross: number; // KDV dahil birim
  discountRate: number;
  totalNet: number;
  totalVat: number;
  totalGross: number;
}

export interface PriceOptions {
  materialId: string;
  quantity: number;
  layerHeight: number; // baskı kalitesi (mm)
  infillPercent: number;
  colorId?: string;
  /** En uzun kenar (mm) — 25 cm üstü büyük formatlı makineye düşer */
  largestMm?: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculatePrintPrice(
  estimate: PrintEstimate,
  options: PriceOptions
): PriceBreakdown {
  const { materialId, quantity, layerHeight, infillPercent, colorId } = options;
  const material = MATERIALS.find((m) => m.id === materialId) ?? MATERIALS[0];

  const materialCost = estimate.weightGrams * material.pricePerGram;
  // 25 cm'i geçen işler büyük formatlı makineye düşer: daha
  // yavaş ve saat ücreti daha yüksek.
  const enUzun = options.largestMm ?? 0;
  const machineCost = (estimate.printTimeMinutes / 60) * machineRateFor(enUzun);

  // Seçenek çarpanları minimum fiyat tabanından SONRA uygulanır ki
  // küçük modellerde de kalite/doluluk/malzeme/renk seçimi fiyata yansısın
  const optionMultiplier =
    getLayerPriceMultiplier(layerHeight) *
    getInfillPriceMultiplier(infillPercent) *
    material.priceMultiplier *
    (colorId ? getColorPriceMultiplier(colorId) : 1);

  // Maliyete fire payı, sonra kâr marjı eklenir.
  const cost = (materialCost + machineCost + setupFeeFor(enUzun)) * (1 + OVERHEAD.failureRate);
  const baseUnit = Math.max(MIN_UNIT_PRICE, cost / (1 - MARGIN)) * optionMultiplier;

  const discountRate = getDiscountRate(quantity);
  const unitPriceNet = round2(baseUnit * (1 - discountRate));
  const unitVat = round2(unitPriceNet * VAT_RATE);
  const unitPriceGross = round2(unitPriceNet + unitVat);

  return {
    unitPriceNet,
    unitVat,
    unitPriceGross,
    discountRate,
    totalNet: round2(unitPriceNet * quantity),
    totalVat: round2(unitVat * quantity),
    totalGross: round2(unitPriceGross * quantity),
  };
}

// --- Yardımcılar ---

export function formatPrintTime(minutes: number): string {
  const toplam = Math.round(minutes);
  const h = Math.floor(toplam / 60);
  const m = toplam % 60;
  if (h === 0) return `${m} dk`;
  if (m === 0) return `${h} sa`;
  return `${h} sa ${m} dk`;
}

export function formatTRY(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 2,
  }).format(amount);
}
