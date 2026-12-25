# -*- coding: utf-8 -*-
"""Soyut masa heykeli: ürün kareleri ve videosu (Blender 4.x, Cycles).

    blender -b -P scripts/render/heykel_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../heykel-sahne.py çıktısıdır: aracın bastığı heykel, kaide, plaket ve harfler.
Kip: "konsol" | "kitaplik" | "odul" | "cift" | "dizi" | "parcalar" | "uzun" | "anim".
anim kipinde <çıktı> kare klasörüdür (####.png), diğerlerinde tek .png.
ADJY_BOY kenar (piksel), ADJY_ORNEK örnek sayısı, ADJY_KARELER denenecek kareler.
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
from ortam import cerceve, cubuk, dunya_isigi, isik_alan, kitaplar, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, silindir  # noqa: E402
from yilbasi_ortam import SERIN, SICAK, bak, sc  # noqa: E402
from esya import doner, mat_kumas, vazo_dal, yuzey  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
BOY = int(os.environ.get("ADJY_BOY", 1100))
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 96))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.cycles.max_bounces = 8
sc.render.resolution_x = sc.render.resolution_y = BOY


# ---------------------------------------------------------------- HEYKEL (aracın ağları)
def mat_pla(ad, renk, ipek=False, iz=0.22):
    """Mat ya da ipek PLA: 0,2 mm katman izi"""
    m = mat_duz(ad, renk, 0.33 if ipek else 0.6)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    r = p.inputs["Base Color"].default_value[:3]
    g = 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]
    k = 0.95 if ipek else 0.86
    p.inputs["Base Color"].default_value = (*(g + (q - g) * k for q in r), 1)
    if ipek:
        p.inputs["Metallic"].default_value = 0.55
        p.inputs["Coat Weight"].default_value = 0.15
        p.inputs["Coat Roughness"].default_value = 0.25
    else:
        p.inputs["Subsurface Weight"].default_value = 0.05
        p.inputs["Subsurface Radius"].default_value = (0.003, 0.002, 0.0015)
        p.inputs["Specular IOR Level"].default_value = 0.4
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.bands_direction = "Z"
    w.inputs["Scale"].default_value = math.pi / (10 * 0.0002)
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = iz
    b.inputs["Distance"].default_value = 0.00004
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def ag_oku(ad, mat, kesin):
    """STL (mm) → Blender ağı (m); köşeler birleşir, kırılma açısının altı yumuşak"""
    d = np.fromfile(os.path.join(KLASOR, ad + ".stl"), dtype=np.uint8)
    n = int(np.frombuffer(d[80:84].tobytes(), "<u4")[0])
    t = np.frombuffer(d[84:84 + 50 * n].tobytes(), dtype=np.dtype([("n", "<f4", 3), ("v", "<f4", 9), ("a", "<u2")]))["v"].reshape(-1, 3)
    _, ilk, ters = np.unique(np.round(t * 2000).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    v, f = t[ilk] * MM, ters.reshape(-1, 3)
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    m = bpy.data.meshes.new(ad)
    m.vertices.add(len(v))
    m.vertices.foreach_set("co", v.astype(np.float32).ravel())
    m.loops.add(f.size)
    m.loops.foreach_set("vertex_index", f.astype(np.int32).ravel())
    m.polygons.add(len(f))
    m.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32))
    m.update(calc_edges=True)
    m.polygons.foreach_set("use_smooth", np.ones(len(f), dtype=bool))
    m.set_sharp_from_angle(angle=math.radians(kesin))
    m.materials.append(mat)
    o = bpy.data.objects.new(ad, m)
    sc.collection.objects.link(o)
    return o


class Heykel:
    """Paketin parçaları tek köke bağlı; kök kaidenin altının ortası."""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, renk=None, iz=0.22):
        self.b = json.load(open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8"))
        r, ip = dict(self.b["renk"]), dict(self.b["ipek"])
        for k, (h, i) in (renk or {}).items():
            if k in r:
                r[k], ip[k] = h, i
        self.kok = bpy.data.objects.new(ad, None)
        sc.collection.objects.link(self.kok)
        self.p = {}
        for k in r:
            kes = 1.5 if self.b["yuzey"] == "faset" and k in ("govde", "ust") else 34
            o = ag_oku(f"{ad}-{k}", mat_pla(f"{ad}-{k}", r[k], ip[k], iz), kes)
            o.parent = self.kok
            self.p[k] = o
        self.kok.location = konum
        self.kok.rotation_euler.z = math.radians(don)
        self.boy = self.b["toplam"] * MM

    def goster(self, evet):
        for o in self.p.values():
            o.hide_render = not evet


# ---------------------------------------------------------------- ORTAM
def gunes(yon, guc, renk=(1.0, 0.87, 0.70), aci=1.5):
    l = bpy.data.lights.new("gunes", "SUN")
    l.energy, l.angle, l.color = guc, math.radians(aci), renk
    o = bpy.data.objects.new("gunes", l)
    o.rotation_euler = (-Vector(yon).normalized()).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
    # Pencere kayıtları: duvara ve masaya düşen çizgi gölgeler
    y = Vector(yon).normalized()
    return y


def kayitlar(yon, orta, aralik=0.34, r=0.016):
    """Güneşin önüne pencere kayıtları (kameraya görünmez)"""
    m = mat_duz("kayit", "#ffffff", 0.9)
    yan = yon.cross(Vector((0, 0, 1))).normalized()
    dik = yan.cross(yon).normalized()
    c = orta + yon * 1.9
    for i in range(-2, 3):
        cubuk("kayit", c + yan * i * aralik - dik * 1.2, c + yan * i * aralik + dik * 1.2, r, m).visible_camera = False
    for j in (-1, 0, 1):
        cubuk("kayit", c + dik * j * 0.55 - yan * 1.2, c + dik * j * 0.55 + yan * 1.2, r, m).visible_camera = False


def oda(duvar, y=0.42, ahsap=("#4a2e1b", "#96683f"), derin=0.9):
    """Ahşap konsol ve sıvalı duvar"""
    kutu("konsol", (3.4, derin + y, 0.04), Vector((0, (y - derin) / 2, -0.02)), 0, mat_ahsap("ceviz", *ahsap, 0, derz=0, cila=0.3), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, y + 0.05, 1.2)), 0, mat_duvar("duvar", duvar), 0)


def isik(ana=20, dolgu=6, orta=0.14, dunya=0.28, sag=False):
    h = Vector((0, 0, orta))
    s = -1 if sag else 1
    isik_alan("ana", Vector((-1.15 * s, -0.75, 0.95)), h, 0.55, ana, (1.0, 0.94, 0.86))
    isik_alan("dolgu", Vector((1.3 * s, -1.0, 0.5)), h, 1.1, dolgu, SERIN)
    isik_alan("kontur", Vector((0.7 * s, 0.25, 0.75)), h, 0.4, ana * 0.32, SICAK)
    dunya_isigi(dunya, 0.6)


def tabak(taban, r=0.075, renk="#8d8577"):
    m = mat_duz("tas", renk, 0.75)
    doner("tabak", [(0, 0), (r * 0.6, 0), (r * 0.9, 0.012), (r, 0.022), (r * 0.985, 0.024), (r * 0.86, 0.014), (r * 0.55, 0.005), (0, 0.004)], Vector(taban), m)


def mum(taban, h=0.075, r=0.028):
    silindir("mum", r, h, Vector(taban), mat_duz("mum", "#eadfca", 0.55, **{"Subsurface Weight": 0.3}))
    cubuk("fitil", Vector(taban) + Vector((0, 0, h)), Vector(taban) + Vector((0.001, 0, h + 0.008)), 0.0007, mat_duz("fitil", "#2a211b", 0.9), 8)


# ---------------------------------------------------------------- SAHNELER
def sahne_konsol():
    Heykel("halka", (0, 0, 0), 14)
    oda((0.50, 0.43, 0.345, 1))
    vazo_dal(Vector((0.29, 0.20, 0)), 1.15, "#d8cbb3")
    kitaplar(Vector((-0.27, 0.17, 0)), 0.1, random.Random(4))
    y = gunes((-0.75, -0.62, 0.62), 2.6)
    kayitlar(y, Vector((0, 0.2, 0.2)))
    isik(16, 5)
    sc.view_settings.exposure = 0.0
    m = Vector((0.0, 0, 0.122))
    bak(m + Vector((0.05, -1.0, 0.16)), m, 92, 4.5, (0, -0.02, 0.12))


def sahne_kitaplik():
    """Alev, koyu ahşap kitaplığın gözünde"""
    Heykel("alev", (0.02, 0, 0), 12)
    ah = mat_ahsap("raf", "#5a3b24", "#a87b4f", 0, derz=0, cila=0.25)
    kutu("rafAlt", (1.6, 0.36, 0.028), Vector((0, 0.04, -0.014)), 0, ah, 0.002)
    kutu("rafUst", (1.6, 0.36, 0.028), Vector((0, 0.04, 0.352)), 0, ah, 0.002)
    kutu("arka", (1.6, 0.012, 0.8), Vector((0, 0.215, 0.17)), 0, mat_duz("arka", "#77806f", 0.85), 0)
    kutu("dikme", (0.028, 0.36, 0.8), Vector((0.36, 0.04, 0.17)), 0, ah, 0.002)
    # Dik duran kitaplar
    rnd = random.Random(12)
    x = 0.345
    for i, c in enumerate(("#e4dac5", "#7a3226", "#2f4f55", "#c08a3e", "#ded3bd", "#3a4458")):
        t, h, d = rnd.uniform(0.018, 0.034), rnd.uniform(0.19, 0.245), rnd.uniform(0.13, 0.16)
        x -= t + 0.0006
        kap = mat_duz(f"cilt{i}", c, 0.65)
        kutu("cilt", (t, d, h), Vector((x + t / 2, 0.11, h / 2)), 0, kap, 0.0015)
        for z in (0.18, 0.80):
            kutu("serit", (t + 0.0004, 0.0006, 0.004), Vector((x + t / 2, 0.11 - d / 2, h * z)), 0, mat_metal("yaldiz", "#b98d45", 0.35), 0)
    x0 = -0.34
    for i, c in enumerate(("#b9ab92", "#34433c", "#8c4a34")):
        w, h = (0.2, 0.18, 0.16)[i], (0.03, 0.026, 0.03)[i]
        z = sum((0.03, 0.026, 0.03)[:i])
        kutu("yatik", (w, 0.14, h), Vector((x0 + 0.05, 0.08, z + h / 2)), 0.05 * (1 - i), mat_duz(f"yatik{i}", c, 0.65), 0.0015)
    mum((-0.29, 0.07, 0.086), 0.05, 0.026)
    isik(13, 7, 0.14, 0.3)
    isik_alan("rafIsik", Vector((0.0, -0.05, 0.33)), Vector((0, 0.05, 0)), 0.22, 0.9, SICAK)
    sc.view_settings.exposure = 0.15
    m = Vector((0.015, 0, 0.146))
    bak(m + Vector((-0.06, -1.05, 0.11)), m, 92, 5, (0.02, -0.03, 0.13))


def sahne_odul():
    """Teşekkür ödülü, yakından: kabartma yazı ve ipek altın"""
    Heykel("odul", (0, 0, 0), 9, iz=0.4)
    oda((0.20, 0.235, 0.225, 1), 0.5, ("#5b3a22", "#a8774a"))
    defter_ = mat_duz("deri", "#6d3b24", 0.6)
    kutu("defter", (0.15, 0.21, 0.014), Vector((0.21, 0.09, 0.007)), -0.25, defter_, 0.002)
    k = Vector((0.2, 0.08, 0.0185))
    cubuk("kalem", k + Vector((-0.02, -0.065, 0)), k + Vector((0.025, 0.065, 0)), 0.0045, mat_duz("kalem", "#17181b", 0.2))
    cubuk("klips", k + Vector((0.008, 0.02, 0.0048)), k + Vector((0.02, 0.055, 0.0048)), 0.0011, mat_metal("klips", "#c9a35a", 0.25))
    vazo_dal(Vector((-0.24, 0.26, 0)), 0.95, "#b8ae9c")
    isik(15, 6, 0.1, 0.3)
    isik_alan("yazi", Vector((-0.25, -0.55, 0.42)), Vector((0, -0.04, 0.02)), 0.16, 1.7, (1.0, 0.92, 0.8))
    sc.view_settings.exposure = 0.1
    m = Vector((0.0, -0.01, 0.092))
    bak(m + Vector((0.03, -0.80, 0.20)), m, 92, 6.3, (0, -0.043, 0.03))


def sahne_cift():
    """Yıl dönümü hediyesi: açık renkli masa, kurdeleli kutu, mum"""
    Heykel("cift", (0, 0, 0), 10, iz=0.3)
    kumas = mat_kumas("keten", "#cdbfa8", 1500, 0.4)
    kutu("masa", (3.2, 1.4, 0.03), Vector((0, -0.2, -0.015)), 0, kumas, 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 0.55, 1.2)), 0, mat_duvar("duvar", (0.52, 0.40, 0.355, 1)), 0)
    krem, kur = mat_duz("kutuKagit", "#e9dfcc", 0.8), mat_duz("kurdele", "#7d1c31", 0.42)
    c, d = Vector((0.215, 0.13, 0)), -0.32
    R = Matrix.Rotation(d, 3, "Z")
    kutu("hediye", (0.15, 0.15, 0.085), c + Vector((0, 0, 0.0425)), d, krem, 0.002)
    kutu("kapak", (0.157, 0.157, 0.028), c + Vector((0, 0, 0.09)), d, krem, 0.002)
    for b in ((0.02, 0.159, 0.106), (0.159, 0.02, 0.106)):
        kutu("serit", b, c + Vector((0, 0, 0.0526)), d, kur, 0.0004)
    for s in (-1, 1):
        def ilmek(u, v, s=s):
            a = math.tau * u
            q = Vector((s * (0.004 + 0.036 * (1 - math.cos(a)) / 2), (v - 0.5) * 0.02 * (0.55 + 0.45 * math.sin(a / 2)), 0.107 + 0.017 * math.sin(a) + 0.012 * (1 - math.cos(a)) / 2))
            return c + R @ q
        yuzey("ilmek", 40, 4, ilmek, kur)
    kutu("dugum", (0.014, 0.016, 0.012), c + Vector((0, 0, 0.111)), d, kur, 0.004)
    mum((-0.17, 0.10, 0), 0.085, 0.027)
    mum((-0.235, 0.05, 0), 0.055, 0.027)
    y = gunes((-0.8, -0.5, 0.6), 1.9)
    kayitlar(y, Vector((0, 0.2, 0.2)))
    isik(13, 6)
    sc.view_settings.exposure = 0.0
    m = Vector((0.018, 0, 0.112))
    bak(m + Vector((0.04, -0.93, 0.17)), m, 92, 5, (0, -0.03, 0.08))


def sahne_dizi():
    """Dört biçim yan yana"""
    for ad, x, d in (("burgu", -0.215, 20), ("kivrim", -0.077, 25), ("faset", 0.068, 14), ("cift", 0.21, 8)):
        Heykel(ad, (x, 0.0 if x < 0 else -0.01, 0), d, renk={"govde": ("#bf2830", False), "kaide": ("#f3f1ea", False), "plaket": ("#f3f1ea", False), "harf": ("#bf2830", False)} if ad == "cift" else None)
    oda((0.44, 0.47, 0.415, 1), 0.5, ("#6b4526", "#b9864f"))
    y = gunes((-0.7, -0.7, 0.6), 2.4)
    kayitlar(y, Vector((0, 0.2, 0.2)))
    isik(17, 7)
    sc.view_settings.exposure = 0.0
    m = Vector((0.0, 0, 0.1))
    bak(m + Vector((0.0, -1.45, 0.22)), m, 92, 8, (0, 0, 0.12))


def sahne_uzun():
    """32 cm'lik heykel, konsolda"""
    Heykel("konsol", (0, 0, 0), 24)
    oda((0.56, 0.51, 0.43, 1), 0.4, ("#3a2416", "#7f5233"))
    cerceve(Vector((0.30, 0.37, 0)), Vector((0, 1, 0)), 0, random.Random(2))
    tabak((-0.26, 0.05, 0), 0.085)
    kitaplar(Vector((0.27, 0.10, 0)), 0.05, random.Random(9))
    y = gunes((-0.72, -0.6, 0.6), 2.5)
    kayitlar(y, Vector((0, 0.2, 0.2)))
    isik(20, 6, 0.18)
    sc.view_settings.exposure = 0.0
    m = Vector((0.0, 0, 0.178))
    bak(m + Vector((-0.05, -1.5, 0.22)), m, 90, 4.5, (0, -0.02, 0.18))


def sahne_parcalar():
    """Kutudan çıkanlar: heykel yatık (kilit tırnakları görünür), kaide, plaket"""
    h = Heykel("odul", (0, 0, 0), 0, iz=0.35)
    p, Hk = h.p, h.b["Hk"] * MM
    # Kaide: yuvası görünür
    p["kaide"].location = (0.045, 0.085, 0)
    p["kaide"].rotation_euler.z = math.radians(-16)
    # Plaket sırtüstü, yazısı yukarı
    on = h.b["on"] * MM
    t = 0.0026
    M = Matrix.Translation((0.085, -0.065, on * 0 + t)) @ Matrix.Rotation(math.radians(10), 4, "Z") @ Matrix.Rotation(math.radians(-90), 4, "X") @ Matrix.Translation((0, on, 0))
    # Heykel yatık: ayağı kameraya dönük; en alttaki nokta masaya değer
    D = Matrix.Rotation(math.radians(28), 4, "Z") @ Matrix.Rotation(math.radians(-82), 4, "Y") @ Matrix.Rotation(math.radians(20), 4, "Z") @ Matrix.Translation((0, 0, -Hk))
    alt = min((D @ v.co).z for v in p["govde"].data.vertices)
    G = Matrix.Translation((0.075, -0.012, -alt)) @ D
    bpy.context.view_layer.update()
    for k in ("plaket", "harf"):
        p[k].matrix_world = M
    p["govde"].matrix_world = Matrix.Translation((-0.03, -0.02, 0)) @ G
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    isik(12, 8, 0.03, 0.35)
    sc.view_settings.exposure = 0.05
    m = Vector((-0.014, -0.002, 0.02))
    bak(m + Vector((0.03, -0.62, 0.50)), m, 92, 11)


# ---------------------------------------------------------------- HAREKET
def yum(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


N = 168


def anim():
    """7 sn: plaket alttan sürülür · heykel iner, çevrilip kilitlenir · dört biçim."""
    H = {a: Heykel(a) for a in ("odul", "halka", "alev", "cift")}
    don = {"odul": 6, "halka": 14, "alev": 12, "cift": 8}
    oda((0.50, 0.43, 0.345, 1), 0.5)
    vazo_dal(Vector((0.33, 0.27, 0)), 1.1, "#d8cbb3")
    kitaplar(Vector((-0.32, 0.24, 0)), 0.1, random.Random(4))
    y = gunes((-0.75, -0.62, 0.62), 2.3)
    kayitlar(y, Vector((0, 0.2, 0.2)))
    isik(16, 6)
    sc.view_settings.exposure = 0.0
    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue
        # plaket 4–26 · kaide iner 26–36 · heykel iner 34–62 · çevrilir 64–84 · biçimler 104 / 126 / 148
        ad = "odul" if f < 104 else "halka" if f < 126 else "alev" if f < 148 else "cift"
        for a, h in H.items():
            h.goster(a == ad)
        h = H[ad]
        bas = {"odul": -99, "halka": 104, "alev": 126, "cift": 148}[ad]
        k = min(1, (f - bas) / 9)
        s = 1 + 0.05 * math.sin(math.pi * k) * (1 - k) if ad != "odul" else 1
        h.kok.scale = (s, s, s)
        h.kok.rotation_euler.z = math.radians(don[ad] + (0 if ad == "odul" else 20 * (1 - yum(k))))
        if ad == "odul":
            kalk = 0.05 * (1 - yum((f - 26) / 10))
            pl = yum((f - 4) / 22)
            inis = yum((f - 34) / 28)
            cev = yum((f - 64) / 20)
            for q in ("kaide", "plaket", "harf"):
                h.p[q].location.z = kalk - (0.0 if q == "kaide" else 0.045 * (1 - pl))
            h.p["govde"].location.z = 0.11 * (1 - inis)
            h.p["govde"].rotation_euler.z = math.radians(-52 * (1 - cev))
        a = math.radians(-9 + 18 * (f - 1) / (N - 1))
        m = Vector((0, 0, 0.12))
        bak(m + Vector((math.sin(a) * 1.1, -math.cos(a) * 1.1, 0.2)), m, 84, 5.6, (0, -0.03, 0.1))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if KIP == "anim":
    sc.render.use_persistent_data = True
    anim()
else:
    {"konsol": sahne_konsol, "kitaplik": sahne_kitaplik, "odul": sahne_odul, "cift": sahne_cift, "dizi": sahne_dizi, "parcalar": sahne_parcalar, "uzun": sahne_uzun}[KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
