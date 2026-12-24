# -*- coding: utf-8 -*-
"""Litofan lamba özelleştirme videosu.

Işığın duvardan geçişi aracın kendi gölgelendiricisinde olduğundan Blender yerine kareler
tarayıcıdan alınır: dört hazır lamba sırayla, her birinde ışık yanar ve söner (40 kare, 10 fps).

Dev sunucusu 5000 portunda açıkken:
    python scripts/litofan-video.py public/tasarim-araclari/_gorsel/litofan-lamba.mp4
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

ADRES = "http://localhost:5000/tasarim-araclari/litofan-lamba/index.html?vitrin"
LAMBALAR = ["Doğum günü", "İstanbul hatırası", "Ay lambası", "Dağ manzarası"]
ISIK = [0, 30, 55, 72, 82, 82, 82, 82, 60, 30]
# Model tuvalin %40'ında durur: 800 px tuvalin soldaki 640 px'inde ortalanır
CSS = """#webgl-container { position: fixed !important; inset: 0 !important; width: 800px !important; height: 640px !important;
  max-height: none !important; min-height: 0 !important; z-index: 2147483000 !important; margin: 0 !important; border: 0 !important; }
#webgl-container > :not(canvas) { display: none !important; }
#webgl-canvas { width: 800px !important; height: 640px !important; }
[data-adjy-olcu], [data-adjy-olcu-dugme] { display: none !important; }
body * { transform: none !important; contain: none !important; }"""
YAZ_JS = """(alanlar) => { for (const [id, v] of Object.entries(alanlar)) { const e = document.getElementById(id); e.value = v;
  e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } }"""


def main() -> None:
    cikti = Path(sys.argv[1]).resolve()
    klasor = Path(tempfile.mkdtemp(prefix="adjy-litofan-"))
    with sync_playwright() as p:
        tarayici = p.chromium.launch(channel="msedge", headless=True)
        sayfa = tarayici.new_page(viewport={"width": 800, "height": 640}, device_scale_factor=2)
        sayfa.goto(ADRES, wait_until="load")
        sayfa.wait_for_function("() => window.ADJY && window.ADJY.hazirMi()", timeout=60000)
        sayfa.add_style_tag(content=CSS)
        no = 0
        for ad in LAMBALAR:
            sayfa.evaluate("a => [...document.querySelectorAll('button.adjy-hazir')].find((b) => b.textContent.includes(a)).click()", ad)
            sayfa.wait_for_timeout(7000)
            # Alt yazı bu açıda kenara kıvrılıyor: videoda yalnız fotoğraf
            sayfa.evaluate(YAZ_JS, {"Alt_Yazi": "", "Alt_Tarih": ""})
            sayfa.wait_for_timeout(9000)
            for guc in ISIK:
                sayfa.evaluate(YAZ_JS, {"Ic_Isik_Test_Slider": guc})
                sayfa.wait_for_timeout(700)
                sayfa.screenshot(path=str(klasor / f"kare_{no:03d}.png"), clip={"x": 0, "y": 0, "width": 640, "height": 640})
                no += 1
        tarayici.close()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "10", "-i", str(klasor / "kare_%03d.png"), "-vf", "scale=640:640:flags=lanczos",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "25", "-preset", "slow", "-movflags", "+faststart", "-an", str(cikti)], check=True)
    print(cikti.name, no, "kare", cikti.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
