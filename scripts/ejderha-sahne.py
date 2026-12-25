# -*- coding: utf-8 -*-
"""Ejderha lambanın ve ejderha telefon standının hazır tasarımlarını Blender için dışa aktarır.

Dev sunucusu 5000 portunda açıkken:
    python scripts/ejderha-sahne.py <ejderha-lamba | ejderha-telefon-standi> <klasör>

Her hazır için <klasör>/<ad>.json ve <ad>-<parça>.stl yazar: basılan ağın kendisi
(?tam=1), montaj duruşunda, mm. Lambada duy ve ampul profili, standda telefon
ekranı (dik.png, yatay.png) da yazılır; bunlar basılmaz.
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

EKRAN = """async (yatay) => {
  await document.fonts.load("300 100px Geist"); await document.fonts.load("500 40px Geist");
  const W = yatay ? 1536 : 720, H = yatay ? 720 : 1536, t = document.createElement("canvas"); t.width = W; t.height = H;
  const c = t.getContext("2d"), g = c.createLinearGradient(0, 0, 0, H);
  for (const [k, r] of [[0, "#1c2748"], [0.42, "#5b4a7d"], [0.68, "#d07a5c"], [0.82, "#f0b878"]]) g.addColorStop(k, r);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "#ffe2ae"; c.beginPath(); c.arc(W * 0.66, H * 0.66, Math.min(W, H) * 0.075, 0, 7); c.fill();
  // Uzaktan yakına dağ sıraları
  [["#8a5a72", 0.7, 0.07, 1.3], ["#553f63", 0.77, 0.085, 2.1], ["#2b2747", 0.86, 0.07, 3.2]].forEach(([r, y, b, s], n) => {
    c.fillStyle = r; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) { const u = (x / W) * (yatay ? 2.1 : 1) * s * 3 + n * 1.9; c.lineTo(x, H * (y - b * (0.6 * Math.abs(Math.sin(u)) + 0.3 * Math.abs(Math.sin(u * 2.3 + 1)) + 0.08 * Math.sin(u * 7)))); }
    c.lineTo(W, H); c.fill();
  });
  c.fillStyle = "rgba(255,255,255,.95)"; c.textAlign = "center";
  if (yatay) { // oynatılan film: ince ilerleme çubuğu
    c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(W * 0.07, H * 0.915, W * 0.86, 7);
    c.fillStyle = "#fff"; c.fillRect(W * 0.07, H * 0.915, W * 0.33, 7); c.beginPath(); c.arc(W * 0.4, H * 0.92, 13, 0, 7); c.fill();
  } else { c.font = "300 220px Geist, sans-serif"; c.fillText("20:45", W / 2, H * 0.24); c.font = "500 44px Geist, sans-serif"; c.fillText("Cuma, 25 Aralık", W / 2, H * 0.285); }
  return t.toDataURL("image/png").split(",")[1];
}"""


def main() -> None:
    arac, hedef = sys.argv[1], Path(sys.argv[2])
    hedef.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge", headless=True)
        s = t.new_page(viewport={"width": 1000, "height": 700})
        s.goto(f"http://localhost:5000/tasarim-araclari/{arac}/index.html?tam=1", wait_until="load", timeout=120000)
        s.wait_for_function("() => window.__ADJY_YONTU && window.__ADJY_YONTU.hazir", timeout=90000)
        if arac == "ejderha-lamba":
            v = s.evaluate("""async () => { const m = await import("/tasarim-araclari/_adjy/lamba-ortak.js"); return { ampul: m.AMPUL, duy: m.duyProfil(window.__ADJY_YONTU.blender().bilgi.plakaUst) }; }""")
            (hedef / "duy.json").write_text(json.dumps(v), encoding="utf-8")
        else:
            for y in (False, True):
                (hedef / ("yatay.png" if y else "dik.png")).write_bytes(base64.b64decode(s.evaluate(EKRAN, y)))
        for ad in s.evaluate("() => [...document.querySelectorAll('[data-hazir]')].map(b => b.dataset.hazir)"):
            s.evaluate("a => document.querySelector(`[data-hazir=\"${a}\"]`).click()", ad)
            s.wait_for_timeout(400)
            s.wait_for_function("() => window.__ADJY_YONTU.hazir", timeout=90000)
            v = s.evaluate("() => window.__ADJY_YONTU.blender()")
            for q in v["parcalar"]:
                (hedef / f"{ad}-{q['ad']}.stl").write_bytes(base64.b64decode(q.pop("stl")))
            (hedef / f"{ad}.json").write_text(json.dumps(v), encoding="utf-8")
            print(ad, [q["ad"] for q in v["parcalar"]], v["bilgi"]["renk"], flush=True)
        t.close()


if __name__ == "__main__":
    main()
