"""Hazır paketlerin adını ve ölçümünü araçların kendisinden okur.

Dev sunucusu 5000 portunda açıkken:
    python scripts/hazir-paketler.py                  # tüm araçlar
    python scripts/hazir-paketler.py --yalniz nfc-qr,saksi

Her araçta hazır düğmeler sırayla tıklanır, model durulunca filament ve süre
okunur. Sonuç src/lib/tasarim/hazirPaketler.json: ürün sayfasındaki hazır paket
şeridi ve "başlayan" fiyat buradan gelir. Sıra, ?hazir=N ve küçük resimlerle
(scripts/hazir-kareleri.py) aynıdır.
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

KOK = Path(__file__).resolve().parent.parent
ARACLAR = KOK / "public" / "tasarim-araclari"
CIKTI = KOK / "src" / "lib" / "tasarim" / "hazirPaketler.json"
ADRES = "http://localhost:5000/tasarim-araclari/{arac}/index.html"

ADLAR_JS = """() => {
  const A = window.ADJY_ARAC || {};
  return [...document.querySelectorAll(A.hazirSecici || '.adjy-hazir')].map(b => {
    const k = b.cloneNode(true);
    k.querySelectorAll('svg, img, canvas').forEach(e => e.remove());
    const b1 = k.querySelector('b, strong, .ad');
    const yazi = (b1 || k).innerText || (b1 || k).textContent || '';
    return yazi.split('\\n').map(s => s.trim()).filter(Boolean)[0] || b.title || b.getAttribute('aria-label') || '';
  });
}"""

TIKLA_JS = """(i) => {
  const A = window.ADJY_ARAC || {};
  document.querySelectorAll(A.hazirSecici || '.adjy-hazir')[i]?.click();
}"""

OLCUM_JS = """() => {
  try {
    const A = window.ADJY;
    if (!A || (A.hazirMi && !A.hazirMi())) return null;
    const p = A.paket && A.paket();
    return p && p.olcum ? JSON.stringify(p.olcum) : null;
  } catch (e) { return null; }
}"""


def olc(sayfa) -> dict | None:
    onceki, ayni = None, 0
    for _ in range(60):
        sayfa.wait_for_timeout(400)
        o = sayfa.evaluate(OLCUM_JS)
        ayni = ayni + 1 if o is not None and o == onceki else 0
        onceki = o
        if ayni >= 3:
            break
    return json.loads(onceki) if onceki else None


def main() -> None:
    liste = json.loads(CIKTI.read_text(encoding="utf-8")) if CIKTI.exists() else {}
    yalniz = set(sys.argv[sys.argv.index("--yalniz") + 1].split(",")) if "--yalniz" in sys.argv else None
    kareler = json.loads((ARACLAR / "_gorsel" / "hazir" / "liste.json").read_text(encoding="utf-8"))
    with sync_playwright() as p:
        tarayici = p.chromium.launch(channel="msedge", headless=True)
        for arac, adet in sorted(kareler.items()):
            if yalniz and arac not in yalniz:
                continue
            sayfa = tarayici.new_page(viewport={"width": 1400, "height": 900})
            sayfa.add_init_script("try{localStorage.setItem('adjy-secim-ipucu','1')}catch(e){}")
            try:
                sayfa.goto(ADRES.format(arac=arac), wait_until="load", timeout=60000)
                olc(sayfa)
                adlar = sayfa.evaluate(ADLAR_JS)[:adet]
                paketler = []
                for i, ad in enumerate(adlar):
                    sayfa.evaluate(TIKLA_JS, i)
                    o = olc(sayfa)
                    if not o:
                        raise RuntimeError(f"#{i + 1} ölçülemedi")
                    paketler.append({"ad": ad, "kutleG": round(o["kutleG"], 1), "sureSaat": round(o["sureSaat"], 2)})
                liste[arac] = paketler
                print(f"{arac}: " + ", ".join(f"{x['ad']} {x['kutleG']}g" for x in paketler), flush=True)
            except Exception as e:  # bir aracın hatası diğerlerini durdurmasın
                print(f"{arac}: HATA {e}", flush=True)
            finally:
                sayfa.close()
        tarayici.close()
    CIKTI.write_text(json.dumps(dict(sorted(liste.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
