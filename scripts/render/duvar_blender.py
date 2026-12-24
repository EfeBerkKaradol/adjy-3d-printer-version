# -*- coding: utf-8 -*-
"""Katmanlı duvar panosu ve dalga duvar heykeli: ürün kareleri ve videoları (Blender 4.x, Cycles).

    blender -b -P scripts/render/duvar_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../duvar-sahne.py çıktısıdır: aracın bastığı ağların kendisi.
Kip: p1…p6 pano, h1…h6 heykel, "panoanim", "heykelanim" (çıktı kare klasörü, ####.png).
ADJY_BOY kenar (piksel), ADJY_ORNEK örnek sayısı, ADJY_KARELER denenecek kareler.
Duvar y = 0, ürün −y'de, x sağ, z yukarı; metre.
"""
import json
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from ortam import bitki, cubuk, isik_alan, kitaplar, kupa, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, silindir  # noqa: E402
from yilbasi_ortam import SERIN, bak, dunya, sc  # noqa: E402
from esya import doner, vazo_dal  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 128))
sc.cycles.denoising_use_gpu = True
sc.render.resolution_x = sc.render.resolution_y = int(os.environ.get("ADJY_BOY", 1100))
rad = math.radians


def stl_ag(ad, yol, mat, kesin=34):
    """İkili STL (mm) → Blender ağı (m); köşeler birleşik, keskin kenarlar korunur"""
    with open(yol, "rb") as f:
        f.seek(80)
        n = int.from_bytes(f.read(4), "little")
        d = np.frombuffer(f.read(n * 50), dtype=np.dtype([("n", "<3f4"), ("v", "<9f4"), ("a", "<u2")]))
    v = d["v"].reshape(-1, 3).astype(np.float64)
    _, ilk, ters = np.unique(np.round(v * 500).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    ters = ters.reshape(-1, 3)
    ters = ters[(ters[:, 0] != ters[:, 1]) & (ters[:, 1] != ters[:, 2]) & (ters[:, 0] != ters[:, 2])]
    m = bpy.data.meshes.new(ad)
    m.vertices.add(len(ilk))
    m.vertices.foreach_set("co", (v[ilk] * MM).astype(np.float32).ravel())
    k = len(ters)
    m.loops.add(k * 3)
    m.loops.foreach_set("vertex_index", ters.astype(np.int32).ravel())
    m.polygons.add(k)
    m.polygons.foreach_set("loop_start", np.arange(0, k * 3, 3, dtype=np.int32))
    m.update()
    m.polygons.foreach_set("use_smooth", np.ones(k, dtype=bool))
    m.set_sharp_from_angle(angle=rad(kesin))
    m.materials.append(mat)
    o = bpy.data.objects.new(ad, m)
    sc.collection.objects.link(o)
    return o


def pla(ad, renk, puruz=0.55):
    m = mat_duz(ad, renk, puruz)
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.35
    return m


class Urun:
    """Bir hazır tasarım; parçalar kendi çerçevesinde, kök nesne duvardaki yerini verir."""

    def __init__(self, urun, ad, merkez):
        with open(os.path.join(KLASOR, f"{urun}-{ad}.json"), encoding="utf-8") as f:
            self.o = o = json.load(f)
        self.kok = bpy.data.objects.new(ad, None)
        sc.collection.objects.link(self.kok)
        self.pano = urun == "pano"
        mat = [pla(f"{ad}{i}", r, 0.6 if self.pano else 0.42) for i, r in enumerate(o["renk"])]
        self.parca = []
        for p in o["parcalar"]:
            i = max(0, p["kat"]) if self.pano else p["serit"]
            q = stl_ag(p["ad"], os.path.join(KLASOR, f"{urun}-{ad}-{p['ad']}.stl"), mat[i])
            q.parent = self.kok
            if self.pano:
                q.location.z = p["z"] * MM
            self.parca.append((p, q))
        if self.pano:
            R = Matrix.Rotation(rad(90), 4, "X")
        else:
            R = Matrix.Rotation(rad(180), 4, "Z") @ (Matrix.Rotation(rad(90), 4, "Y") if o["yatay"] else Matrix())
        self.R = R
        self.kok.matrix_world = Matrix.Translation(Vector(merkez)) @ R
        bpy.context.view_layer.update()

    def ayir(self, f):
        """f(parça bilgisi) → kendi çerçevesinde kayma (m)"""
        for p, q in self.parca:
            q.location = Vector((0, 0, p["z"] * MM if self.pano else 0)) + Vector(f(p))

    def gizle(self, evet):
        for _, q in self.parca:
            q.hide_render = evet


def vida(x, z, disari=0.0035):
    """Duvardaki dübel ve yıldız başlı vida"""
    n = mat_metal("celik", "#c9ccd1", 0.3)
    cubuk("dubel", Vector((x, 0.002, z)), Vector((x, -0.0006, z)), 0.0042, mat_duz("dubel", "#d9d9d6", 0.5), 32)
    cubuk("govde", Vector((x, 0.002, z)), Vector((x, -disari - 0.001, z)), 0.002, n, 24)
    cubuk("bas", Vector((x, -disari, z)), Vector((x, -disari - 0.0024, z)), 0.004, n, 40)
    for a in (0.4, 0.4 + math.pi / 2):
        o = kutu("yildiz", (0.0048, 0.0008, 0.0009), Vector((x, -disari - 0.0024, z)), 0, mat_duz("koyu", "#2c2d30", 0.5), 0.0001)
        o.rotation_euler = (0, a, 0)


# ---------------------------------------------------------------- MEKÂN
def duvar(renk):
    kutu("duvar", (9, 0.1, 6), Vector((0, 0.05, 1.2)), 0, mat_duvar("duvar", renk), 0)


def konsol(ust, w=1.5, d=0.36, koyu="#8a6440", acik="#c39a6b", x=0.0):
    ah = mat_ahsap("konsol", koyu, acik, 0, derz=0, cila=0.2)
    kutu("ust", (w, d, 0.028), Vector((x, -d / 2 - 0.002, ust - 0.014)), 0, ah, 0.004)
    kutu("govde", (w - 0.05, d - 0.03, 0.46), Vector((x, -d / 2 + 0.01, ust - 0.262)), 0, ah, 0.003)
    for i in (-1, 0, 1):
        kutu("kapak", ((w - 0.05) / 3 - 0.006, 0.016, 0.42), Vector((x + i * (w - 0.05) / 3, -d + 0.02, ust - 0.255)), 0, ah, 0.003)


def kase(x, y, z, renk, k=1.0):
    P = [(0.0, 0.0), (0.03, 0.0), (0.045, 0.006), (0.058, 0.022), (0.064, 0.042), (0.061, 0.042), (0.054, 0.024), (0.04, 0.011), (0.0, 0.008)]
    doner("kase", [(r * k, h * k) for r, h in P], Vector((x, y, z)), mat_duz("kase", renk, 0.5))


def sise(x, y, z, renk, k=1.0):
    P = [(0.0, 0.0), (0.05, 0.0), (0.066, 0.02), (0.07, 0.055), (0.056, 0.095), (0.028, 0.125), (0.02, 0.15), (0.021, 0.185), (0.026, 0.192), (0.019, 0.19), (0.0, 0.18)]
    N = []
    for (a, b), (c, d) in zip(P, P[1:]):
        N += [(a + (c - a) * t / 4, b + (d - b) * t / 4) for t in range(4)]
    doner("sise", [(r * k, h * k) for r, h in N + [P[-1]]], Vector((x, y, z)), mat_duz("sise", renk, 0.62))


def gunduz(hedef, guc=1.0, sol=True, pus=0.32):
    """Soldan yalayan pencere ışığı: rölyefi ve duvara düşen gölgeyi okutur"""
    s = -1 if sol else 1
    h = Vector(hedef)
    isik_alan("pencere", h + Vector((1.5 * s, -1.05, 0.85)), h, 0.38, 42 * guc, (1.0, 0.93, 0.82))
    isik_alan("dolgu", h + Vector((-1.5 * s, -2.2, 0.5)), h, 1.6, 13 * guc, SERIN)
    dunya("#ffffff", pus)


# ---------------------------------------------------------------- PANO
def p1():
    """Kapak: Sıcak Dalga, konsolun üstünde"""
    Urun("pano", "dalga", (0, 0, 0))
    duvar((0.62, 0.575, 0.50, 1))
    konsol(-0.235)
    vazo_dal(Vector((-0.265, -0.15, -0.235)), 0.95, "#e2d9c8")
    kitaplar(Vector((0.225, -0.15, -0.235)), 0.12, random.Random(3))
    kase(0.225, -0.15, -0.235 + 0.078, "#8d9a80", 0.8)
    gunduz((0, 0, 0))
    m = Vector((0, 0, -0.052))
    bak(m + Vector((0.26, -1.22, 0.09)), m, 78, 9, (0, -0.02, 0))


def p2():
    """Ay Tutulması, akşam lamba ışığında"""
    Urun("pano", "tutulma", (0, 0, 0))
    duvar((0.24, 0.285, 0.27, 1))
    konsol(-0.24, koyu="#4a2f1d", acik="#8f6540")
    sise(-0.235, -0.15, -0.24, "#d9cdb8", 0.8)
    kitaplar(Vector((0.21, -0.16, -0.24)), -0.1, random.Random(8))
    isik_alan("lamba", Vector((0.95, -0.75, 0.75)), Vector((0, 0, 0)), 0.24, 21, (1.0, 0.80, 0.58))
    isik_alan("dolgu", Vector((-1.6, -2.0, 0.6)), Vector((0, 0, 0)), 1.5, 13, SERIN)
    dunya("#ffffff", 0.2)
    m = Vector((0, 0, -0.045))
    bak(m + Vector((-0.28, -1.28, 0.08)), m, 78, 9, (0, -0.02, 0))


def p3():
    """Kabartma ve kat kenarları, yakından"""
    Urun("pano", "dalga", (0, 0, 0))
    duvar((0.62, 0.575, 0.50, 1))
    gunduz((0, 0, 0), 0.9)
    m = Vector((0.015, -0.015, -0.015))
    bak(m + Vector((-0.30, -0.42, -0.10)), m, 88, 11, (0.0, -0.02, -0.02))


def p4():
    """Dört desen bir arada"""
    for ad, x, z in (("halka", -0.20, 0.185), ("damar", 0.215, 0.09), ("mini", -0.225, -0.13), ("tutulma", 0.145, -0.255)):
        Urun("pano", ad, (x, 0, z))
    duvar((0.66, 0.63, 0.57, 1))
    gunduz((0, 0, 0), 1.15)
    m = Vector((0, 0, -0.04))
    bak(m + Vector((0.24, -1.85, 0.0)), m, 78, 11)


def p5():
    """Altın Damar, koyu çalışma köşesi"""
    Urun("pano", "damar", (0, 0, 0))
    duvar((0.62, 0.60, 0.56, 1))
    konsol(-0.225, koyu="#3a2416", acik="#7a5236")
    sise(-0.225, -0.14, -0.225, "#26272a", 0.95)
    kupa(Vector((0.215, -0.16, -0.225)), rad(-30))
    gunduz((0, 0, 0), 1.0, sol=False)
    m = Vector((0, 0, -0.045))
    bak(m + Vector((-0.28, -1.22, 0.07)), m, 78, 9, (0, -0.02, 0))


def p6():
    """Katlar, dilimler, pimler ve askı çemberi"""
    u = Urun("pano", "dalga", (0.02, -0.16, 0))
    u.ayir(lambda p: (0, 0, (p["kat"] + 1) * 0.062))
    u.kok.matrix_world = Matrix.Translation(Vector((-0.17, 0.05, 0.02))) @ Matrix.Rotation(rad(58), 4, "Z") @ u.R
    z = mat_duvar("zemin", (0.60, 0.555, 0.48, 1))
    kutu("zemin", (9, 9, 0.02), Vector((0, 0, -0.17)), 0, z, 0)
    kutu("fon", (9, 0.02, 6), Vector((0, 1.6, 2.0)), 0, z, 0)
    isik_alan("ana", Vector((1.0, -1.1, 1.1)), Vector((0, 0, 0)), 0.5, 36, (1.0, 0.95, 0.87))
    isik_alan("kenar", Vector((-0.9, 0.7, 0.9)), Vector((0, 0, 0)), 0.5, 14, (1.0, 0.86, 0.68))
    isik_alan("dolgu", Vector((-1.0, -1.4, 0.5)), Vector((0, 0, 0)), 1.1, 9, SERIN)
    dunya("#ffffff", 0.2)
    m = Vector((0.0, -0.04, 0.0))
    bak(m + Vector((0.10, -1.2, 0.33)), m, 80, 13)


# ---------------------------------------------------------------- HEYKEL
def heykel(ad, x, alt):
    """Alt ucu z = alt olacak yükseklikte asar"""
    u = Urun("heykel", ad, (x, 0, 0))
    if not u.o["yatay"]:
        dz = 0.03 * u.o["S"]["boy"] * MM if u.o["S"]["adet"] > 1 else 0
        u.kok.location.z = alt + dz
        bpy.context.view_layer.update()
    return u


def h1():
    """Kapak: Altın ve Kömür"""
    heykel("ikili", 0, -0.30)
    duvar((0.62, 0.575, 0.50, 1))
    konsol(-0.44)
    vazo_dal(Vector((-0.27, -0.17, -0.44)), 1.1, "#e2d9c8")
    kitaplar(Vector((0.26, -0.17, -0.44)), 0.1, random.Random(5))
    gunduz((0, 0, 0), 1.15)
    m = Vector((0, 0, -0.035))
    bak(m + Vector((0.42, -1.92, 0.04)), m, 74, 10, (0, -0.03, 0))


def h2():
    """Üç Akıntı, öğle ışığında"""
    heykel("uclu", 0, -0.30)
    duvar((0.70, 0.67, 0.61, 1))
    konsol(-0.44, koyu="#4a2f1d", acik="#8f6540")
    bitki(Vector((0.27, -0.18, -0.44)), 1.0, random.Random(6), "#c9b79c")
    kase(-0.24, -0.17, -0.44, "#2f4f54", 1.1)
    gunduz((0, 0, 0.02), 1.3, sol=False)
    m = Vector((0, 0, -0.02))
    bak(m + Vector((-0.48, -2.1, 0.05)), m, 74, 10, (0, -0.03, 0))


def h3():
    """Yatay Ufuk, konsolun üstünde"""
    u = Urun("heykel", "yatay", (0, 0, 0))
    b = 0.375  # şerit boyunun yarısı: yatayda z → −x
    u.kok.location.x = b
    bpy.context.view_layer.update()
    duvar((0.58, 0.60, 0.58, 1))
    konsol(-0.27, 1.7)
    sise(-0.36, -0.17, -0.27, "#e8e1d2", 1.0)
    kase(0.33, -0.17, -0.27, "#2f4f54", 1.15)
    gunduz((0, 0, 0), 1.3)
    m = Vector((0, 0, -0.08))
    bak(m + Vector((0.5, -2.2, 0.16)), m, 80, 10, (0, -0.03, 0))


def h4():
    """Burgunun döndüğü yer ve duvardaki gölge"""
    heykel("tek", 0, -0.40)
    duvar((0.62, 0.575, 0.50, 1))
    gunduz((0, 0, 0), 1.0)
    m = Vector((0.0, -0.03, 0.02))
    bak(m + Vector((-0.52, -0.62, 0.05)), m, 72, 8, (0, -0.045, 0.02))


def h5():
    """Mini İkili ve Sakin Kıvrım yan yana"""
    heykel("mini", -0.17, -0.17)
    heykel("sakin", 0.15, -0.28)
    duvar((0.36, 0.375, 0.345, 1))
    konsol(-0.42, koyu="#5a3a24", acik="#9a6e48")
    bitki(Vector((-0.30, -0.18, -0.42)), 1.1, random.Random(4), "#e8e0d0")
    gunduz((0, 0, 0), 1.35)
    m = Vector((0, 0, -0.03))
    bak(m + Vector((0.4, -2.0, 0.06)), m, 78, 10, (0, -0.03, 0))


def heykel_ac(u, k, ayak=0.045):
    """Parçaları şerit boyunca k kadar ayırır; ayaklar duvara doğru çıkar"""
    u.ayir(lambda p: (0, -ayak if p["tur"] == "ayak" else 0, (p["sira"] - (p["say"] - 1) / 2) * k))


def h6():
    """Arkadan: bölünmüş şeritler, pimler ve askı ayakları"""
    u = Urun("heykel", "ikili", (0, 0, 0))
    heykel_ac(u, 0.036, 0.05)
    u.kok.matrix_world = Matrix.Rotation(rad(-38), 4, "Y") @ Matrix.Translation(Vector((-0.30, 0, 0.005))) @ Matrix.Rotation(rad(-32), 4, "X") @ Matrix.Rotation(rad(90), 4, "Y")
    z = mat_duvar("zemin", (0.60, 0.555, 0.48, 1))
    kutu("zemin", (9, 9, 0.02), Vector((0, 0, -0.75)), 0, z, 0)
    kutu("fon", (9, 0.02, 6), Vector((0, 0.24, 1.0)), 0, z, 0)
    isik_alan("ana", Vector((-0.9, -1.1, 1.2)), Vector((0, 0, 0)), 0.5, 40, (1.0, 0.95, 0.87))
    isik_alan("kenar", Vector((0.9, 0.7, 0.9)), Vector((0, 0, 0)), 0.5, 16, (1.0, 0.86, 0.68))
    isik_alan("dolgu", Vector((1.0, -1.4, 0.5)), Vector((0, 0, 0)), 1.1, 10, SERIN)
    dunya("#ffffff", 0.2)
    m = Vector((0.0, 0, 0.0))
    bak(m + Vector((0.0, -1.62, 0.12)), m, 84, 13)


# ---------------------------------------------------------------- HAREKET
def yumusak(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def kareler(n, ciz):
    sc.render.use_persistent_data = True
    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, n + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        ciz((f - 1) / (n - 1))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


def panoanim():
    """Vidalar duvarda; askı çemberi oturur, katlar sırayla yerine gelir, kamera ağır döner (7 sn)"""
    u = Urun("pano", "dalga", (0, 0, 0))
    duvar((0.62, 0.575, 0.50, 1))
    konsol(-0.235)
    vazo_dal(Vector((-0.265, -0.15, -0.235)), 0.95, "#e2d9c8")
    kitaplar(Vector((0.225, -0.15, -0.235)), 0.12, random.Random(3))
    gunduz((0, 0, 0))
    ra, ust = u.o["askiAra"] / 2 * MM, (u.o["D"] / 2 - u.o["askiUst"]) * MM
    for s in (-1, 1):
        vida(s * ra, ust)
    n = len(u.o["renk"]) + 1

    def ciz(t):
        for p, q in u.parca:
            i = p["kat"] + 1
            g = yumusak((t - 0.05 - 0.13 * i) / 0.17)
            q.location.z = p["z"] * MM + (1 - g) * 0.34
            q.location.y = 0.009 * (1 - yumusak((t - 0.05 - 0.13 * i - 0.12) / 0.07)) if i == 0 else 0
            q.hide_render = t < 0.05 + 0.13 * i
        a = rad(-20 + 32 * yumusak(t))
        m = Vector((0, 0, -0.052))
        bak(m + Vector((math.sin(a) * 1.25, -math.cos(a) * 1.25, 0.09)), m, 78, 11, (0, -0.02, 0))
    kareler(168, ciz)


def heykelanim():
    """Parçalar pimle birleşir, şeritler vidalara asılır, kamera ağır döner (7 sn)"""
    u = heykel("ikili", 0, -0.30)
    duvar((0.62, 0.575, 0.50, 1))
    konsol(-0.44)
    vazo_dal(Vector((-0.27, -0.17, -0.44)), 1.1, "#e2d9c8")
    kitaplar(Vector((0.26, -0.17, -0.44)), 0.1, random.Random(5))
    gunduz((0, 0, 0), 1.15)
    for p, q in u.parca:
        if p["tur"] == "ayak":
            q.data.update()
            c = sum((q.matrix_world @ v.co for v in q.data.vertices), Vector()) / len(q.data.vertices)
            vida(c.x, c.z + 0.0035)

    def ciz(t):
        ac = 1 - yumusak((t - 0.06) / 0.34)
        for p, q in u.parca:
            as_ = 1 - yumusak((t - 0.42 - 0.16 * p["serit"]) / 0.24)
            # önce şerit boyunca birleşir, sonra duvara yaklaşıp 7 mm iner
            q.location = Vector((0, 0.16 * as_ - (0.03 * ac if p["tur"] == "ayak" else 0), (p["sira"] - (p["say"] - 1) / 2) * 0.026 * ac + 0.007 * min(1, as_ * 6)))
        a = rad(-24 + 38 * yumusak(t))
        m = Vector((0, 0, -0.035))
        bak(m + Vector((math.sin(a) * 1.96, -math.cos(a) * 1.96, 0.04)), m, 74, 11, (0, -0.03, 0))
    kareler(168, ciz)


globals()[KIP]()
if not KIP.endswith("anim"):
    sc.view_settings.exposure = float(os.environ.get("ADJY_POZ", 0))
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
