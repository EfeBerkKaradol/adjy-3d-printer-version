"""Hazır paket düğmelerinin küçük resimlerini araçların kendi 3B sahnesinden çeker.

Dev sunucusu 5000 portunda açıkken:
    python scripts/hazir-kareleri.py                  # tüm araçlar
    python scripts/hazir-kareleri.py --yalniz nfc-qr,saksi

Her araçta hazır düğmeler (köprünün .adjy-hazir'ı ya da ADJY_ARAC.hazirSecici) sırayla
tıklanır, model kurulunca modelin ekrandaki kutusu kırpılır ve
public/tasarim-araclari/_gorsel/hazir/<id>-<sıra>.webp yazılır. liste.json araç başına
kare sayısını tutar (kopru.js olmayan resme istek atmasın diye).
Tarayıcı olarak kurulu Edge kullanılır.
"""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

KOK = Path(__file__).resolve().parent.parent / "public" / "tasarim-araclari"
CIKTI = KOK / "_gorsel" / "hazir"
ADRES = "http://localhost:5000/tasarim-araclari/{arac}/index.html"
GEN, YUK = 480, 360

GIZLE_CSS = """
.adjy-igne-katman, .adjy-igne-cizgiler, .adjy-secim-etiket, .adjy-secim-ipucu, .adjy-balon,
.adjy-tur, .adjy-tur-perde, [data-adjy-olcu], [data-adjy-olcu-dugme] { display: none !important; }
"""

DUGMELER_JS = """() => {
  const A = window.ADJY_ARAC || {};
  return document.querySelectorAll(A.hazirSecici || '.adjy-hazir').length;
}"""

TIKLA_JS = """(i) => {
  const A = window.ADJY_ARAC || {};
  const b = document.querySelectorAll(A.hazirSecici || '.adjy-hazir')[i];
  if (b) b.click();
  return !!b;
}"""

# Model kurulunca ölçüm durulur; iki ardışık okuma aynıysa hazır sayılır
OLCUM_JS = """() => {
  try {
    const A = window.ADJY;
    if (!A || (A.hazirMi && !A.hazirMi())) return null;
    const p = A.paket && A.paket();
    return JSON.stringify(p && p.olcum || null);
  } catch (e) { return null; }
}"""

# Modelin ekran kutusunu bulup kırpar; çizim tamponu silinmeden aynı karede okunur
CEK_JS = """async ([GEN, YUK]) => {
  let M = window.ADJY_OLCU && window.ADJY_OLCU.model();
  if (!M || !M.tuval || !M.kamera) return null;
  // Izgara ve çizgiler küçük resimde görünmesin (kareden sonra geri açılır)
  const gizli = [];
  M.sahne.traverse(o => { if (o.visible && (o.isLine || o.type === 'GridHelper')) { o.visible = false; gizli.push(o); } });
  window.dispatchEvent(new Event('resize'));
  await new Promise(r => setTimeout(r, 400));
  setTimeout(() => gizli.forEach(o => { o.visible = true; }), 1500);
  M = window.ADJY_OLCU.model();
  const T = M.T, t = M.tuval;
  const kutu = new T.Box3();
  (M.aglar.length ? M.aglar : [M.sahne]).forEach(o => kutu.expandByObject(o));
  if (kutu.isEmpty()) return null;
  M.kamera.updateMatrixWorld();
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (let i = 0; i < 8; i++) {
    const v = new T.Vector3(i & 1 ? kutu.max.x : kutu.min.x, i & 2 ? kutu.max.y : kutu.min.y, i & 4 ? kutu.max.z : kutu.min.z).project(M.kamera);
    const sx = (v.x + 1) / 2, sy = (1 - v.y) / 2;
    x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
  }
  const W = t.width, H = t.height;
  let cx = (x0 + x1) / 2 * W, cy = (y0 + y1) / 2 * H;
  let w = Math.max((x1 - x0) * W, 40) * 1.18, h = Math.max((y1 - y0) * H, 40) * 1.18;
  if (w / h > GEN / YUK) h = w * YUK / GEN; else w = h * GEN / YUK;
  // Model sığıyorsa kırpım tuvalin içinde kalsın: kenarda düz renk şerit çıkmaz
  const sig = Math.min(1, W / w, H / h);
  if (sig * 1.18 >= 1.01) { w *= sig; h *= sig; cx = Math.min(W - w / 2, Math.max(w / 2, cx)); cy = Math.min(H - h / 2, Math.max(h / 2, cy)); }
  const bg = getComputedStyle(t.parentElement || t).backgroundColor;
  const zemin = (!bg || bg === 'rgba(0, 0, 0, 0)') ? '#ECEAE5' : bg;
  return await new Promise(son => requestAnimationFrame(() => {
    const c = document.createElement('canvas');
    c.width = GEN; c.height = YUK;
    const x = c.getContext('2d', { willReadFrequently: true });
    // Kırpım tuvalden taşarsa boşluk sahnenin kendi zemin rengiyle dolsun (köşe pikseli)
    const k = document.createElement('canvas'); k.width = k.height = 1;
    const kx = k.getContext('2d'); kx.fillStyle = zemin; kx.fillRect(0, 0, 1, 1);
    kx.drawImage(t, 2, 2, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = kx.getImageData(0, 0, 1, 1).data;
    x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, GEN, YUK);
    x.drawImage(t, cx - w / 2, cy - h / 2, w, h, 0, 0, GEN, YUK);
    // Boş tampon (araç bu karede çizmedi) -> null
    const d = x.getImageData(0, 0, GEN, YUK).data;
    let fark = 0;
    for (let i = 0; i < d.length; i += 4 * 97) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 24) fark++;
    son(fark > 20 ? c.toDataURL('image/webp', 0.84) : null);
  }));
}"""


def bekle(sayfa) -> None:
    onceki, ayni = None, 0
    for _ in range(40):
        sayfa.wait_for_timeout(400)
        o = sayfa.evaluate(OLCUM_JS)
        if o is not None and o == onceki:
            ayni += 1
            if ayni >= 2:
                break
        else:
            ayni = 0
        onceki = o
    sayfa.wait_for_timeout(500)


def main() -> None:
    CIKTI.mkdir(parents=True, exist_ok=True)
    liste_yolu = CIKTI / "liste.json"
    liste = json.loads(liste_yolu.read_text(encoding="utf-8")) if liste_yolu.exists() else {}
    yalniz = set(sys.argv[sys.argv.index("--yalniz") + 1].split(",")) if "--yalniz" in sys.argv else None
    araclar = sorted(d.name for d in KOK.iterdir() if d.is_dir() and not d.name.startswith("_") and (d / "adjy.js").exists())
    with sync_playwright() as p:
        tarayici = p.chromium.launch(channel="msedge", headless=True)
        for arac in araclar:
            if yalniz and arac not in yalniz:
                continue
            sayfa = tarayici.new_page(viewport={"width": 1400, "height": 900}, device_scale_factor=1)
            # İlk ziyaret ipucu ve tur çıkmasın
            sayfa.add_init_script("try{localStorage.setItem('adjy-secim-ipucu','1')}catch(e){}")
            try:
                sayfa.goto(ADRES.format(arac=arac), wait_until="networkidle", timeout=60000)
                sayfa.add_style_tag(content=GIZLE_CSS)
                bekle(sayfa)
                adet = sayfa.evaluate(DUGMELER_JS)
                yazilan = 0
                for i in range(adet):
                    sayfa.evaluate(TIKLA_JS, i)
                    bekle(sayfa)
                    veri = sayfa.evaluate(CEK_JS, [GEN, YUK])
                    if not veri:
                        print(f"  {arac} #{i + 1}: kare boş", flush=True)
                        break
                    (CIKTI / f"{arac}-{i + 1}.webp").write_bytes(base64.b64decode(veri.split(",", 1)[1]))
                    yazilan += 1
                if yazilan:
                    liste[arac] = yazilan
                else:
                    liste.pop(arac, None)
                print(f"{arac}: {yazilan}/{adet}", flush=True)
            except Exception as e:  # bir aracın hatası diğerlerini durdurmasın
                print(f"{arac}: HATA {e}", flush=True)
            finally:
                sayfa.close()
        tarayici.close()
    liste_yolu.write_text(json.dumps(dict(sorted(liste.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
