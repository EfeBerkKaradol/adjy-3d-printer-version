# -*- coding: utf-8 -*-
"""Litofan lambanın hazır tasarımlarını Blender için dışa aktarır.

Dev sunucusu 5000 portunda açıkken:
    python scripts/litofan-sahne.py <klasör>

Her hazır için <klasör>/<ad>.json + .bin yazar: gövde ve taban ağları (mm, Y yukarı) ve
gövdenin köşe başına et kalınlığı. render/litofan_blender.py ışığı bu kalınlıktan hesaplar.
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ADRES = "http://localhost:5000/tasarim-araclari/litofan-lamba/index.html"
ADLAR = ["ay", "portre", "altigen", "panel", "kure"]  # adjy.js hazirlar sırası
AL_JS = """() => {
  const p = window.__ADJY_LITOFAN.parcalar();
  const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const ag = (g) => ({ kose: b64(new Float32Array(g.attributes.position.array)), ucgen: b64(new Uint32Array(g.index.array)),
    kalinlik: g.attributes.aThickness ? b64(new Float32Array(g.attributes.aThickness.array)) : null });
  const s = p.spec;
  return { govde: ag(p.govde), taban: ag(p.taban), spec: { form: s.formType, duy: s.duyKodu, oturma: s.grooveFloorYMm, boy: s.assembledTotalHeightMm,
    en: s.outerBoundingWidthMm, derin: s.outerBoundingDepthMm, buat: s.wiringCavityHeightMm, gomleY: s.heightMm, enAz: s.minWallMm, enCok: s.maxWallMm,
    ampulR: s.duy.ampulR, yuvaR: s.duy.seatR, kureY: s.ay ? s.ay.yC : null } };
}"""


def main() -> None:
    hedef = Path(sys.argv[1])
    hedef.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge", headless=True)
        s = t.new_page(viewport={"width": 1200, "height": 800})
        s.goto(ADRES, wait_until="load", timeout=120000)
        s.wait_for_function("() => window.ADJY && window.ADJY.hazirMi()", timeout=60000)
        s.wait_for_timeout(2000)
        for i, ad in enumerate(ADLAR):
            sayac = s.evaluate("() => window.__ADJY_LITOFAN.durum().sayac")
            s.evaluate("i => document.querySelectorAll('button.adjy-hazir')[i].click()", i)
            s.wait_for_function("n => window.__ADJY_LITOFAN.durum().sayac > n", arg=sayac, timeout=60000)
            s.wait_for_timeout(6000)
            v = s.evaluate(AL_JS)
            for k in ("govde", "taban"):
                for a, d in v[k].items():
                    if d:
                        (hedef / f"{ad}-{k}-{a}.bin").write_bytes(base64.b64decode(d))
            (hedef / f"{ad}.json").write_text(json.dumps(v["spec"]), encoding="utf-8")
            print(ad, v["spec"], flush=True)
        t.close()


if __name__ == "__main__":
    main()
