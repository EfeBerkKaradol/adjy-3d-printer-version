# -*- coding: utf-8 -*-
"""Süslü Hayvan (kurt, ayı, aslan başı, at, geyik, ceylan): ürün kareleri ve videosu (Blender 4.x, Cycles).

    python scripts/figur-sahne.py suslu-hayvan __ADJY_SH <sahne klasörü>
    blender -b -P scripts/render/hayvan_blender.py -- <sahne klasörü> <kip> <çıktı>

Kip: "kurt" | "aslan" | "at" | "geyik" | "ceylan" | "ayi" | "altili" | "parcalar" | "anim" (bkz. figur_ortak.py).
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


def heykel(ad, konum=(0, 0, 0), don=0.0):
    return Model(ad, konum, don, kesin={"heykel": 75}, iz=0.12)


def sahne_kurt():
    """Gri kurt konsolda, pencere ışığında"""
    heykel("kurt", (0, 0, 0), 26)
    oda((0.43, 0.38, 0.33, 1), 0.42, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.28, 0.22, 0)), 0.1, random.Random(4))
    bitki(Vector((0.29, 0.24, 0)), 1.0, random.Random(3), "#c9b9a0")
    gunes((-0.8, -0.55, 0.6), 2.0)
    isik(14, 4.5, 0.09)
    sc.view_settings.exposure = -0.45
    m = Vector((0.0, 0, 0.082))
    bak(m + Vector((-0.02, -0.54, 0.095)), m, 92, 7, (0, -0.03, 0.10))


def sahne_aslan():
    """Altın ipek aslan başı, akşam, yakından"""
    heykel("aslan", (0, 0, 0), 24)
    oda((0.13, 0.17, 0.17, 1), 0.46, ("#2c1c12", "#6a4429"))
    isik(15, 6, 0.1, 0.34)
    sc.view_settings.exposure = -0.05
    m = Vector((-0.002, 0, 0.088))
    bak(m + Vector((0.0, -0.62, 0.075)), m, 94, 7, (0, -0.05, 0.10))


def sahne_at():
    """Siyah at: kontur ışığı oymaları çizer"""
    heykel("at", (0, 0, 0), -52)
    oda((0.42, 0.36, 0.29, 1), 0.44, ("#4a2e1b", "#96683f"))
    kitaplar(Vector((0.27, 0.22, 0)), 0.14, random.Random(9))
    gunes((-0.85, -0.35, 0.6), 2.6)
    isik(17, 7, 0.12, 0.32)
    isik_alan("yan", Vector((0.8, -0.1, 0.4)), Vector((0, 0, 0.1)), 0.35, 10, (0.85, 0.92, 1.0))
    sc.view_settings.exposure = -0.35
    m = Vector((0.0, 0, 0.084))
    bak(m + Vector((-0.02, -0.56, 0.095)), m, 92, 8, (0, -0.03, 0.11))


def sahne_ayi():
    """Beyaz ayı, adı kaidede"""
    heykel("ayi", (0, 0, 0), 18)
    kutu("masa", (3.2, 1.4, 0.03), Vector((0, -0.2, -0.015)), 0, mat_ahsap("kayin", "#b08a5e", "#d8b98c", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 0.55, 1.2)), 0, mat_duvar("duvar", (0.33, 0.41, 0.47, 1)), 0)
    vazo_dal(Vector((-0.25, 0.22, 0)), 0.9, "#d8cbb3")
    kitaplar(Vector((0.28, 0.20, 0)), 0.1, random.Random(7))
    gunes((-0.9, -0.12, 0.5), 1.7)
    isik(6, 1.6, 0.06, 0.16)
    sc.view_settings.exposure = -0.7
    m = Vector((0.0, -0.01, 0.078))
    bak(m + Vector((0.015, -0.55, 0.13)), m, 92, 8, (0, -0.05, 0.08))


def sahne_geyik():
    """Kızıl geyik, 18 cm: boynuzlar koyu duvarda"""
    heykel("geyik", (0, 0, 0), -30)
    oda((0.16, 0.19, 0.19, 1), 0.48, ("#2c1c12", "#6a4429"))
    kitaplar(Vector((-0.30, 0.24, 0)), 0.12, random.Random(12))
    isik(17, 7, 0.1, 0.32)
    isik_alan("yan", Vector((0.6, 0.25, 0.45)), Vector((0, 0, 0.12)), 0.3, 9, (1.0, 0.85, 0.7))
    sc.view_settings.exposure = -0.1
    m = Vector((-0.005, 0, 0.099))
    bak(m + Vector((0.0, -0.68, 0.07)), m, 92, 8, (0, -0.03, 0.12))


def sahne_ceylan():
    """Beyaz ceylan, altın kaide: gövdesi yandan"""
    heykel("ceylan", (0, 0, 0), -56)
    oda((0.30, 0.36, 0.33, 1), 0.48, ("#5a3820", "#a5733f"))
    bitki(Vector((0.30, 0.27, 0)), 1.0, random.Random(5), "#c9b9a0")
    gunes((-0.9, -0.12, 0.5), 1.6)
    isik(8, 2.4, 0.07, 0.18)
    sc.view_settings.exposure = -0.65
    m = Vector((0.005, 0, 0.078))
    bak(m + Vector((0.0, -0.66, 0.16)), m, 90, 8, (-0.02, -0.03, 0.10))


def sahne_altili():
    """Altı hayvan: ortada geyik, önde ceylan"""
    for ad, x, y, d in (("ayi", -0.205, 0.05, 26), ("geyik", -0.045, 0.09, 16), ("at", 0.150, 0.09, -50), ("aslan", -0.125, -0.13, 14), ("ceylan", 0.055, -0.15, -48), ("kurt", 0.180, -0.115, -16)):
        heykel(ad, (x, y, 0), d)
    oda((0.42, 0.38, 0.33, 1), 0.60, ("#5a3820", "#a5733f"))
    gunes((-0.7, -0.7, 0.6), 1.7)
    isik(20, 7, 0.1)
    sc.view_settings.exposure = -0.6
    m = Vector((0.012, 0, 0.088))
    bak(m + Vector((0.0, -1.18, 0.32)), m, 74, 14, (0, -0.08, 0.09))


def sahne_parcalar():
    """Heykel ve isimli kaide ayrı basılır"""
    M = heykel("kurt", (0, 0, 0), 0)
    M.p["heykel"].location = (-0.062, 0.03, -M.b["boy"] * 0.001 + M.b["heykel"] * 0.001)
    M.p["heykel"].rotation_euler.z = math.radians(24)
    for k in ("kaide", "yazi"):
        M.p[k].location = (0.068, -0.01, 0)
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    isik(13, 6, 0.07, 0.32)
    sc.view_settings.exposure = -0.1
    m = Vector((-0.004, 0.0, 0.070))
    bak(m + Vector((0.015, -0.65, 0.28)), m, 88, 11)


N = 168


def anim():
    """7 sn: kurt kaidesine iner, kamera çevresinde döner; sonra aslan, at, geyik, ceylan, ayı"""
    H = {a: heykel(a, (0, 0, 0), 20) for a in ("kurt", "aslan", "at", "geyik", "ceylan", "ayi")}
    oda((0.43, 0.38, 0.33, 1), 0.46, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.31, 0.25, 0)), 0.1, random.Random(4))
    bitki(Vector((0.32, 0.27, 0)), 1.0, random.Random(3), "#c9b9a0")
    gunes((-0.8, -0.55, 0.6), 2.0)
    isik(15, 5, 0.09)
    sc.view_settings.exposure = -0.42
    KESIM = (("kurt", 0), ("aslan", 58), ("at", 80), ("geyik", 102), ("ceylan", 124), ("ayi", 146))
    for f, yol in kareler(N):
        ad, bas = [k for k in KESIM if f >= k[1]][-1]
        for a, h in H.items():
            h.goster(a == ad)
        if ad == "kurt":
            H[ad].p["heykel"].location.z = 0.075 * (1 - yum((f - 6) / 34))
        else:
            k = min(1, (f - bas) / 9)
            s = 1 + 0.035 * math.sin(math.pi * k) * (1 - k)
            H[ad].kok.scale = (s, s, s)
        w = math.radians(-30 + 56 * (f - 1) / (N - 1))
        m = Vector((0, 0, 0.099 if ad == "geyik" else 0.084))
        bak(m + Vector((math.sin(w) * 0.70, -math.cos(w) * 0.70, 0.13)), m, 84, 8, (0, -0.03, 0.10))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


ciz({"kurt": sahne_kurt, "aslan": sahne_aslan, "at": sahne_at, "ayi": sahne_ayi, "geyik": sahne_geyik, "ceylan": sahne_ceylan, "altili": sahne_altili, "parcalar": sahne_parcalar}, anim)
