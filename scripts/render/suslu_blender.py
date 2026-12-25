# -*- coding: utf-8 -*-
"""Süslü Kedi: ürün kareleri ve videosu (Blender 4.x, Cycles).

    python scripts/figur-sahne.py suslu-kedi __ADJY_SK <sahne klasörü>
    blender -b -P scripts/render/suslu_blender.py -- <sahne klasörü> <kip> <çıktı>

Yayındaki kareler atölyedeki asıl STL ile çizildi (<paket>-kedi.stl onunla değiştirildi).
Kip: "duman" | "altin" | "pamuk" | "gece" | "boylar" | "parcalar" | "anim" (bkz. figur_ortak.py).
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figur_ortak import Model, bak, ciz, gunes, isik, isik_alan, kareler, kutu, mat_ahsap, mat_duvar, oda, sc, yum  # noqa: E402
from ortam import bitki, kitaplar  # noqa: E402
from esya import vazo_dal  # noqa: E402


def kedi(ad, konum=(0, 0, 0), don=0.0):
    return Model(ad, konum, don, kesin={"kedi": 75}, iz=0.12)


def sahne_duman():
    """Gri kedi konsolda, pencere ışığında"""
    kedi("duman", (0, 0, 0), 26)
    oda((0.43, 0.38, 0.33, 1), 0.42, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.27, 0.22, 0)), 0.1, random.Random(4))
    bitki(Vector((0.27, 0.24, 0)), 1.0, random.Random(3), "#c9b9a0")
    gunes((-0.8, -0.55, 0.6), 2.0)
    isik(14, 4.5, 0.09)
    sc.view_settings.exposure = -0.45
    m = Vector((0.0, 0, 0.078))
    bak(m + Vector((-0.02, -0.58, 0.105)), m, 92, 7, (0, -0.03, 0.10))


def sahne_altin():
    """Altın ipek, yakından"""
    kedi("altin", (0, 0, 0), 30)
    oda((0.13, 0.17, 0.17, 1), 0.46, ("#2c1c12", "#6a4429"))
    isik(15, 6, 0.1, 0.34)
    sc.view_settings.exposure = -0.05
    m = Vector((-0.002, 0, 0.100))
    bak(m + Vector((0.0, -0.58, 0.075)), m, 96, 7, (0, -0.03, 0.12))


def sahne_pamuk():
    """Beyaz kedi, adı kaidede"""
    kedi("pamuk", (0, 0, 0), 14)
    kutu("masa", (3.2, 1.4, 0.03), Vector((0, -0.2, -0.015)), 0, mat_ahsap("kayin", "#b08a5e", "#d8b98c", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 0.55, 1.2)), 0, mat_duvar("duvar", (0.33, 0.41, 0.47, 1)), 0)
    vazo_dal(Vector((-0.23, 0.22, 0)), 0.9, "#d8cbb3")
    kitaplar(Vector((0.26, 0.20, 0)), 0.1, random.Random(7))
    gunes((-0.8, -0.5, 0.55), 1.6)
    isik(11, 3.5, 0.1)
    sc.view_settings.exposure = -0.5
    m = Vector((0.0, -0.01, 0.074))
    bak(m + Vector((0.015, -0.56, 0.175)), m, 92, 8, (0, -0.05, 0.07))


def sahne_gece():
    """Siyah kedi, 18 cm: kontur ışığı kıvrımları çizer"""
    kedi("gece", (0, 0, 0), 24)
    oda((0.42, 0.36, 0.29, 1), 0.44, ("#4a2e1b", "#96683f"))
    kitaplar(Vector((-0.30, 0.22, 0)), 0.14, random.Random(9))
    gunes((0.85, -0.35, 0.6), 2.6)
    isik(17, 7, 0.12, 0.32)
    isik_alan("yan", Vector((-0.8, -0.1, 0.4)), Vector((0, 0, 0.1)), 0.35, 10, (0.85, 0.92, 1.0))
    sc.view_settings.exposure = -0.4
    m = Vector((0.0, 0, 0.093))
    bak(m + Vector((-0.02, -0.71, 0.115)), m, 92, 8, (0, -0.03, 0.12))


def sahne_boylar():
    """12, 15 ve 18 cm yan yana"""
    for ad, x, y, d in (("sade", -0.135, -0.03, 26), ("yakut", -0.012, -0.01, 18), ("gece", 0.128, 0.02, 12)):
        kedi(ad, (x, y, 0), d)
    oda((0.52, 0.47, 0.40, 1), 0.46, ("#6b4526", "#b9864f"))
    gunes((-0.7, -0.7, 0.6), 2.0)
    isik(20, 8, 0.1)
    sc.view_settings.exposure = -0.55
    m = Vector((0.010, 0, 0.084))
    bak(m + Vector((0.0, -1.0, 0.165)), m, 88, 9, (0, -0.04, 0.10))


def sahne_parcalar():
    """Kedi ve isimli kaide ayrı basılır"""
    M = kedi("duman", (0, 0, 0), 0)
    M.p["kedi"].location = (-0.055, 0.03, -M.b["boy"] * 0.001 + M.b["kedi"] * 0.001)
    M.p["kedi"].rotation_euler.z = math.radians(24)
    for k in ("kaide", "yazi"):
        M.p[k].location = (0.062, -0.01, 0)
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    isik(13, 6, 0.07, 0.32)
    sc.view_settings.exposure = -0.1
    m = Vector((-0.004, 0.0, 0.066))
    bak(m + Vector((0.015, -0.60, 0.27)), m, 88, 11)


N = 168


def anim():
    """7 sn: kedi kaidesine iner, kamera çevresinde döner; öteki renkler"""
    H = {a: kedi(a, (0, 0, 0), 20) for a in ("duman", "altin", "pamuk", "yakut")}
    oda((0.43, 0.38, 0.33, 1), 0.46, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.30, 0.25, 0)), 0.1, random.Random(4))
    bitki(Vector((0.31, 0.27, 0)), 1.0, random.Random(3), "#c9b9a0")
    gunes((-0.8, -0.55, 0.6), 2.0)
    isik(15, 5, 0.09)
    sc.view_settings.exposure = -0.42
    KESIM = (("duman", 0), ("altin", 100), ("pamuk", 124), ("yakut", 147))
    for f, yol in kareler(N):
        ad, bas = [k for k in KESIM if f >= k[1]][-1]
        for a, h in H.items():
            h.goster(a == ad)
        if ad == "duman":
            H[ad].p["kedi"].location.z = 0.075 * (1 - yum((f - 6) / 34))
        else:
            k = min(1, (f - bas) / 9)
            s = 1 + 0.035 * math.sin(math.pi * k) * (1 - k)
            H[ad].kok.scale = (s, s, s)
        w = math.radians(-34 + 62 * (f - 1) / (N - 1))
        m = Vector((0, 0, 0.082))
        bak(m + Vector((math.sin(w) * 0.66, -math.cos(w) * 0.66, 0.13)), m, 86, 8, (0, -0.03, 0.10))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


ciz({"duman": sahne_duman, "altin": sahne_altin, "pamuk": sahne_pamuk, "gece": sahne_gece, "boylar": sahne_boylar, "parcalar": sahne_parcalar}, anim)
