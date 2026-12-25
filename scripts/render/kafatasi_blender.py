# -*- coding: utf-8 -*-
"""Kuru kafa oyuncu standı: ürün kareleri ve videosu (Blender 4.x, Cycles).

    python scripts/figur-sahne.py kafatasi-standi __ADJY_KK <sahne klasörü>
    blender -b -P scripts/render/kafatasi_blender.py -- <sahne klasörü> <kip> <çıktı>

Kip: "masa" | "fasetli" | "cicek" | "altin" | "gece" | "parcalar" | "anim" (bkz. figur_ortak.py).
Kulaklık ve oyun kolu aracın gerçek ölçüdeki markasız önizleme eşyalarıdır.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figur_ortak import Model, bak, ciz, isik, isik_alan, kareler, gunes, kutu, mat_ahsap, mat_duvar, mat_duz, oda, rgb, sc, yum  # noqa: E402
from ortam import bitki, kitaplar, kupa  # noqa: E402
from yilbasi_ortam import dunya  # noqa: E402
from esya import mat_kumas, vazo_dal  # noqa: E402

BASILAN = ("kafa", "kaide", "yuva", "plaket", "harf")


def stand(ad, konum=(0, 0, 0), don=0.0, kol="#b9bcc1", **ek):
    M = Model(ad, konum, don, kesin={"kafa": 2 if ad in ("fasetli", "mor") else 32}, yon={"yuva": "X"}, **ek)
    M.p["kafa"].data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.36 if ad == "altin" else 0.6
    for k, r, pr in (("bant", "#26282c", 0.42), ("yastik", "#1d1e21", 0.78), ("govde", kol, 0.42), ("tus", "#232529", 0.45)):
        o = M.p.get(f"esya-{k}")
        if o:
            o.data.materials.clear()
            o.data.materials.append(mat_duz(f"{ad}-{k}", r, pr))
    return M


# ---------------------------------------------------------------- MASA EŞYASI
def klavye(x, y, z, don, isikli=None, renk="#1b1c1f", tus="#26282c"):
    """Markasız mekanik klavye; isikli: tuş aralarından sızan ışık rengi"""
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Rotation(math.radians(3), 4, "X")
    p = [kutu("klavyeGovde", (0.33, 0.125, 0.018), Vector((0, 0, 0.009)), 0, mat_duz("kg", renk, 0.45), 0.004)]
    if isikli:
        m = mat_duz("ki", "#000000", 0.5)
        q = m.node_tree.nodes["Principled BSDF"]
        q.inputs["Emission Color"].default_value = rgb(isikli)
        q.inputs["Emission Strength"].default_value = 5
        p.append(kutu("klavyeIsik", (0.312, 0.106, 0.001), Vector((0, 0, 0.0185)), 0, m, 0))
    mt = mat_duz("tusTakimi", tus, 0.5)
    for s, genis in enumerate(([1] * 14 + [2], [1.5] + [1] * 13 + [1.5], [1.75] + [1] * 12 + [2.25], [2.25] + [1] * 11 + [2.75], [1.25, 1.25, 1.25, 6, 1.25, 1.25, 1.25, 1.25, 1.25])):
        dx = -0.156
        for g in genis:
            w = g * 0.312 / sum(genis)
            p.append(kutu("tus", (w - 0.0022, 0.0172, 0.0085), Vector((dx + w / 2, 0.0415 - s * 0.0207, 0.0235)), 0, mt, 0.0016))
            dx += w
    bpy.context.view_layer.update()
    for o in p:
        o.matrix_world = M @ o.matrix_world


def monitor(x, y, don=0.0, w=0.62, h=0.36, z=0.13, renkler=("#1b2a6b", "#8a2f8f", "#e0694a"), guc=1.1):
    """Markasız monitör; ekranda yumuşak renk geçişi"""
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(don, 4, "Z")
    koyu = mat_duz("kasa", "#141517", 0.4)
    l = [kutu("mk", (w, 0.028, h), Vector((0, 0.016, z + h / 2)), 0, koyu, 0.004), kutu("ayak", (0.05, 0.02, z + 0.12), Vector((0, 0.05, (z + 0.12) / 2)), 0, koyu, 0.004), kutu("ayakTaban", (0.24, 0.17, 0.01), Vector((0, 0.05, 0.005)), 0, koyu, 0.004)]
    m = mat_duz("ekran", "#050506", 0.25)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc, ay, top, r = (nt.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeSeparateXYZ", "ShaderNodeMath", "ShaderNodeValToRGB"))
    nt.links.new(tc.outputs["Generated"], ay.inputs[0])
    top.inputs[1].default_value = 0.0
    nt.links.new(ay.outputs["Z"], top.inputs[0])
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.0, rgb(renkler[2])
    e[1].position, e[1].color = 1.0, rgb(renkler[0])
    e.new(0.45).color = rgb(renkler[1])
    nt.links.new(top.outputs[0], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = guc
    l.append(kutu("ekran", (w - 0.012, 0.001, h - 0.016), Vector((0, 0.0012, z + h / 2 + 0.002)), 0, m, 0))
    bpy.context.view_layer.update()
    for o in l:
        o.matrix_world = M @ o.matrix_world


# ---------------------------------------------------------------- SAHNELER
def sahne_masa():
    """Kemik rengi kafa, gün ışığında çalışma masasında"""
    stand("klasik", (0, 0, 0), 22)
    oda((0.50, 0.44, 0.36, 1), 0.42, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.30, 0.22, 0)), 0.1, random.Random(4))
    bitki(Vector((0.31, 0.24, 0)), 1.05, random.Random(3), "#c9b9a0")
    gunes((-0.75, -0.62, 0.62), 2.0)
    isik(17, 6, 0.12)
    sc.view_settings.exposure = -0.3
    m = Vector((0.006, -0.02, 0.112))
    bak(m + Vector((-0.02, -1.04, 0.22)), m, 88, 7, (0, -0.08, 0.13))


def sahne_fasetli():
    """Kırmızı fasetli kafa, açık çene; sıcak duvar önünde konsol"""
    stand("fasetli", (0, 0, 0), 28, "#2c2e33")
    oda((0.235, 0.255, 0.26, 1), 0.44, ("#3a2416", "#7f5233"))
    kitaplar(Vector((0.31, 0.20, 0)), -0.12, random.Random(9))
    vazo_dal(Vector((-0.30, 0.24, 0)), 1.05, "#b8ae9c")
    isik(21, 8, 0.12, 0.32)
    sc.view_settings.exposure = -0.05
    m = Vector((0.008, -0.02, 0.112))
    bak(m + Vector((0.06, -1.04, 0.19)), m, 86, 6.3, (0, -0.08, 0.13))


def sahne_cicek():
    """Oyma desen, yakından"""
    M = stand("cicek", (0, 0, 0), 34)
    M.p["kafa"].data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.02
    oda((0.42, 0.45, 0.39, 1), 0.46, ("#6b4526", "#b9864f"))
    bitki(Vector((-0.27, 0.26, 0)), 1.1, random.Random(5), "#8d8577")
    y = gunes((-0.86, -0.36, 0.42), 2.4)
    isik(10, 3, 0.14, 0.18)
    sc.view_settings.exposure = -0.55
    m = Vector((0.026, -0.02, 0.128))
    bak(m + Vector((0.05, -0.98, 0.12)), m, 90, 8, (0, -0.07, 0.15))


def sahne_altin():
    """Oyma altın kafa, isim plakalı; koyu masa"""
    stand("altin", (0, 0, 0), 16, iz=0.35)
    oda((0.17, 0.20, 0.195, 1), 0.46, ("#2c1c12", "#6a4429"))
    kitaplar(Vector((-0.30, 0.22, 0)), 0.14, random.Random(12))
    kupa(Vector((0.27, 0.06, 0)), math.radians(-30))
    isik(19, 7, 0.12, 0.34)
    isik_alan("yazi", Vector((-0.28, -0.62, 0.36)), Vector((0, -0.07, 0.03)), 0.18, 2.0, (1.0, 0.92, 0.8))
    sc.view_settings.exposure = -0.02
    m = Vector((0.0, -0.01, 0.110))
    bak(m + Vector((0.0, -1.02, 0.14)), m, 88, 6.3, (0, -0.08, 0.10))


def sahne_gece():
    """Gece oyun masası: ekran ve ışık şeridi"""
    stand("gece", (0.10, -0.02, 0), 14, "#a9acb2")
    kutu("masa", (2.6, 1.5, 0.034), Vector((0, -0.32, -0.017)), 0, mat_ahsap("masa", "#17120e", "#3a2c20", 0, derz=0, cila=0.35), 0.004)
    kutu("altlik", (0.86, 0.34, 0.003), Vector((-0.20, -0.30, 0.0015)), 0, mat_kumas("altlik", "#1b1d24", 3000, 0.4), 0.0012)
    kutu("duvar", (7, 0.1, 4), Vector((0, 0.41, 1.0)), 0, mat_duvar("duvar", (0.20, 0.20, 0.235, 1)), 0)
    monitor(-0.36, 0.16, math.radians(12))
    klavye(-0.24, -0.26, 0.003, math.radians(5), "#6a4dff")
    kitaplar(Vector((0.38, 0.18, 0)), -0.2, random.Random(12))
    for x, r in ((-0.35, (0.34, 0.16, 1.0)), (0.1, (0.62, 0.14, 0.9)), (0.5, (0.05, 0.55, 0.8))):
        isik_alan("serit", Vector((x, 0.29, 0.02)), Vector((x, 0.355, 0.5)), 0.12, 2.8, r)
    isik_alan("lamba", Vector((0.68, -0.60, 0.80)), Vector((0.10, 0, 0.12)), 0.22, 12, (1.0, 0.74, 0.5))
    isik_alan("on", Vector((-0.75, -0.95, 0.65)), Vector((0.1, 0, 0.1)), 0.8, 8.5, (0.78, 0.82, 1.0))
    dunya("#2a2f48", 0.12)
    sc.view_settings.exposure = 0.12
    m = Vector((0.055, -0.03, 0.122))
    bak(m + Vector((-0.06, -1.20, 0.27)), m, 88, 5.0, (0.10, -0.09, 0.12))


def sahne_parcalar():
    """Kutudan çıkanlar: kafa, kaide, kol yuvası, isim plakası"""
    M = stand("mor", (0, 0, 0), 0)
    for k, o in M.p.items():
        o.hide_render = k not in BASILAN
    p = M.p
    bpy.context.view_layer.update()

    def koy(ad, R, x, y, z=0.0):
        """Döndür, en altını masaya değdir, x y'ye ortala"""
        v = [R @ q.co for q in p[ad].data.vertices]
        c = [(min(q[i] for q in v) + max(q[i] for q in v)) / 2 for i in (0, 1)]
        T = Matrix.Translation((x - c[0], y - c[1], z - min(q.z for q in v))) @ R
        p[ad].matrix_world = T
        return T

    d = math.radians
    koy("kafa", Matrix.Rotation(d(30), 4, "Z"), -0.085, 0.05)
    koy("kaide", Matrix.Rotation(d(-24), 4, "Z"), 0.10, 0.055)
    koy("yuva", Matrix.Rotation(d(-20), 4, "Z"), 0.005, -0.115)
    T = koy("plaket", Matrix.Rotation(d(12), 4, "Z") @ Matrix.Rotation(d(-90), 4, "X"), 0.125, -0.095)
    p["harf"].matrix_world = T
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    isik(15, 9, 0.05, 0.36)
    sc.view_settings.exposure = -0.1
    m = Vector((0.008, -0.008, 0.055))
    bak(m + Vector((0.02, -0.78, 0.52)), m, 88, 11)


# ---------------------------------------------------------------- HAREKET
N = 168


def anim():
    """7 sn: kol yuvası raya geçer · kafa pimlere iner · kulaklık ve kol yerleşir · öteki kafalar"""
    H = {a: stand(a, (0, 0, 0), 22, k) for a, k in (("klasik", "#b9bcc1"), ("fasetli", "#2c2e33"), ("cicek", "#b9bcc1"), ("gece", "#a9acb2"))}
    oda((0.50, 0.44, 0.36, 1), 0.46, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.34, 0.26, 0)), 0.1, random.Random(4))
    bitki(Vector((0.35, 0.28, 0)), 1.05, random.Random(3), "#c9b9a0")
    gunes((-0.75, -0.62, 0.62), 2.0)
    isik(17, 7, 0.12)
    sc.view_settings.exposure = -0.3
    M = H["klasik"]
    for f, yol in kareler(N):
        ad = "klasik" if f < 108 else "fasetli" if f < 129 else "cicek" if f < 149 else "gece"
        for a, h in H.items():
            h.goster(a == ad)
        if ad == "klasik":
            # yuva 4–24 · kafa 24–46 · kulaklık 50–70 · kol 72–90
            def z(k, t0, t1, yuk):
                t = yum((f - t0) / (t1 - t0))
                M.p[k].location.z = yuk * (1 - t)
                M.p[k].hide_render = f < t0
            z("yuva", 4, 24, 0.06)
            z("kafa", 24, 46, 0.12)
            for k in ("bant", "yastik"):
                z(f"esya-{k}", 50, 70, 0.10)
            for k in ("govde", "tus"):
                z(f"esya-{k}", 72, 90, 0.08)
        else:
            k = min(1, (f - {"fasetli": 108, "cicek": 129, "gece": 149}[ad]) / 9)
            s = 1 + 0.04 * math.sin(math.pi * k) * (1 - k)
            H[ad].kok.scale = (s, s, s)
        w = math.radians(-12 + 24 * (f - 1) / (N - 1))
        m = Vector((0, -0.02, 0.122))
        bak(m + Vector((math.sin(w) * 1.12, -math.cos(w) * 1.12, 0.25)), m, 82, 6.3, (0, -0.06, 0.12))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


ciz({"masa": sahne_masa, "fasetli": sahne_fasetli, "cicek": sahne_cicek, "altin": sahne_altin, "gece": sahne_gece, "parcalar": sahne_parcalar}, anim)
