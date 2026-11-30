/* ==========================================================================
   MODEL İŞÇİSİ (Web Worker)

   Eklemli zincir (24 boğuma dek, her eklemde süpürme kırpması, pim/yuva,
   doku) tarayıcıda 1–3 sn sürebiliyor; sayfa donmasın diye ayrı iş
   parçacığında kurulur. Dönüş: rol başına (gövde, plaka, yazı, göz)
   konum/üçgen dizileri (aktarılır, kopyalanmaz), hacim ve kapalılık.
   Son model saklanır: "tek parça" STL istenince birleşim burada yapılır.
   ========================================================================== */
import { geoHazir } from "../../_adjy/geo.js";
import { modelKur, paketle, tekParcaKur, diziler, birak } from "./geometri.js";

const hazir = geoHazir();
let son = null;
let sonNo = 0;

self.onmessage = async (e) => {
  const m = e.data || {};
  try {
    await hazir;
    if (m.tur === "kur") {
      const s = modelKur(m.ayar, m.harfler || []);
      if (son) birak(son);
      son = s;
      sonNo = m.no;
      const { sonuc, aktar } = paketle(s);
      self.postMessage({ tur: "sonuc", no: m.no, ...sonuc }, aktar);
    } else if (m.tur === "tek") {
      if (!son || sonNo !== m.modelNo) throw new Error("model değişti, yeniden deneyin");
      const u = tekParcaKur(son);
      const d = diziler([u]);
      u.delete();
      self.postMessage({ tur: "tek", no: m.no, ...d }, [d.pos.buffer, d.idx.buffer]);
    }
  } catch (err) {
    self.postMessage({ tur: "hata", istek: m.tur, no: m.no, mesaj: String((err && err.message) || err) });
  }
};
