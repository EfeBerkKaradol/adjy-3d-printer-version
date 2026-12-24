# -*- coding: utf-8 -*-
"""alci-kalip.py çıktısını mağazaya alır.

    python scripts/alci-kalip-paketle.py <stl klasörü>

STL'ler gzip'li olarak ozel/kaliplar/<slug>/ altına (public DEĞİL: yalnız yönetici
indirir, /api/admin/kaliplar), dizini src/lib/kaliplar.json'a yazar.
"""
import gzip
import json
import shutil
import sys
from pathlib import Path

KAYNAK, KOK = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
dizin = {}
for k in sorted(p.parent for p in KAYNAK.glob("*/bilgi.json")):
    b = json.loads((k / "bilgi.json").read_text(encoding="utf-8"))
    hedef = KOK / "ozel" / "kaliplar" / k.name
    hedef.mkdir(parents=True, exist_ok=True)
    for d in b["dosyalar"]:
        d["ad"] = d["ad"][0].replace("i", "İ").upper() + d["ad"][1:]
        ham = (k / d["dosya"]).read_bytes()
        assert len(ham) == d["boyut"], d
        (hedef / (d["dosya"] + ".gz")).write_bytes(gzip.compress(ham, 9, mtime=0))
    shutil.copyfile(k / "onizleme.webp", hedef / "onizleme.webp")
    dizin[k.name] = b
(KOK / "src/lib/kaliplar.json").write_text(json.dumps(dizin, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print(len(dizin), "ürün,", sum(len(b["dosyalar"]) for b in dizin.values()), "parça")
