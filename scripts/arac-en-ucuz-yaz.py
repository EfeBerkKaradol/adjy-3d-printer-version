"""arac-en-ucuz.py çıktısını catalog.ts'e yazar.

Her araç kaydında `varsayilan:` satırının altına `enUcuz:` eklenir (varsa
güncellenir). Ölçüm aracın `sinir` aralığının altında kalırsa alt sınır
ölçüme indirilir; yoksa sunucu ölçümü sınıra çeker ve fiyat tutmaz.

    python scripts/arac-en-ucuz-yaz.py cikti.json
"""
import json
import math
import re
import sys
from pathlib import Path

KATALOG = Path(__file__).resolve().parent.parent / "src/lib/tasarim/catalog.ts"


def maliyet(o):
    return o["kutleG"] * 0.85 * 1.05 + o["sureSaat"] * 12


def sayi(v, basamak):
    s = f"{v:.{basamak}f}".rstrip("0").rstrip(".")
    return s or "0"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    olcum = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    ham = KATALOG.read_text(encoding="utf-8")
    crlf = "\r\n" in ham
    s = ham.replace("\r\n", "\n")
    for arac, r in olcum.items():
        e = r.get("enUcuz")
        if not e:
            print("atlandı (ölçüm yok):", arac)
            continue
        v = r.get("varsayilan")
        # Son ölçüm varsayılandan ucuz değilse arama tutarsız kalmıştır: yazılmaz
        if v and maliyet(e) >= maliyet(v) - 0.01:
            print("atlandı (varsayılandan ucuz değil):", arac, e, v)
            continue
        bas = s.find(f'\n    id: "{arac}",')
        if bas < 0:
            print("katalogda yok:", arac)
            continue
        son = s.find('\n    id: "', bas + 10)
        son = len(s) if son < 0 else son
        kayit = s[bas:son]
        # Kütle aşağı yuvarlanmaz: başlayan fiyat gerçekte kurulabilenin altında kalmasın
        k = math.ceil(e["kutleG"] * 10) / 10
        h = math.ceil(e["sureSaat"] * 100) / 100
        satir = f"    enUcuz: {{ kutleG: {sayi(k, 1)}, sureSaat: {sayi(h, 2)} }},"
        if "\n    enUcuz:" in kayit:
            kayit = re.sub(r"\n    enUcuz: \{[^}]*\},", "\n" + satir, kayit)
        else:
            kayit = re.sub(r"(\n    varsayilan: \{[^}]*\},)", r"\1\n" + satir, kayit, count=1)
        m = re.search(r"sinir: \{ kutleG: \[([\d.]+), ([\d.]+)\], sureSaat: \[([\d.]+), ([\d.]+)\] \}", kayit)
        if m:
            kmin, kmax, hmin, hmax = (float(x) for x in m.groups())
            yeni_k = min(kmin, math.floor(k))
            yeni_h = min(hmin, math.floor(h * 10) / 10)
            if yeni_k <= 0:
                yeni_k = 1
            if yeni_h <= 0:
                yeni_h = 0.1
            if (yeni_k, yeni_h) != (kmin, hmin):
                kayit = kayit.replace(
                    m.group(0),
                    f"sinir: {{ kutleG: [{sayi(yeni_k, 1)}, {m.group(2)}], sureSaat: [{sayi(yeni_h, 2)}, {m.group(4)}] }}",
                )
        s = s[:bas] + kayit + s[son:]
        print(f"{arac:28s} enUcuz {k} g / {h} sa")
    if crlf:
        s = s.replace("\n", "\r\n")
    KATALOG.write_text(s, encoding="utf-8")


if __name__ == "__main__":
    main()
