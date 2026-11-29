/* ==========================================================================
   MODEL İŞÇİSİ (Web Worker)

   Labirent oyuğu yüzlerce dışbükey parçanın birleşimi: varsayılan kutuda
   ~0,4 sn, iki katmanlı büyük kutuda ~1–2 sn. Sayfa donmasın diye ayrı
   iş parçacığında kurulur. Önbellek burada yaşar: yalnız yazı ya da doku
   değişince labirent yeniden kurulmaz. Değişmeyen parça yeniden
   gönderilmez ("ayni": true), ana iş parçacığı eldekini kullanır.
   ========================================================================== */
import { geoHazir } from "../../_adjy/geo.js";
import { modelKur, paketle } from "./geometri.js";

const hazir = geoHazir();
const onb = {};
const gonderilen = {};

self.onmessage = async (e) => {
  const m = e.data || {};
  if (m.tur !== "kur") return;
  try {
    await hazir;
    const { sonuc, aktar } = paketle(modelKur(m.ayarlar, onb), gonderilen);
    self.postMessage({ tur: "sonuc", no: m.no, ...sonuc }, aktar);
  } catch (err) {
    self.postMessage({ tur: "hata", no: m.no, mesaj: String((err && err.message) || err) });
  }
};
