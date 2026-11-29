/* ==========================================================================
   MODEL İŞÇİSİ (Web Worker)

   600 m yarıçapta binlerce bina birleştirilirken sayfa donmasın diye
   geometri ayrı iş parçacığında kurulur. Harita verisi bir kez gönderilir
   (kimlikle saklanır); her ayar değişikliğinde yalnız ayarlar gelir.
   Dönüş: parça başına konum/üçgen dizileri (aktarılır, kopyalanmaz),
   kapalılık denetimi ve hacim.
   ========================================================================== */
import { geoHazir } from "../../_adjy/geo.js";
import { modelKur, paketle } from "./geometri.js";

let veri = { id: null, v: null };
const hazir = geoHazir();

self.onmessage = async (e) => {
  const m = e.data || {};
  if (m.tur === "veri") {
    veri = { id: m.id, v: m.veri };
    return;
  }
  if (m.tur !== "kur") return;
  try {
    await hazir;
    if (m.veriId !== veri.id) throw new Error("harita verisi eşleşmedi");
    const { sonuc, aktar } = paketle(modelKur(m.ayarlar, veri.v));
    self.postMessage({ tur: "sonuc", no: m.no, ...sonuc }, aktar);
  } catch (err) {
    self.postMessage({ tur: "hata", no: m.no, mesaj: String((err && err.message) || err) });
  }
};
