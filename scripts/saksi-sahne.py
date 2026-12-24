# -*- coding: utf-8 -*-
"""Kendinden sulamalı saksı: hazır paketlerin gerçek ağlarını render için dışa aktarır.

    python scripts/saksi-sahne.py <çıktı klasörü>

Her paket için <paket>.json (ölçüler, renkler) ve <paket>-<parça>.stl yazılır:
dis, ic, fitil, tabla, bacak ile önizleme gövdeleri su ve toprak. Video için aynı
boyda dört desen (v-*) da alınır. Kullanan: render/saksi_blender.py.
Dev sunucusu 5000'de açık olmalı; tarayıcı kurulu Edge.
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ADRES = "http://localhost:5000/tasarim-araclari/sulamali-saksi/index.html"
PAKETLER = ["adacayi", "berberi", "ayakli", "elmas", "iskandinav", "feslegen"]
VIDEO = {
    "v-fitil": ("fitil", "adacayi", "beyaz"),
    "v-berberi": ("berberi", "toprak", "krem"),
    "v-elmas": ("elmas", "lacivert", "beyaz"),
    "v-dalga": ("dalga", "sari", "beyaz"),
}
YAZ = """(o) => { for (const [k, v] of Object.entries(o)) { const e = document.getElementById(k); e.value = v;
  e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } }"""


def main() -> None:
    hedef = Path(sys.argv[1])
    hedef.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge", headless=True)
        s = t.new_page(viewport={"width": 1000, "height": 800})
        s.goto(ADRES, wait_until="load", timeout=90000)
        s.wait_for_function("() => window.ADJY && window.ADJY.hazirMi()", timeout=60000)
        s.wait_for_timeout(1500)

        def al(ad: str) -> None:
            s.wait_for_timeout(7000)
            s.wait_for_function("() => window.ADJY.hazirMi()", timeout=60000)
            r = s.evaluate("() => window.__ADJY_SL.blender()")
            (hedef / f"{ad}.json").write_text(json.dumps(r["bilgi"]), encoding="utf-8")
            for k, v in r["parca"].items():
                (hedef / f"{ad}-{k}.stl").write_bytes(base64.b64decode(v))
            print(ad, r["bilgi"]["D"], r["bilgi"]["H"], sorted(r["parca"]), flush=True)

        for ad in PAKETLER:
            s.evaluate("a => document.querySelector(`[data-hazir=\"${a}\"]`).click()", ad)
            al(ad)
        for ad, (desen, dis, ic) in VIDEO.items():
            s.evaluate(YAZ, {"sl-desen": desen, "sl-cap": 150, "sl-boy": 140, "sl-ayak": "yuksek", "sl-renk-dis": dis, "sl-renk-ic": ic, "sl-renk-ayak": "ahsap"})
            al(ad)
        t.close()


if __name__ == "__main__":
    main()
