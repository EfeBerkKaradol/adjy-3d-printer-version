/* ==========================================================================
   MODEL İŞÇİSİ (Web Worker)

   Halkalar, tık çentikleri ve yazılar birleştirilirken (~0,5–1,5 sn) sayfa
   donmasın diye geometri ayrı iş parçacığında kurulur. Yazı konturları
   ana iş parçacığında (tuval) çıkarılıp ayarlarla birlikte gelir.
   Dönüş: eleman başına konum/üçgen dizileri (aktarılır), ölçüm, bilgi.
   ========================================================================== */
import { geoHazir } from "../../_adjy/geo.js";
import { modelKur, paketle } from "./geometri.js";

const hazir = geoHazir();

self.onmessage = async (e) => {
  const m = e.data || {};
  if (m.tur !== "kur") return;
  try {
    await hazir;
    const { sonuc, aktar } = paketle(modelKur(m.ayarlar), m.yogunluk);
    self.postMessage({ tur: "sonuc", no: m.no, ...sonuc }, aktar);
  } catch (err) {
    self.postMessage({ tur: "hata", no: m.no, mesaj: String((err && err.message) || err) });
  }
};
