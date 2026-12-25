# -*- coding: utf-8 -*-
"""Figür araçlarının (figur-arayuz.js) hazır paketlerini Blender için dışa aktarır.

Dev sunucusu 5000 portunda açıkken:
    python scripts/figur-sahne.py <araç> <__ADJY_XX> <klasör> [--tabla]

Her paket için <klasör>/<paket>.json ve <paket>-<parça>.stl (yerinde, mm) yazar;
aracın bastığı ağın kendisi. --tabla: baskı tablalarını <klasör>/tabla-<paket>/ altına da yazar.
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def main() -> None:
    arac, genel, hedef = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    hedef.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge", headless=True)
        s = t.new_page(viewport={"width": 1000, "height": 700})
        s.goto(f"http://localhost:5000/tasarim-araclari/{arac}/index.html", wait_until="load", timeout=120000)
        s.wait_for_function(f"() => window.{genel} && window.{genel}.hazir", timeout=90000)
        for i, ad in enumerate(s.evaluate("() => [...document.querySelectorAll('[data-hazir]')].map(b => b.dataset.hazir)")):
            if i:
                s.evaluate("([a, g]) => { window.__e = window[g]; document.querySelector(`[data-hazir=\"${a}\"]`).click(); }", [ad, genel])
                s.wait_for_function(f"() => window.{genel} !== window.__e", timeout=90000)
                s.wait_for_timeout(1500)
            v = s.evaluate(f"() => window.{genel}.blender()")
            for k, d in v["stl"].items():
                (hedef / f"{ad}-{k}.stl").write_bytes(base64.b64decode(d))
            (hedef / f"{ad}.json").write_text(json.dumps(v["bilgi"]), encoding="utf-8")
            if "--tabla" in sys.argv:
                (hedef / f"tabla-{ad}").mkdir(exist_ok=True)
                for k, d in s.evaluate(f"() => window.{genel}.stl()").items():
                    (hedef / f"tabla-{ad}" / f"{k}.stl").write_bytes(base64.b64decode(d))
            print(ad, len(v["stl"]), "parça", s.evaluate(f"() => JSON.stringify(window.{genel}.olcum)"), flush=True)
        t.close()


if __name__ == "__main__":
    main()
