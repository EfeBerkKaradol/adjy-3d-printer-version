# -*- coding: utf-8 -*-
"""Duktur Böcek: ürün kareleri ve videosu (Blender 4.x, Cycles).

    python scripts/figur-sahne.py duktur-bocek __ADJY_DB <sahne klasörü>
    blender -b -P scripts/render/duktur_blender.py -- <sahne klasörü> <kip> <çıktı>

Kip: "acil" | "lululu" | "forma" | "diva" | "terlik" | "parcalar" | "anim" (bkz. figur_ortak.py).
"""
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figur_ortak import Model, bak, ciz, gunes, isik, kareler, kutu, mat_ahsap, mat_duvar, oda, sc, yum  # noqa: E402
from ortam import bitki, kitaplar  # noqa: E402


def bocek(ad, konum=(0, 0, 0), don=0.0):
    return Model(ad, konum, don, kesin={"govde": 60, "kabuk": 60, "yuz": 60, "boa": 60, "goz": 60, "stetoskop": 60})


# ---------------------------------------------------------------- SAHNELER
def sahne_acil():
    """Önlüklü Duktur, çalışma masasında"""
    bocek("yetisin", (-0.02, 0, 0), 10)
    oda((0.36, 0.47, 0.46, 1), 0.36, ("#6b4526", "#b9864f"))
    kitaplar(Vector((-0.23, 0.20, 0)), 0.1, random.Random(4))
    bitki(Vector((0.23, 0.22, 0)), 0.9, random.Random(3), "#d9d2c4")
    gunes((-0.65, -0.8, 0.6), 1.9)
    isik(13, 6, 0.08)
    sc.view_settings.exposure = -0.45
    m = Vector((0.002, 0, 0.062))
    bak(m + Vector((0.02, -0.49, 0.075)), m, 92, 8, (0, -0.02, 0.08))


def sahne_lululu():
    """Diva çağırır, Duktur koşar"""
    bocek("lululu", (0, 0, 0), 3)
    oda((0.50, 0.40, 0.36, 1), 0.40, ("#5a3820", "#a5733f"))
    gunes((-0.6, -0.85, 0.6), 1.9)
    isik(14, 6, 0.08)
    sc.view_settings.exposure = -0.45
    m = Vector((0.0, 0, 0.060))
    bak(m + Vector((0.0, -0.70, 0.10)), m, 90, 9, (0, -0.02, 0.07))


def sahne_forma():
    """Dört forma; biri sırtını döner: isim ve numara"""
    for ad, x, y, d in (("sarilacivert", -0.128, 0.0, 12), ("sarikirmizi", -0.002, 0.035, 6), ("siyahbeyaz", 0.130, 0.030, 0)):
        bocek(ad, (x, y, 0), d)
    b = bocek("bordomavi", (0.058, -0.085, 0), 164)
    for k in ("balon0", "balonyazi0"):  # sırtı dönükken balonun arkası görünmesin
        b.p[k].hide_render = True
    oda((0.38, 0.43, 0.50, 1), 0.42, ("#6b4526", "#b9864f"))
    gunes((-0.6, -0.85, 0.65), 1.9)
    isik(18, 7, 0.08)
    sc.view_settings.exposure = -0.45
    m = Vector((0.022, -0.01, 0.056))
    bak(m + Vector((0.0, -0.94, 0.25)), m, 88, 13, (0, -0.04, 0.07))


def sahne_diva():
    """Diva yakından"""
    bocek("diva", (-0.02, 0, 0), 8)
    oda((0.30, 0.22, 0.30, 1), 0.40, ("#2c1c12", "#6a4429"))
    isik(15, 7, 0.09, 0.36)
    gunes((-0.5, -0.9, 0.5), 1.0)
    sc.view_settings.exposure = -0.2
    m = Vector((0.004, 0, 0.074))
    bak(m + Vector((-0.02, -0.52, 0.065)), m, 92, 8, (0, -0.02, 0.09))


def sahne_terlik():
    """Terlik kaidede, anteni sargılı"""
    bocek("terlik", (0, 0, 0), -10)
    kutu("masa", (3.2, 1.6, 0.03), Vector((0, -0.1, -0.015)), 0, mat_ahsap("kayin", "#b08a5e", "#d8b98c", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 0.55, 1.2)), 0, mat_duvar("duvar", (0.44, 0.47, 0.40, 1)), 0)
    gunes((0.6, -0.8, 0.6), 1.8)
    isik(12, 5, 0.08, sag=True)
    sc.view_settings.exposure = -0.5
    m = Vector((-0.002, 0, 0.060))
    bak(m + Vector((0.03, -0.56, 0.11)), m, 90, 8, (0, -0.02, 0.08))


def sahne_parcalar():
    """Baskıdan çıkan parçalar, birleştirilmeden önce"""
    M = bocek("sarilacivert")
    p = M.p
    bpy.context.view_layer.update()

    def koy(ad, R, x, y, ek=()):
        v = [R @ q.co for q in p[ad].data.vertices]
        c = [(min(q[i] for q in v) + max(q[i] for q in v)) / 2 for i in (0, 1)]
        T = Matrix.Translation((x - c[0], y - c[1], -min(q.z for q in v))) @ R
        for k in (ad, *ek):
            p[k].matrix_world = T

    d = math.radians
    Z = lambda a: Matrix.Rotation(d(a), 4, "Z")
    X = lambda a: Matrix.Rotation(d(a), 4, "X")
    koy("duktur-govde", Z(14), -0.105, 0.050)
    koy("kaide", Z(-6), 0.010, 0.075, ("kaideyazi",))
    koy("duktur-kanat", Z(200), 0.112, 0.070)
    koy("duktur-kapuson", Z(20), -0.028, 0.004)
    koy("duktur-formaOn1", Z(10), 0.040, -0.005, ("duktur-formaOn2",))
    koy("duktur-formaArka1", Z(168), 0.108, 0.002, ("duktur-formaArka2",))
    koy("balon0", Z(8) @ X(-90), -0.100, -0.055, ("balonyazi0",))
    koy("duktur-anten0", Z(20) @ X(90), -0.022, -0.050)
    koy("duktur-anten1", Z(-10) @ X(90), 0.020, -0.052)
    koy("isimlik-sirt", Z(172) @ X(90), 0.070, -0.052, ("isimyazi-sirt",))
    koy("isimlik-gogus", Z(-8) @ X(-90), 0.105, -0.050, ("isimyazi-gogus",))
    koy("duktur-goz", Z(0), -0.012, -0.088, ("duktur-bebek",))
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    isik(12, 7, 0.05, 0.34)
    sc.view_settings.exposure = -0.1
    m = Vector((0.002, 0.006, 0.028))
    bak(m + Vector((0.0, -0.57, 0.45)), m, 88, 13)


# ---------------------------------------------------------------- HAREKET
N = 168


def anim():
    """7 sn: parçalar yerine oturur (gövde, kanat, önlük, başlık, göz, anten, balon) · formalar · Lülülü ikilisi"""
    H = {a: bocek(a, (-0.018, 0, 0) if a != "lululu" else (0, 0, 0), 8) for a in ("yetisin", "sarilacivert", "sarikirmizi", "diva", "lululu")}
    oda((0.36, 0.47, 0.46, 1), 0.40, ("#6b4526", "#b9864f"))
    gunes((-0.65, -0.8, 0.6), 1.9)
    isik(14, 6, 0.08)
    sc.view_settings.exposure = -0.45
    M = H["yetisin"]
    SIRA = (("kaide", 1, 1), ("kaideyazi", 1, 1), ("govde", 3, 16), ("kanat", 14, 28), ("onlukArka", 24, 38), ("onlukSag", 30, 44), ("onlukSol", 32, 46), ("kapuson", 42, 54), ("goz", 50, 62), ("bebek", 54, 66),
            ("anten0", 58, 70), ("anten1", 60, 72), ("stetoskop", 64, 76), ("ayna", 68, 80), ("isimlik", 40, 52), ("isimyazi", 42, 54), ("balon0", 76, 90), ("balonyazi0", 76, 90))
    KESIM = (("yetisin", 0), ("sarilacivert", 104), ("sarikirmizi", 121), ("diva", 136), ("lululu", 151))
    for f, yol in kareler(N):
        ad, bas = [k for k in KESIM if f >= k[1]][-1]
        for a, h in H.items():
            h.goster(a == ad)
        if ad == "yetisin":
            for k, o in M.p.items():
                s = next(((a, b) for n, a, b in SIRA if n == k or k.split("-")[-1] == n or k.split("-")[0] == n), None)
                if not s or s[0] == s[1]:
                    continue
                t = 1 - yum((f - s[0]) / (s[1] - s[0]))
                ac = (0, 0, 60) if k.endswith("govde") else (0, 0, 70) if k.startswith("balon") else M.bilgi[k]["ac"]
                o.location = Vector(ac) * 0.001 * t * 1.3
                o.hide_render = f < s[0]
        else:
            k = min(1, (f - bas) / 9)
            s = 1 + 0.04 * math.sin(math.pi * k) * (1 - k)
            H[ad].kok.scale = (s, s, s)
        w = math.radians(-12 + 24 * (f - 1) / (N - 1))
        uz = 0.60 if ad != "lululu" else 0.76
        m = Vector((0, 0, 0.064))
        bak(m + Vector((math.sin(w) * uz, -math.cos(w) * uz, 0.10)), m, 86, 9, (0, -0.02, 0.08))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


ciz({"acil": sahne_acil, "lululu": sahne_lululu, "forma": sahne_forma, "diva": sahne_diva, "terlik": sahne_terlik, "parcalar": sahne_parcalar}, anim)
