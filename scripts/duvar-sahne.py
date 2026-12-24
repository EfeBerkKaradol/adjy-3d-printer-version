# -*- coding: utf-8 -*-
"""Katmanlı duvar panosu ve dalga duvar heykelini Blender için dışa aktarır.

Dev sunucusu 5000 portunda açıkken:
    python scripts/duvar-sahne.py <klasör> [pano|heykel]

Her hazır için <klasör>/<ürün>-<ad>.json ve <ürün>-<ad>-<parça>.stl yazar: aracın bastığı
ağların kendisi (mm). Pano parçaları ön yüzü +Z, heykel parçaları z boyunca (duvardan öne +y).
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ARAC = {"pano": ("katmanli-duvar-panosu", "__ADJY_KD"), "heykel": ("serit-duvar-heykeli", "__ADJY_SH")}


def main() -> None:
    hedef = Path(sys.argv[1])
    hedef.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge", headless=True)
        for urun in sys.argv[2:] or list(ARAC):
            kimlik, d = ARAC[urun]
            s = t.new_page(viewport={"width": 1000, "height": 700})
            s.goto(f"http://localhost:5000/tasarim-araclari/{kimlik}/index.html", wait_until="load", timeout=120000)
            hazir = f"() => window.{d} && window.{d}.hazir"
            s.wait_for_function(hazir, timeout=120000)
            for ad in s.evaluate("() => [...document.querySelectorAll('[data-hazir]')].map(b => b.dataset.hazir)"):
                s.evaluate("a => document.querySelector(`[data-hazir=\"${a}\"]`).click()", ad)
                s.wait_for_timeout(400)
                s.wait_for_function(hazir, timeout=120000)
                v = s.evaluate(f"() => window.{d}.blender()")
                for k, b in v["stl"].items():
                    (hedef / f"{urun}-{ad}-{k}.stl").write_bytes(base64.b64decode(b))
                (hedef / f"{urun}-{ad}.json").write_text(json.dumps(v["bilgi"]), encoding="utf-8")
                print(urun, ad, len(v["stl"]), "parça", v["bilgi"]["renk"], flush=True)
            s.close()
        t.close()


if __name__ == "__main__":
    main()
