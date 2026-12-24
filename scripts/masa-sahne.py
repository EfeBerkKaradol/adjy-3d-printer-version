# -*- coding: utf-8 -*-
"""Modüler masa istasyonunun gerçek ağlarını render için diske alır.

    python scripts/masa-sahne.py <klasör>

Dev sunucusu 5000 portunda açık olmalı. Her kurulum için <klasör>/<ad>.json ile
taban, modül, vurgu, isimlik ve harf STL'leri yazılır (window.__ADJY_MI.blender();
parçalar yerel duruşta, mm; modül ve vurgu (xs[i], 0, H)'ye konur). Önizleme
eşyaları (kulaklık, oyun kolu, telefon…) src/esya.js'ten esya-<modül>.json olarak
alınır: köşe, üçgen, uv ve malzeme. Çizen: scripts/render/masa_blender.py.
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

CIKTI = Path(sys.argv[1])
CIKTI.mkdir(parents=True, exist_ok=True)
ADRES = "http://localhost:5000/tasarim-araclari/masa-istasyonu/index.html?vitrin"
PAKETLER = ["calisma", "oyuncu", "yalin", "giris", "kulaklik", "tablet", "tam"]
ESYA_JS = """async (ad) => {
  const { esya } = await import(new URL('./src/esya.js', location.href).href);
  const g = esya(ad); g.updateMatrixWorld(true);
  const cik = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const q = o.geometry.clone().applyMatrix4(o.matrixWorld), m = o.material, h = m.map && m.map.image;
    const ters = o.matrixWorld.determinant() < 0;
    const n = q.attributes.position.count, ix = q.index ? Array.from(q.index.array) : Array.from({ length: n }, (_, i) => i);
    if (ters) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    cik.push({
      kose: Array.from(q.attributes.position.array, (v) => +v.toFixed(3)), ucgen: ix, uv: h ? Array.from(q.attributes.uv.array, (v) => +v.toFixed(4)) : null,
      renk: '#' + m.color.getHexString(), puruz: m.roughness, metal: m.metalness, doku: h ? h.toDataURL('image/png').split(',')[1] : null,
    });
  });
  return cik;
}"""

with sync_playwright() as p:
    t = p.chromium.launch(channel="msedge", headless=True)
    s = t.new_page(viewport={"width": 900, "height": 700})
    s.goto(ADRES, wait_until="load", timeout=90000)
    s.wait_for_function("() => window.ADJY && window.ADJY.hazirMi()", timeout=60000)
    s.wait_for_timeout(1500)
    for ad in PAKETLER:
        s.evaluate("(a) => document.querySelector(`[data-hazir=\"${a}\"]`).click()", ad)
        s.wait_for_timeout(1500)
        d = s.evaluate("() => window.__ADJY_MI.blender()")
        for tur in ("taban", "modul", "vurgu"):
            for i, v in enumerate(d[tur]):
                if v:
                    (CIKTI / f"{ad}-{tur}-{i}.stl").write_bytes(base64.b64decode(v))
        for tur in ("isimlik", "harf"):
            if d[tur]:
                (CIKTI / f"{ad}-{tur}.stl").write_bytes(base64.b64decode(d[tur]))
        b = d["bilgi"]
        b["taban"] = len(d["taban"])
        b["vurgu"] = [bool(v) for v in d["vurgu"]]
        (CIKTI / f"{ad}.json").write_text(json.dumps(b, ensure_ascii=False), encoding="utf-8")
        print(ad, b["liste"], round(b["W"]))
    for ad in ("kulaklik", "kolcift", "kol", "telefon", "tablet", "kalemlik", "tepsi"):
        l = s.evaluate(ESYA_JS, ad)
        for i, m in enumerate(l):
            if m["doku"]:
                (CIKTI / f"doku-{ad}.png").write_bytes(base64.b64decode(m["doku"]))
                m["doku"] = f"doku-{ad}.png"
        (CIKTI / f"esya-{ad}.json").write_text(json.dumps(l), encoding="utf-8")
        print("esya", ad, len(l))
    t.close()
