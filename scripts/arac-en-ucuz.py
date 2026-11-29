"""Her tasarım aracının müşterinin seçebileceği en ucuz kurulumunu bulur.

Kart ve ürün sayfasındaki fiyat bu kurulumun fiyatıdır ("…'den başlayan"):
catalog.ts'de her araçta `enUcuz: { kutleG, sureSaat }`.

Araç müşteri kipinde açılır; müşteriden gizlenen atölye alanları (adjy.js
`gizle`) hiç değiştirilmez. Her ayar için uç değerler (kaydırıcıda en
küçük/en büyük, listede her seçenek, onay kutusunda iki hâl) tek tek
denenir; maliyeti düşüren değer tutulur (açgözlü koordinat inişi, iki
tur). Maliyet = filament + makine saati (lib/production ile aynı oran).

Dev sunucusu 5000 portunda açıkken:
    python scripts/arac-en-ucuz.py cikti.json [--yalniz saksi,avize] [--parca 1/3]
Tarayıcı olarak kurulu Edge kullanılır.
"""
import json
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

KOK = "http://localhost:5000/tasarim-araclari"
AYRINTI = "--ayrinti" in sys.argv
KATALOG = Path(__file__).resolve().parent.parent / "src/lib/tasarim/catalog.ts"

# lib/production.ts: filament 0,85 ₺/g × (1 + %5 fire), makine 12 ₺/saat
def maliyet(o):
    return o["kutleG"] * 0.85 * 1.05 + o["sureSaat"] * 12


def araclar():
    import re
    return re.findall(r'^    id: "([^"]+)"', KATALOG.read_text(encoding="utf-8"), re.M)


DENETIM_JS = r"""
() => {
  const gizli = ((window.ADJY_ARAC || {}).gizle || []).join(",");
  const liste = [];
  document.querySelectorAll("input[id], select[id]").forEach((el) => {
    if (el.disabled) return;
    if (gizli && el.closest(gizli)) return;
    const t = el.tagName === "SELECT" ? "select" : (el.type || "").toLowerCase();
    if (t === "range" || t === "number") {
      const min = parseFloat(el.min), max = parseFloat(el.max);
      if (!isFinite(min) || !isFinite(max)) return;
      liste.push({ id: el.id, tur: "aralik", deger: el.value, adaylar: [String(min), String(max)] });
    } else if (t === "select") {
      const ops = [...el.options].filter((o) => !o.disabled).map((o) => o.value);
      if (ops.length > 1 && ops.length <= 12) liste.push({ id: el.id, tur: "liste", deger: el.value, adaylar: ops });
    } else if (t === "checkbox") {
      liste.push({ id: el.id, tur: "kutu", deger: el.checked ? "1" : "0", adaylar: ["0", "1"] });
    }
  });
  return liste;
}
"""

YAZ_JS = r"""
([id, deger]) => {
  const el = document.getElementById(id);
  if (!el) return false;
  if (el.type === "checkbox") el.checked = deger === "1";
  else el.value = deger;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}
"""

DEGER_JS = r"""
(id) => {
  const el = document.getElementById(id);
  if (!el) return null;
  return el.type === "checkbox" ? (el.checked ? "1" : "0") : String(el.value);
}
"""

# Bütün ayar alanlarının anlık hâli: hazır ayar listesi gibi bir alan başka
# alanları da değiştirir; deneme geri alınırken hepsi eski hâline döner
ANLIK_JS = r"""
() => {
  const o = {};
  document.querySelectorAll("input[id], select[id]").forEach((e) => {
    if (e.type === "file" || e.type === "button" || e.type === "hidden") return;
    o[e.id] = e.type === "checkbox" ? (e.checked ? "1" : "0") : String(e.value);
  });
  return o;
}
"""

GERI_YUKLE_JS = r"""
(anlik) => {
  // Önce listeler (hazır ayar vb. başka alanları ezer), sonra diğerleri
  const ids = Object.keys(anlik).sort((a, b) => {
    const s = (id) => (document.getElementById(id)?.tagName === "SELECT" ? 0 : 1);
    return s(a) - s(b);
  });
  for (const id of ids) {
    const e = document.getElementById(id);
    if (!e) continue;
    const simdi = e.type === "checkbox" ? (e.checked ? "1" : "0") : String(e.value);
    if (simdi === anlik[id]) continue;
    if (e.type === "checkbox") e.checked = anlik[id] === "1"; else e.value = anlik[id];
    e.dispatchEvent(new Event("input", { bubbles: true }));
    e.dispatchEvent(new Event("change", { bubbles: true }));
  }
}
"""

OLCUM_JS = r"""
() => {
  try {
    if (window.ADJY.hazirMi && !window.ADJY.hazirMi()) return null;
    const o = window.ADJY.paket().olcum;
    if (!o || !(o.kutleG > 0) || !(o.sureSaat > 0)) return null;
    return { kutleG: +o.kutleG, sureSaat: +o.sureSaat };
  } catch (e) { return null; }
}
"""


def kararli_olcum(sayfa, once=None, degisim_bekle=4.0, sinir=20.0):
    """Ayar yazıldıktan sonra modelin yeniden kurulmasını bekler.

    Araç modeli bir sonraki çizimde (ya da gecikmeyle) kurar; o ana kadar
    eski ölçüm okunur. Önce ölçüm değişene kadar (en çok degisim_bekle sn;
    değişmiyorsa ayar ölçümü etkilemiyordur) beklenir, sonra ölçüm 1 sn
    boyunca aynı kalınca döner.
    """
    basla = time.time()
    while once is not None and time.time() - basla < degisim_bekle:
        sayfa.wait_for_timeout(200)
        o = sayfa.evaluate(OLCUM_JS)
        if o is not None and o != once:
            break
    son, ayni_basla = None, None
    while time.time() - basla < sinir:
        sayfa.wait_for_timeout(200)
        o = sayfa.evaluate(OLCUM_JS)
        if o is not None and o == son:
            if time.time() - ayni_basla >= 1.0:
                return o
        else:
            son, ayni_basla = o, time.time()
    return son


def olc(tarayici, arac):
    sayfa = tarayici.new_page(viewport={"width": 1440, "height": 900})
    hatalar = []
    sayfa.on("pageerror", lambda e: hatalar.append(str(e)))
    sayfa.goto(f"{KOK}/{arac}/index.html", wait_until="networkidle")
    sayfa.wait_for_function("() => window.ADJY && window.ADJY.hazirMi()", timeout=60000)
    sayfa.wait_for_timeout(1500)
    varsayilan = kararli_olcum(sayfa)
    if not varsayilan:
        sayfa.close()
        return {"hata": "ölçüm yok", "sayfaHatalari": hatalar[:3]}

    ayarlar = sayfa.evaluate(DENETIM_JS)
    en_iyi, en_iyi_o = maliyet(varsayilan), varsayilan
    secilen = {}
    bitis = time.time() + 480  # bir araca en çok 8 dk
    for tur in range(2):
        degisti = False
        for a in sayfa.evaluate(DENETIM_JS):  # görünür ayarlar kuruluma göre değişebilir
            if time.time() > bitis:
                break
            # Güncel değer sayfadan: eşli alanlar (sayı kutusu + kaydırıcı) birbirini günceller
            simdiki = sayfa.evaluate(DEGER_JS, a["id"])
            if simdiki is None:
                continue
            for aday in a["adaylar"]:
                if aday == simdiki:
                    continue
                onceki = sayfa.evaluate(OLCUM_JS)
                anlik = sayfa.evaluate(ANLIK_JS)
                sayfa.evaluate(YAZ_JS, [a["id"], aday])
                o = kararli_olcum(sayfa, once=onceki)
                if AYRINTI:
                    print("   ", a["id"], aday, onceki, "→", o, flush=True)
                if o and maliyet(o) < en_iyi - 0.01:
                    en_iyi, en_iyi_o, simdiki = maliyet(o), o, aday
                    secilen[a["id"]] = aday
                    degisti = True
                else:
                    onceki = sayfa.evaluate(OLCUM_JS)
                    sayfa.evaluate(GERI_YUKLE_JS, anlik)
                    kararli_olcum(sayfa, once=onceki)
        if not degisti:
            break

    # Son kurulumu baştan ölç: açgözlü adımların toplamı tutarlı mı
    son = kararli_olcum(sayfa) or en_iyi_o
    sayfa.close()
    return {
        "varsayilan": varsayilan,
        "enUcuz": son,
        "ayarSayisi": len(ayarlar),
        "secilen": secilen,
        "sayfaHatalari": hatalar[:3],
    }


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    hedef = Path(sys.argv[1])
    yalniz = None
    if "--yalniz" in sys.argv:
        yalniz = set(sys.argv[sys.argv.index("--yalniz") + 1].split(","))
    sonuc = json.loads(hedef.read_text(encoding="utf-8")) if hedef.exists() else {}
    with sync_playwright() as p:
        parca = None  # --parca 1/3: araçların üçte biri (paralel çalıştırmak için)
        if "--parca" in sys.argv:
            i, n = sys.argv[sys.argv.index("--parca") + 1].split("/")
            parca = (int(i) - 1, int(n))
        for sira, arac in enumerate(araclar()):
            if yalniz and arac not in yalniz:
                continue
            if parca and sira % parca[1] != parca[0]:
                continue
            t0 = time.time()
            # Her araç kendi tarayıcısında: biri çökerse sonrakiler etkilenmesin
            tarayici = p.chromium.launch(channel="msedge", headless=True)
            try:
                sonuc[arac] = olc(tarayici, arac)
            except Exception as e:  # bir aracın hatası diğerlerini durdurmasın
                sonuc[arac] = {"hata": str(e)[:300]}
            finally:
                try:
                    tarayici.close()
                except Exception:
                    pass
            r = sonuc[arac]
            print(f"{arac:28s} {time.time() - t0:5.0f} sn  varsayılan={r.get('varsayilan')}  en ucuz={r.get('enUcuz')}  {r.get('hata', '')}", flush=True)
            hedef.write_text(json.dumps(sonuc, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
