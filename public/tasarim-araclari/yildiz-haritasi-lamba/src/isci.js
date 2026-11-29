/* ==========================================================================
   YILDIZ HARİTASI — MODEL İŞÇİSİ (Web Worker)

   Kubbede yüzlerce delik ve takımyıldız oluğu tek boolean işlemle oyulur
   (0,4–1,1 sn); sayfa donmasın diye ayrı iş parçacığında kurulur. Parçalar
   önbellekte durur: yalnız yazı ya da renk değişince kubbe yeniden kurulmaz.
   Dönüş: parça başına konum/üçgen dizileri (kopyalanır; önbellek korunur),
   kapalılık denetimi, hacim ve delik listesi (ışık önizlemesi için).
   ========================================================================== */
import { geoHazir } from "../../_adjy/geo.js";
import { onbellekliKur } from "./geometri.js";

const hazir = geoHazir();
const ob = {};

self.onmessage = async (e) => {
  const m = e.data || {};
  if (m.tur !== "kur") return;
  try {
    await hazir;
    const s = onbellekliKur(ob, m.ayarlar);
    self.postMessage({ tur: "sonuc", no: m.no, parcalar: s.parcalar, bilgi: s.bilgi, olcu: s.olcu, yeni: s.yeni });
  } catch (err) {
    self.postMessage({ tur: "hata", no: m.no, mesaj: String((err && err.message) || err) });
  }
};
