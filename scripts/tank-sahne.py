# -*- coding: utf-8 -*-
"""Tank maketinin hazır paketlerini Blender için dışa aktarır.

Dev sunucusu 5000 portunda açıkken:
    python scripts/tank-sahne.py <klasör>

Her paket için <klasör>/<ad>.json ve <ad>-<parça>.stl yazar (montaj duruşu, mm): tankın
altı parçası, varsa kaide ve yazısı; aracın bastığı ağın kendisi.
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ADRES = "http://localhost:5000/tasarim-araclari/tank-maketi/index.html"


def main() -> None:
    hedef = Path(sys.argv[1])
    hedef.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge", headless=True)
        s = t.new_page(viewport={"width": 1000, "height": 700})
        s.goto(ADRES, wait_until="load", timeout=120000)
        s.wait_for_function("() => window.__ADJY_TM && window.__ADJY_TM.hazir", timeout=60000)
        for ad in s.evaluate("() => [...document.querySelectorAll('[data-hazir]')].map(b => b.dataset.hazir)"):
            s.evaluate("a => document.querySelector(`[data-hazir=\"${a}\"]`).click()", ad)
            s.wait_for_timeout(4000)
            v = s.evaluate("() => window.__ADJY_TM.blender()")
            for k, d in v["stl"].items():
                (hedef / f"{ad}-{k}.stl").write_bytes(base64.b64decode(d))
            (hedef / f"{ad}.json").write_text(json.dumps(v["bilgi"]), encoding="utf-8")
            print(ad, list(v["stl"]), [round(q) for q in v["bilgi"]["boyut"]], v["bilgi"]["renk"], flush=True)
        t.close()


if __name__ == "__main__":
    main()
