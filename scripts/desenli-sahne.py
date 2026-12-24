# -*- coding: utf-8 -*-
"""Desenli sarkıt abajurun hazır şablonlarını Blender için dışa aktarır.

Dev sunucusu 5000 portunda açıkken:
    python scripts/desenli-sahne.py <klasör> [ad ...]

Her hazır için <klasör>/<ad>.json (renk, ölçü) ve <ad>.npz (abajur köşe/normal/kalınlık,
duy, ampul; mm, asılı duruş) yazar. render/desenli_blender.py bunları okur.
"""
import base64
import json
import sys
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

ADRES = "http://localhost:5000/tasarim-araclari/desenli-sarkit-abajur/index.html"


def f32(b):
    return np.frombuffer(base64.b64decode(b), dtype=np.float32)


def main() -> None:
    hedef = Path(sys.argv[1])
    hedef.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge", headless=True)
        s = t.new_page(viewport={"width": 1200, "height": 800})
        s.goto(ADRES, wait_until="load", timeout=120000)
        s.wait_for_function("() => window.__ADJY_DA && window.__ADJY_DA.hazir", timeout=60000)
        adlar = sys.argv[2:] or s.evaluate("() => [...document.querySelectorAll('[data-hazir]')].map((b) => b.dataset.hazir)")
        for ad in adlar:
            s.evaluate("a => document.querySelector(`[data-hazir=${a}]`).click()", ad)
            s.wait_for_timeout(1500)
            v = s.evaluate("() => window.__ADJY_DA.blender()")
            np.savez(
                hedef / f"{ad}.npz",
                **{f"abajur_{k}": f32(d) for k, d in v["abajur"].items()},
                **{f"duy{i}_{k}": f32(d) for i, x in enumerate(v["duy"]) for k, d in x.items()},
                **{f"{ad2}_{k}": f32(d) for ad2 in ("ampul", "taban") for k, d in v[ad2].items()},
            )
            (hedef / f"{ad}.json").write_text(json.dumps(v["bilgi"]), encoding="utf-8")
            print(ad, v["bilgi"], len(f32(v["abajur"]["pos"])) // 9, flush=True)
        t.close()


if __name__ == "__main__":
    main()
