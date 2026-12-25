# -*- coding: utf-8 -*-
"""Yılbaşı hediye kutusu: ürün kareleri ve açılış filmi (Blender 4.x, Cycles).

    blender -b -P scripts/render/hediye_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> aracın kendi ağlarıdır (urun-renderleri.py sahne_yaz: sahne.json +
ag*.bin, mm, kapak 100° açık). Hiçbir parça elle modellenmez: müşteri ne basılıyorsa
onu görür. Kip: "kapak" | "parcalar" | "anim" (kare, 7 sn) | "film" (1280×800, 3,8 sn).
anim ve film kiplerinde <çıktı> kare klasörüdür (####.png).

ADJY_BOY kenar (piksel), ADJY_ORNEK örnek sayısı, ADJY_KARELER denenecek kareler.
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from ortam import isik_alan, kutu, mat_ahsap, mat_duvar  # noqa: E402
from yilbasi_ortam import SERIN, SICAK, agac, bak, dal_susu, dunya, hediye, sc, yeni_dallar  # noqa: E402
from studyo_blender import ag_kur, pla  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
BOY = int(os.environ.get("ADJY_BOY", 1100))
ORAN = float(os.environ.get("ADJY_ORAN", 1))  # yükseklik / genişlik; /yilbasi galerisi 0.75
MM = 0.001
HAREKET = KIP in ("anim", "film")
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 96))
sc.cycles.denoising_use_gpu = True
sc.view_settings.exposure = 0.45
sc.render.resolution_x, sc.render.resolution_y = (1280, 800) if KIP == "film" else (BOY, round(BOY * ORAN))

# Aracın ölçüleri (main.js KUTU): menteşe ekseni kapağın döndüğü yer
HB, KAPAK, MR, MBOS, ACI = 31.6, 2.4, 3.5, 0.6, 100


def urun():
    """Döner: (kutu parçaları, kapak, [süs kökü], [yastık], plaka kökü)"""
    with open(os.path.join(KLASOR, "sahne.json"), encoding="utf-8") as f:
        S = json.load(f)
    mats, sabit, susler, yastik, kapak = {}, [], [], [], None
    plaka = bpy.data.objects.new("plaka", None)
    sc.collection.objects.link(plaka)
    arka = max(a["kutu"][4] for a in S["aglar"] if a["ad"] == "kutu")
    eksen = Vector((0, arka - MR, HB + KAPAK - MR)) * MM

    def bagla(o, kok):
        o.parent = kok
        o.matrix_parent_inverse = kok.matrix_basis.inverted()

    for a in S["aglar"]:
        v = np.fromfile(os.path.join(KLASOR, a["dosya"]), dtype=np.float32).reshape(-1, 3) * MM
        o = ag_kur(a["ad"], v)
        if a["renk"] not in mats:
            # Hareketli karede katman çizgisi titrer: piksel büyük verilince söner
            mats[a["renk"]] = pla(a["ad"], a, 1.0 if HAREKET else 0.09)
            if HAREKET:  # kalkan süs lambayı yansıtınca kırmızı pembeye, siyah griye dönüyordu
                next(d for d in mats[a["renk"]].node_tree.nodes if d.type == "BSDF_PRINCIPLED").inputs["Specular IOR Level"].default_value = 0.1
        o.data.materials.append(mats[a["renk"]])
        ad = a["ad"]
        if ad == "kapak":
            kapak = bpy.data.objects.new("menteşe", None)
            kapak.location = eksen
            sc.collection.objects.link(kapak)
            bagla(o, kapak)
        elif ad == "govde":
            k = a["kutu"]
            kok = bpy.data.objects.new("süs", None)
            kok.location = Vector(((k[0] + k[3]) / 2, (k[1] + k[4]) / 2, k[2])) * MM
            sc.collection.objects.link(kok)
            bagla(o, kok)
            susler.append(kok)
        elif ad == "yazi":
            bagla(o, susler[-1])
        elif ad == "yastik":
            yastik.append(o)
        elif ad.startswith("plaka"):
            bagla(o, plaka)
        else:
            sabit.append(o)
    return sabit, kapak, susler, yastik, plaka


def ac(kapak, derece):
    """0 = kapalı, 100 = aracın açık duruşu"""
    kapak.rotation_euler.x = math.radians(ACI - derece)


def mekan(cam=Vector((-0.5, 1.15, -0.78)), isik=24):
    kutu("masa", (3.4, 1.5, 0.035), Vector((0, 0.18, -0.0175)), 0, mat_ahsap("masa", "#3b281c", "#77553c", 0, derz=0, cila=0.35), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 2.0, 0.6)), 0, mat_duvar("duvar", (0.22, 0.2, 0.18, 1)), 0)
    agac(cam, 2.1, 0.76, isik=isik)
    dunya("#ffdcb0", 0.1)


def isiklar(guc=1.0):
    isik_alan("ana", Vector((-0.8, -0.75, 1.15)), Vector((0, 0, 0.02)), 0.7, 27 * guc, (1.0, 0.88, 0.72))
    isik_alan("kenar", Vector((0.85, 0.75, 0.65)), Vector((0, 0, 0.03)), 0.4, 10 * guc, (1.0, 0.72, 0.42))
    isik_alan("dolgu", Vector((0.95, -1.0, 0.7)), Vector((0, 0, 0.02)), 0.9, 10 * guc, SERIN)


def sahne_kapak():
    _, kapak, *_ = urun()
    ac(kapak, 100)
    mekan()
    hediye(Vector((0.21, 0.1, 0)), (0.12, 0.1, 0.075), 0.35, "#a3161c", "#e9e2d2")
    dal_susu(Vector((-0.27, 0.06, 0)), 9, 0.03, 0.1, yeni_dallar())
    isiklar()
    m = Vector((0.012, -0.012, 0.096))
    bak(m + Vector((0.2, -0.76, 0.64)), m, 83 * ORAN, 7.1, (0, -0.04, 0.02))


def sahne_parcalar():
    """Kutunun içinden çıkanlar: yastıklı boş kutu, dört süs ve isim plakası"""
    sabit, kapak, susler, yastik, plaka = urun()
    ac(kapak, 100)
    tasi = Matrix.Translation(Vector((0, 0.115, 0)))
    for o in [*sabit, *yastik, kapak]:
        o.location = tasi @ o.location
    plaka.location = Vector((0, 0.108, 0))
    for i, k in enumerate(susler):
        k.location = Vector(((i - 1.5) * 0.092, -0.105 - (0.012 if i in (0, 3) else 0), 0.0002))
        k.rotation_euler.z = math.radians((8, -5, 6, -9)[i])
    mekan(Vector((-0.5, 1.4, -0.78)))
    isiklar(1.15)
    m = Vector((0.0, 0.036, 0.085))
    bak(m + Vector((0.0, -0.82, 0.92)), m, 80 * ORAN, 9)


# ---------------------------------------------------------------- HAREKET
def yumusak(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def oynat(N, acilis, cikis, sure, ara, don):
    """Kapalı kutu açılır; süsler sırayla yuvasından yükselip kendini gösterir ve yerine oturur."""
    _, kapak, susler, *_ = urun()
    mekan()
    dal_susu(Vector((-0.27, 0.06, 0)), 8, 0.03, 0.1, yeni_dallar())
    hediye(Vector((0.23, 0.12, 0)), (0.12, 0.1, 0.075), 0.35, "#a3161c", "#e9e2d2")
    isiklar()
    yer = [k.location.copy() for k in susler]
    genis = KIP == "film"
    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        ac(kapak, 100 * yumusak((f - acilis[0]) / (acilis[1] - acilis[0])))
        for i, k in enumerate(susler):
            t = (f - cikis - i * ara) / sure
            h = math.sin(math.pi * min(1, max(0, t))) ** 0.8 if 0 < t < 1 else 0
            k.location = yer[i] + Vector((0, -0.02 * h, 0.085 * h))
            k.rotation_euler = (math.radians(44 * h), 0, math.radians(don * math.sin(2 * math.pi * min(1, max(0, t)))))
        g = yumusak(f / N)
        a = math.radians(-20 + 32 * g)
        m = Vector((0, -0.012 - 0.01 * g, 0.02 + (0.05 if genis else 0.082) * yumusak((f - acilis[0]) / 40)))
        uz = (1.0 - 0.1 * g) * (1.02 if genis else 1.0)
        e = math.radians(33 + 9 * g)
        bak(m + uz * Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))), m, 80 if genis else 75, 7.1)
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if HAREKET:
    sc.render.use_persistent_data = True
    if KIP == "anim":
        oynat(168, (12, 50), 52, 34, 21, 14)
    else:
        oynat(92, (6, 34), 32, 26, 9, 10)
else:
    {"kapak": sahne_kapak, "parcalar": sahne_parcalar}[KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
