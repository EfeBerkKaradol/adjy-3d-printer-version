# -*- coding: utf-8 -*-
"""Alev ve ay küreli lambanın hazır tasarımlarını Blender için dışa aktarır.

Dev sunucusu 5000 portunda açıkken:
    python scripts/lamba-sahne.py <alev-lamba | ay-kureli-lamba> <klasör> [ad ...]

Her hazır için <klasör>/<ad>.json ve <ad>-<parça>.stl yazar (montaj duruşu, mm):
basılan parçalar aracın kendi ağı; duy, bilezikler ve ampul önizlemeden.
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def main() -> None:
    arac, hedef, secili = sys.argv[1], Path(sys.argv[2]), sys.argv[3:]
    hedef.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge", headless=True)
        s = t.new_page(viewport={"width": 1000, "height": 700})
        s.goto(f"http://localhost:5000/tasarim-araclari/{arac}/index.html", wait_until="load", timeout=120000)
        s.wait_for_function("() => window.__ADJY_LAMBA && window.__ADJY_LAMBA.hazir", timeout=60000)
        for ad in s.evaluate("() => [...document.querySelectorAll('[data-hazir]')].map(b => b.dataset.hazir)"):
            if secili and ad not in secili:
                continue
            s.evaluate("a => document.querySelector(`[data-hazir=\"${a}\"]`).click()", ad)
            s.wait_for_timeout(6000)
            v = s.evaluate("() => window.__ADJY_LAMBA.blender()")
            for k, d in v["stl"].items():
                (hedef / f"{ad}-{k}.stl").write_bytes(base64.b64decode(d))
            (hedef / f"{ad}.json").write_text(json.dumps(v["bilgi"]), encoding="utf-8")
            print(ad, v["bilgi"]["boy"], v["bilgi"]["renk"], sorted(v["stl"]), flush=True)
        t.close()


if __name__ == "__main__":
    main()
