# -*- coding: utf-8 -*-
"""Desenli kedi heykeli: ürün kareleri ve videosu (Blender 4.x, Cycles).

    python scripts/figur-sahne.py desenli-kedi __ADJY_DK <sahne klasörü>
    blender -b -P scripts/render/kedi_blender.py -- <sahne klasörü> <kip> <çıktı>

Kip: "sarman" | "fener" | "pamuk" | "altin" | "dizi" | "parcalar" | "anim" (bkz. figur_ortak.py).
"""
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figur_ortak import MM, Model, bak, ciz, gunes, isik, isik_alan, kareler, kutu, mat_ahsap, mat_duvar, mat_duz, oda, rgb, sc, silindir, yum  # noqa: E402
from ortam import bitki, kitaplar  # noqa: E402
from yilbasi_ortam import dunya  # noqa: E402
from esya import vazo_dal  # noqa: E402


def kedi(ad, konum=(0, 0, 0), don=0.0, **ek):
    M = Model(ad, konum, don, kesin={"govde": 70, "bas": 45}, **ek)
    for k in ("govde", "bas"):  # küçük üçgenler parlamada leke yapmasın
        w = M.p[k].modifiers.new("agirlik", "WEIGHTED_NORMAL")
        w.keep_sharp, w.weight = True, 90
    return M


def led(M, guc=0.75):
    """LED mum: kaidenin deliğinde, masaya oturur (Ø 37 mm); alevi ışık verir"""
    y = 20 * M.b["s"] * MM
    p = M.kok.matrix_basis @ Vector((0, y, 0))
    o = [silindir("ledGovde", 0.0185, 0.016, p, mat_duz("ledGovde", "#f2ecdd", 0.5))]
    m = mat_duz("ledAlev", "#ffcf87", 0.4)
    q = m.node_tree.nodes["Principled BSDF"]
    q.inputs["Emission Color"].default_value = rgb("#ffb050")
    q.inputs["Emission Strength"].default_value = 18
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=0.0045, location=p + Vector((0, 0, 0.025)))
    a = bpy.context.active_object
    a.scale.z = 2.3
    a.data.materials.append(m)
    l = bpy.data.lights.new("ledIsik", "POINT")
    l.energy, l.color, l.shadow_soft_size = guc, (1.0, 0.58, 0.24), 0.006
    i = bpy.data.objects.new("ledIsik", l)
    i.location = p + Vector((0, 0, 0.045))
    sc.collection.objects.link(i)
    return [*o, a, i]


# ---------------------------------------------------------------- SAHNELER
def sahne_sarman():
    """Turuncu sarman, pencere ışığında konsolda"""
    kedi("sarman", (0, 0, 0), 48)
    oda((0.42, 0.46, 0.42, 1), 0.42, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.27, 0.22, 0)), 0.1, random.Random(4))
    bitki(Vector((0.27, 0.24, 0)), 1.0, random.Random(3), "#c9b9a0")
    gunes((-0.75, -0.62, 0.62), 1.9)
    isik(15, 5, 0.1)
    sc.view_settings.exposure = -0.55
    m = Vector((0.004, 0, 0.098))
    bak(m + Vector((-0.02, -0.83, 0.16)), m, 92, 7, (0, -0.04, 0.09))


def sahne_fener():
    """Siyah kedi, içinde LED mum: akşam, desen duvara vurur"""
    M = kedi("fener", (0, 0.02, 0), 58)
    led(M, 1.5)
    oda((0.40, 0.33, 0.27, 1), 0.17, ("#3a2416", "#7f5233"))
    kitaplar(Vector((0.27, 0.06, 0)), -0.15, random.Random(12))
    isik_alan("on", Vector((-0.7, -0.9, 0.7)), Vector((0, 0, 0.1)), 0.7, 3.4, (1.0, 0.86, 0.7))
    isik_alan("kontur", Vector((0.75, -0.05, 0.55)), Vector((0, 0, 0.12)), 0.3, 2.4, (0.75, 0.84, 1.0))
    dunya("#2a2a38", 0.12)
    sc.view_settings.exposure = 0.45
    m = Vector((0.0, 0, 0.112))
    bak(m + Vector((-0.04, -0.98, 0.16)), m, 88, 5.6, (0, -0.03, 0.09))


def sahne_pamuk():
    """Uykucu beyaz kedi, adı kaidede; yumuşak pembe oda"""
    kedi("pamuk", (0, 0, 0), 20, iz=0.3)
    kutu("masa", (3.2, 1.4, 0.03), Vector((0, -0.2, -0.015)), 0, mat_ahsap("kayin", "#b08a5e", "#d8b98c", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 0.55, 1.2)), 0, mat_duvar("duvar", (0.50, 0.37, 0.35, 1)), 0)
    vazo_dal(Vector((-0.24, 0.22, 0)), 0.95, "#d8cbb3")
    kitaplar(Vector((0.28, 0.20, 0)), 0.1, random.Random(7))
    gunes((-0.8, -0.5, 0.55), 1.6)
    isik(11, 4, 0.1)
    sc.view_settings.exposure = -0.45
    m = Vector((0.006, 0, 0.100))
    bak(m + Vector((0.02, -0.84, 0.145)), m, 92, 7, (0, -0.05, 0.08))


def sahne_altin():
    """Altın sarmal, yakından: kıvrılan kaburgalar"""
    kedi("altin", (0, 0, 0), 66, iz=0.35)
    oda((0.17, 0.20, 0.195, 1), 0.46, ("#2c1c12", "#6a4429"))
    kitaplar(Vector((-0.30, 0.24, 0)), 0.14, random.Random(9))
    isik(15, 6, 0.1, 0.34)
    sc.view_settings.exposure = -0.05
    m = Vector((0.0, 0, 0.106))
    bak(m + Vector((0.0, -0.84, 0.13)), m, 92, 8, (0, -0.04, 0.08))


def sahne_dizi():
    """Üç kedi yan yana: siyam, orman, duman"""
    for ad, x, y, d in (("siyam", -0.165, 0.0, 44), ("orman", 0.0, -0.035, 40), ("duman", 0.165, 0.0, 34)):
        kedi(ad, (x, y, 0), d)
    oda((0.52, 0.46, 0.38, 1), 0.46, ("#6b4526", "#b9864f"))
    gunes((-0.7, -0.7, 0.6), 1.9)
    isik(17, 6, 0.1)
    sc.view_settings.exposure = -0.4
    m = Vector((0.0, 0, 0.085))
    bak(m + Vector((0.0, -1.12, 0.19)), m, 86, 9, (0, -0.05, 0.09))


def sahne_parcalar():
    """Kutudan çıkanlar: gövde, baş, tasma, kaide, isim plakası"""
    p = kedi("pamuk", renk={"govde": ("#3f7f8c", False), "bas": ("#3f7f8c", False), "tasma": ("#e8b23a", False), "kaide": ("#ece5d3", False), "plaket": ("#ece5d3", False), "harf": ("#3f7f8c", False)}).p
    bpy.context.view_layer.update()

    def koy(ad, R, x, y):
        """Döndür, en altını masaya değdir, x y'ye ortala"""
        v = [R @ q.co for q in p[ad].data.vertices]
        c = [(min(q[i] for q in v) + max(q[i] for q in v)) / 2 for i in (0, 1)]
        T = Matrix.Translation((x - c[0], y - c[1], -min(q.z for q in v))) @ R
        p[ad].matrix_world = T
        return T

    d = math.radians
    koy("govde", Matrix.Rotation(d(52), 4, "Z"), -0.085, 0.055)
    koy("kaide", Matrix.Rotation(d(12), 4, "Z"), 0.095, 0.075)
    koy("bas", Matrix.Rotation(d(26), 4, "Z"), 0.035, -0.075)
    koy("tasma", Matrix.Rotation(d(150), 4, "Z") @ Matrix.Rotation(d(180), 4, "X"), -0.06, -0.10)
    p["harf"].matrix_world = koy("plaket", Matrix.Rotation(d(10), 4, "Z") @ Matrix.Rotation(d(-90), 4, "X"), 0.125, -0.075)
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    isik(12, 7, 0.05, 0.34)
    sc.view_settings.exposure = -0.1
    m = Vector((0.0, 0.0, 0.045))
    bak(m + Vector((0.02, -0.72, 0.50)), m, 88, 11)


# ---------------------------------------------------------------- HAREKET
N = 168


def anim():
    """7 sn: gövde kaideye iner · tasma geçer · baş oturur · öteki desenler"""
    H = {a: kedi(a, (0, 0, 0), 48) for a in ("sarman", "pamuk", "altin", "duman")}
    oda((0.42, 0.46, 0.42, 1), 0.46, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.31, 0.26, 0)), 0.1, random.Random(4))
    bitki(Vector((0.32, 0.28, 0)), 1.0, random.Random(3), "#c9b9a0")
    gunes((-0.75, -0.62, 0.62), 1.9)
    isik(15, 6, 0.1)
    sc.view_settings.exposure = -0.5
    M = H["sarman"]
    for f, yol in kareler(N):
        ad = "sarman" if f < 102 else "pamuk" if f < 124 else "altin" if f < 146 else "duman"
        for a, h in H.items():
            h.goster(a == ad)
        if ad == "sarman":
            for k, t0, t1, yuk in (("govde", 4, 28, 0.08), ("tasma", 32, 52, 0.09), ("bas", 54, 80, 0.10)):
                M.p[k].location.z = yuk * (1 - yum((f - t0) / (t1 - t0)))
                M.p[k].hide_render = f < t0
        else:
            k = min(1, (f - {"pamuk": 102, "altin": 124, "duman": 146}[ad]) / 9)
            s = 1 + 0.04 * math.sin(math.pi * k) * (1 - k)
            H[ad].kok.scale = (s, s, s)
        w = math.radians(-13 + 26 * (f - 1) / (N - 1))
        m = Vector((0, 0, 0.106))
        bak(m + Vector((math.sin(w) * 0.94, -math.cos(w) * 0.94, 0.18)), m, 84, 7, (0, -0.03, 0.09))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


ciz({"sarman": sahne_sarman, "fener": sahne_fener, "pamuk": sahne_pamuk, "altin": sahne_altin, "dizi": sahne_dizi, "parcalar": sahne_parcalar}, anim)
