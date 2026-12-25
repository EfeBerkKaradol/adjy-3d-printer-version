# -*- coding: utf-8 -*-
"""Ejderha lamba ve ejderha telefon standı: ürün kareleri ve videoları (Blender 4.x, Cycles).

    blender -b -P scripts/render/ejderha_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../ejderha-sahne.py çıktısıdır: aracın bastığı ağların kendisi. Lambanın
ışığı gerçektir: ampul gövdenin içinde yanar, ışık yalnız ağızdan ve boyun yarıklarından
çıkar; gözler ışığı geçiren ayrı parçalardır.

Kip: l1…l6, lanim (lamba) | s1…s6, sanim (stant). *anim kiplerinde <çıktı> kare klasörüdür.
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
from ortam import bitki, cubuk, isik_alan, isiklandir, kitaplar, kupa, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402
from yilbasi_ortam import SERIN, bak, dunya, kv, sc  # noqa: E402
from esya import doner, mat_kumas, vazo_dal, yuzey  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 160))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.cycles.max_bounces = 10
sc.cycles.diffuse_bounces = 6
sc.render.resolution_x = sc.render.resolution_y = int(os.environ.get("ADJY_BOY", 1100))
LED = (1.0, 0.66, 0.34)  # 2700 K


# ---------------------------------------------------------------- BASILAN PARÇALAR
def stl(ad, yol, mat, kesin=34):
    bpy.ops.wm.stl_import(filepath=yol, global_scale=MM)
    o = bpy.context.active_object
    o.name = ad
    o.data.transform(o.matrix_world)  # ölçek ağa işlenir
    o.matrix_world = Matrix()
    o.data.materials.clear()
    o.data.materials.append(mat)
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    o.data.set_sharp_from_angle(angle=math.radians(kesin))
    bpy.context.view_layer.update()
    return o


def pla(ad, renk, yakin=0.0, puruz=0.5):
    """PLA; yakin > 0: 0,2 mm katman kabartması"""
    m = mat_duz(ad, renk, puruz)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Specular IOR Level"].default_value = 0.4
    p.inputs["Subsurface Weight"].default_value = 0.06
    p.inputs["Subsurface Radius"].default_value = (0.0012, 0.001, 0.0008)
    p.inputs["Subsurface Scale"].default_value = 1.0
    if yakin:
        tc, w, b = (nt.nodes.new(x) for x in ("ShaderNodeTexCoord", "ShaderNodeTexWave", "ShaderNodeBump"))
        w.bands_direction = "Z"
        w.inputs["Scale"].default_value = math.pi / (10 * 0.0002)
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
        b.inputs["Strength"].default_value = yakin
        b.inputs["Distance"].default_value = 0.00004
        nt.links.new(w.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


class Model:
    """Bir hazır tasarım: parçalar montaj duruşunda, hepsi `kok`a bağlı"""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, yakin=0.0, atla=()):
        with open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8") as f:
            v = json.load(f)
        self.o, self.ad, self.parca = v["bilgi"], ad, {}
        self.kok = bpy.data.objects.new(ad, None)
        sc.collection.objects.link(self.kok)
        self.mat = {k: pla(f"{ad} {k}", r, yakin, 0.42 if k == "boynuz" else 0.62 if k == "kaya" else 0.5) for k, r in self.o["renk"].items()}
        g = self.mat["goz"].node_tree.nodes["Principled BSDF"]
        g.inputs["Roughness"].default_value = 0.12
        g.inputs["Emission Color"].default_value = rgb(self.o["renk"]["goz"])
        self.gGoz = g.inputs["Emission Strength"]
        self.gGoz.default_value = 0.06
        for q in v["parcalar"]:
            if q["kat"] in atla:
                continue
            o = stl(q["ad"], os.path.join(KLASOR, f"{ad}-{q['ad']}.stl"), self.mat.get(q["rol"]) or self.mat["kaide"])
            o.parent = self.kok
            o["kat"], o["kay"] = q["kat"], q["kay"]
            self.parca[q["ad"]] = o
        self.kok.location = konum
        self.kok.rotation_euler.z = don
        bpy.context.view_layer.update()

    def tak(self, ad, konum, t, yol=None):
        o = self.parca[ad]
        o.location = Vector(konum) * (1 - t)


class Lamba(Model):
    """Model + satın alınan duy, ampul; isik(0..1) yakar"""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, yakin=0.0, guc=1.0):
        super().__init__(ad, konum, don, yakin)
        self.guc = guc
        with open(os.path.join(KLASOR, "duy.json"), encoding="utf-8") as f:
            d = json.load(f)
        duy = mat_duz("duy", "#efeae0", 0.35)
        self.duy = [doner(k, [(r * MM, z * MM) for r, z in p], Vector((0, 0, 0)), duy) for k, p in d["duy"].items()]
        am = mat_duz("opal", (0.9, 0.89, 0.86, 1), 0.3)
        p = am.node_tree.nodes["Principled BSDF"]
        p.inputs["Emission Color"].default_value = (1.0, 0.66, 0.34, 1)
        self.gAmpul = p.inputs["Emission Strength"]
        self.gAmpul.default_value = 0
        self.ampul = doner("ampul", [(r * MM, z * MM) for r, z in d["ampul"]], Vector((0, 0, 0)), am)
        self.ampul.location.z = self.o["ampulZ"] * MM
        self.ampul.visible_shadow = False
        l = bpy.data.lights.new("filaman", "POINT")
        l.shadow_soft_size = 0.014
        l.color = LED
        l.energy = 0
        self.l = l
        self.nokta = bpy.data.objects.new("filaman", l)
        sc.collection.objects.link(self.nokta)
        self.nokta.location.z = (self.o["ampulZ"] + 42) * MM
        for q in (*self.duy, self.ampul, self.nokta):
            q.parent = self.kok

    def isik(self, g):
        self.l.energy = 9.0 * g * self.guc
        self.gAmpul.default_value = 5 * g
        self.gGoz.default_value = 0.06 + 1.5 * g


def kablo(noktalar, r=0.0029, renk="#2b2a29"):
    cv = bpy.data.curves.new("kablo", "CURVE")
    cv.dimensions = "3D"
    cv.bevel_depth = r
    cv.bevel_resolution = 6
    cv.resolution_u = 24
    sp = cv.splines.new("NURBS")
    sp.points.add(len(noktalar) - 1)
    for p, n in zip(sp.points, noktalar):
        p.co = (*n, 1)
    sp.use_endpoint_u = True
    sp.order_u = 4
    cv.materials.append(mat_duz("kablo", renk, 0.6))
    o = bpy.data.objects.new("kablo", cv)
    sc.collection.objects.link(o)
    return o


def lamba_kablosu(l, uc=((0.05, 0.17), (0.22, 0.24), (0.9, 0.24))):
    """Kaidenin arkasındaki delikten çıkar, masada uzanır"""
    R = l.o["kaideR"] * MM
    M = l.kok.matrix_world
    a = [M @ Vector((0, R - 0.02, 0.0032)), M @ Vector((0, R + 0.015, 0.0031)), M @ Vector((0, R + 0.045, 0.0031))]
    return kablo(a + [M.translation + Vector((x, y, 0.0031)) for x, y in uc])


class Telefon:
    """Ekranı yanan telefon (basılmaz); model'in rafına oturur. cek: raftan yukarı kayma (m)"""

    def __init__(self, m, parlak=1.1):
        o = m.o
        w, h = (0.158, 0.075) if o["yatay"] else (0.075, 0.158)
        t, r = o["kalin"] * MM, 0.0095
        P = [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + h / 2 + r * math.sin(a)) for sx, sy, b in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (math.radians(b + i * 9) for i in range(11))]
        n = len(P)
        me = bpy.data.meshes.new("telefon")
        me.from_pydata([(x, y, z) for z in (0, t) for x, y in P], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
        g = mat_duz("telefon", "#17181c", 0.28, Metallic=0.35)
        me.materials.append(g)
        self.kok = bpy.data.objects.new("telefon kok", None)
        self.govde = bpy.data.objects.new("telefon", me)
        for q in (self.kok, self.govde):
            sc.collection.objects.link(q)
        b = self.govde.modifiers.new("pah", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = 0.0014, 4, "ANGLE", 1.0
        k = 0.0032  # çerçeve payı
        Q = [(sx * (w / 2 - k - 0.0068) + 0.0068 * math.cos(a), sy * (h / 2 - k - 0.0068) + h / 2 + 0.0068 * math.sin(a)) for sx, sy, b_ in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (math.radians(b_ + i * 9) for i in range(11))]
        em = bpy.data.meshes.new("ekran")
        em.from_pydata([(x, y, 0) for x, y in Q], [], [tuple(range(len(Q)))])
        uv = em.uv_layers.new(name="uv")
        for i, (x, y) in enumerate(Q):
            uv.data[i].uv = (x / w + 0.5, y / h)
        s = bpy.data.materials.new("ekran")
        s.use_nodes = True
        nt = s.node_tree
        p = nt.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1)
        p.inputs["Roughness"].default_value = 0.09
        tx = nt.nodes.new("ShaderNodeTexImage")
        tx.image = bpy.data.images.load(os.path.join(KLASOR, "yatay.png" if o["yatay"] else "dik.png"))
        nt.links.new(tx.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = parlak
        em.materials.append(s)
        self.ekran = bpy.data.objects.new("ekran", em)
        sc.collection.objects.link(self.ekran)
        self.ekran.location.z = t + 0.0001
        for q in (self.govde, self.ekran):
            q.parent = self.kok
        a = math.radians(o["egim"])
        self.X = Matrix(((1, 0, 0, 0), (0, math.sin(a), -math.cos(a), 0), (0, math.cos(a), math.sin(a), (o["raf"] + 0.1) * MM), (0, 0, 0, 1)))
        self.kok.parent = m.kok
        self.cek(0)

    def cek(self, d):
        self.kok.matrix_local = self.X @ Matrix.Translation((0, d, 0))


# ---------------------------------------------------------------- MEKÂN
def konsol(koyu="#3a2416", acik="#8a5a36", w=2.4, d=0.75, y=-0.02, cila=0.15):
    ah = mat_ahsap("konsol", koyu, acik, 0, derz=0, cila=cila)
    kutu("konsol", (w, d, 0.03), Vector((0.0, y, -0.015)), 0, ah, 0.004)
    kutu("govde", (w - 0.04, d - 0.03, 0.5), Vector((0.0, y, -0.28)), 0, ah, 0.003)


def duvar(renk, y):
    kutu("duvar", (8, 0.1, 5), Vector((0, y + 0.05, 1.2)), 0, mat_duvar("duvar", renk), 0)


def gece(ay=1.0, dolgu=1.0, ortam=0.03):
    isik_alan("mehtap", Vector((-1.6, -0.9, 1.4)), Vector((0, 0, 0.1)), 0.7, 7.0 * ay, (0.5, 0.66, 1.0))
    isik_alan("dolgu", Vector((1.0, -1.7, 1.0)), Vector((0, 0, 0.1)), 1.2, 3.2 * dolgu, (1.0, 0.76, 0.52))
    dunya("#33425f", ortam)


def studyo(renk=(0.52, 0.46, 0.38, 1), guc=1.0):
    z = mat_duvar("zemin", renk)
    kutu("zemin", (8, 8, 0.02), Vector((0, 0, -0.01)), 0, z, 0)
    kutu("fon", (8, 0.02, 6), Vector((0, 2.2, 2.5)), 0, z, 0)
    isik_alan("ana", Vector((-0.95, -0.75, 1.1)), Vector((0, 0, 0.06)), 0.5, 27 * guc, (1.0, 0.95, 0.87))
    isik_alan("kenar", Vector((0.8, 0.8, 0.9)), Vector((0, 0, 0.08)), 0.5, 10 * guc, (1.0, 0.84, 0.64))
    isik_alan("dolguS", Vector((1.0, -1.2, 0.7)), Vector((0, 0, 0.05)), 1.0, 7 * guc, SERIN)
    dunya("#ffffff", 0.18)


def yon(merkez, az, yuk, uzak):
    """az: 0 = tam önden (−Y), + sağdan; derece"""
    a, e = math.radians(az), math.radians(yuk)
    return merkez + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * uzak


def mum(yer, h=0.05, r=0.019):
    doner("mumluk", [(0, 0.0), (r + 0.008, 0), (r + 0.009, 0.002), (r + 0.009, 0.012), (r + 0.006, 0.012), (r + 0.005, 0.004), (0, 0.004)], yer, mat_metal("pirinc", "#b98d45", 0.3), 64)
    silindir("mum", r, h, yer + Vector((0, 0, 0.004)), mat_duz("mum", "#e9dfc8", 0.5, **{"Subsurface Weight": 0.4}))
    cubuk("fitil", yer + Vector((0, 0, h + 0.004)), yer + Vector((0, 0, h + 0.012)), 0.0007, mat_duz("fitil", "#2a2420", 0.9), 8)


def zar(yer, a, renk, don, eg=0.0):
    """Yirmi yüzlü oyun zarı"""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=a, location=yer + Vector((0, 0, a * 0.795)))
    o = bpy.context.active_object
    # Bir yüzü yere otursun
    n = min((f.normal for f in o.data.polygons), key=lambda v: v.z).copy()
    o.rotation_euler = (Matrix.Rotation(don, 3, "Z") @ n.rotation_difference(Vector((0, 0, -1))).to_matrix()).to_euler()
    b = o.modifiers.new("pah", "BEVEL")
    b.width, b.segments = a * 0.05, 3
    o.data.materials.append(mat_duz(f"zar {renk}", renk, 0.18, **{"Coat Weight": 0.5}))


def koy(o, x, y, R=None):
    """Döndürür, tabanını yere oturtur, ortasını (x, y)'ye getirir; uygulanan matrisi verir"""
    o.parent = None
    M = R or Matrix()
    xs = [M @ v.co for v in o.data.vertices]
    mn, mx = (Vector([f(c[i] for c in xs) for i in range(3)]) for f in (min, max))
    o.matrix_world = Matrix.Translation((x - (mn.x + mx.x) / 2, y - (mn.y + mx.y) / 2, -mn.z)) @ M
    return o.matrix_world.copy()


def yatir(o):
    """Yassı parçayı en ince yönünde, düz yüzü altta yatırır"""
    v = np.array([q.co for q in o.data.vertices])
    e = np.linalg.svd(v - v.mean(0), full_matrices=False)[2]
    if np.linalg.det(e) < 0:
        e[1] *= -1
    z = v @ e[2]
    if (z < z.min() + 0.0002).sum() < (z > z.max() - 0.0002).sum():
        e[1:] *= -1
    return Matrix(e.tolist()).to_4x4()


def rz(d):
    return Matrix.Rotation(math.radians(d), 4, "Z")


# ---------------------------------------------------------------- LAMBA KARELERİ
def l1():
    """Kapak: konsolda gece, ışık ağızdan ve boyun yarıklarından"""
    l = Lamba("ofke", don=math.radians(-34))
    l.isik(1)
    konsol()
    duvar((0.25, 0.265, 0.25, 1), 0.30)
    lamba_kablosu(l)
    kitaplar(Vector((0.235, 0.12, 0)), 0.1, random.Random(5))
    mum(Vector((-0.185, 0.07, 0)))
    gece(5.5, 4.5, 0.06)
    m = Vector((0.0, 0, 0.112))
    bak(yon(m, 4, 9, 0.88), m, 78, 5.6, (0, -0.05, 0.13))


def l2():
    """Gündüz, sönük: heykel gibi"""
    l = Lamba("buz", don=math.radians(-40))
    l.isik(0)
    konsol("#8a6440", "#c39a6b", d=0.46)
    duvar((0.55, 0.5, 0.43, 1), 0.215)
    vazo_dal(Vector((0.20, 0.10, 0)), 1.05, "#b98a6c")
    kitaplar(Vector((-0.235, 0.10, 0)), 0.1, random.Random(3))
    lamba_kablosu(l, ((0.05, 0.14), (0.2, 0.17), (0.9, 0.17)))
    m = Vector((0.0, 0, 0.118))
    g = yon(m, 3, 8, 0.90)
    isiklandir(Vector((0, 0, 0.12)), m - g, {"isik": 30, "gunes": 1.6, "dolgu": 0.3, "dunya": 0.26, "gunesYuk": 34, "gunesAci": 34})
    bak(g, m, 78, 7.1, (0, -0.05, 0.14))


def l3():
    """Yakın: ağzın içi, dişler, parlayan göz"""
    l = Lamba("gece", don=math.radians(-52), yakin=0.35)
    l.isik(0.8)
    konsol()
    duvar((0.2, 0.19, 0.2, 1), 0.5)
    gece(3.4, 2.6)
    isik_alan("yalayan", Vector((-0.55, -0.35, 0.65)), Vector((-0.04, 0, 0.16)), 0.18, 2.2, (0.75, 0.85, 1.0))
    m = Vector((-0.045, -0.02, 0.148))
    bak(yon(m, -4, 5, 0.62), m, 88, 8, (-0.055, -0.06, 0.15))


def l4():
    """Dört hazır lamba yan yana, akşam"""
    L = [Lamba("hazine", (-0.225, 0.0, 0), math.radians(-14)), Lamba("muhafiz", (-0.07, 0.15, 0), math.radians(-26)), Lamba("basucu", (0.12, 0.12, 0), math.radians(-28)), Lamba("buyucu", (0.225, -0.04, 0), math.radians(-40))]
    for l in L:
        l.isik(0.9)
    konsol(w=3, d=1.2, y=-0.1, cila=0.05)
    duvar((0.28, 0.27, 0.28, 1), 0.44)
    gece(6.5, 8.0, 0.08)
    m = Vector((0.004, 0, 0.085))
    bak(yon(m, 0, 13, 1.42), m, 78, 9, (0, -0.02, 0.12))


def l5():
    """Oyun masası: açık kitap, zarlar, taş ejder"""
    l = Lamba("kadim", (0.055, 0.05, 0), don=math.radians(-38))
    l.isik(1.2)
    konsol("#2c1a10", "#6d4429", w=3, d=1.3, y=-0.12)
    duvar((0.24, 0.2, 0.18, 1), 0.52)
    # Açık kitap: iki kabarık sayfa bloğu
    R = Matrix.Translation((-0.115, -0.125, 0.004)) @ Matrix.Rotation(0.16, 4, "Z")
    sayfa = mat_duz("sayfa", "#e6d9bd", 0.85)
    for s in (-1, 1):
        yuzey("sayfa", 40, 2, lambda u, v, s=s: R @ Vector((s * (0.001 + 0.108 * u), -0.075 + 0.15 * v, 0.004 + 0.013 * math.sin(min(1, u * 5) * math.pi / 2) * (1 - 0.55 * u))), sayfa)
        for i in range(13):  # satırlar
            a, b = R @ Vector((s * 0.022, 0.055 - i * 0.0088, 0.0182)), R @ Vector((s * (0.092 if i % 5 else 0.07), 0.055 - i * 0.0088, 0.0112 if i % 5 else 0.0136))
            cubuk("satir", a, b, 0.00045, mat_duz("murekkep", "#4a3c2e", 0.9), 6)
    k = kutu("kapak", (0.232, 0.162, 0.004), R.to_translation() + Vector((0, 0, -0.002)), 0.16, mat_duz("kapak", "#4a1f1c", 0.6), 0.001)
    k.name = "kapak"
    zar(Vector((0.075, -0.155, 0)), 0.0125, "#7a1c22", 0.4)
    zar(Vector((0.115, -0.13, 0)), 0.0125, "#22305c", 1.7)
    zar(Vector((0.052, -0.185, 0)), 0.010, "#c99a3c", 0.9)
    mum(Vector((-0.23, 0.10, 0)), 0.075)
    kitaplar(Vector((0.29, 0.17, 0)), -0.1, random.Random(9))
    lamba_kablosu(l, ((0.1, 0.25), (0.3, 0.33), (1.0, 0.33)))
    gece(5.5, 7.0, 0.08)
    m = Vector((-0.02, -0.03, 0.092))
    bak(yon(m, 4, 17, 1.03), m, 76, 6.3, (0.02, -0.03, 0.12))


def l6():
    """Kutudan çıkanlar: iki yarım, boynuzlar, dişlikler, gözler, kaide, duy, ampul, kablo"""
    l = Lamba("muhafiz")
    l.isik(0)
    P = l.parca
    bpy.context.view_layer.update()

    ry = lambda d: Matrix.Rotation(math.radians(d), 4, "Y")
    # Yarımlar iç yüzü yerde yatar (basıldığı gibi); biri açık, içi görünür
    koy(P["yarim1"], -0.185, 0.10, rz(6) @ rz(-90) @ ry(90))
    koy(P["yarim2"], 0.055, 0.12, rz(-6) @ rz(-90) @ ry(90))
    ka = [q for n, q in P.items() if n.startswith(("levha", "yazi"))]
    d = koy(P["kaide1"], 0.24, -0.02, rz(-18))
    for q in ka:
        q.parent = None
        q.matrix_world = d
    for i, (n, x, r) in enumerate((("boynuz1", -0.235, 20), ("boynuz2", -0.165, -20))):
        koy(P[n], x, -0.10, rz(r) @ (ry(90) if i == 0 else ry(-90)))
    koy(P["disU1"], -0.075, -0.075)
    koy(P["disA1"], -0.075, -0.145)
    koy(P["goz1"], -0.02, -0.075)
    koy(P["goz2"], 0.005, -0.09)
    koy(P["ayak1"], 0.065, -0.075)
    for i in range(1, 8):
        koy(P[f"pim{i}"], 0.02 + 0.012 * (i % 4), -0.135 - 0.011 * (i // 4))
    for q in l.duy:
        q.parent = None
        q.matrix_world = Matrix.Translation((0.15, -0.115, -0.014))
    a = Vector((0.225, -0.165, 0.0186))
    R = rz(58) @ Matrix.Rotation(math.radians(90), 4, "X")
    l.ampul.parent = None
    l.ampul.matrix_world = Matrix.Translation(a) @ R
    e = R.to_3x3() @ Vector((0, 0, 1))
    cubuk("dip", a, a - e * 0.004, 0.0131, mat_duz("dip", "#efeae0", 0.4), 48)
    cubuk("vida", a - e * 0.004, a - e * 0.021, 0.0068, mat_metal("nikel", "#c9ccd1", 0.25), 48)
    kablo([(0.15, -0.115, 0.02), (0.15, -0.115, 0.006), (0.16, -0.16, 0.0031), (0.13, -0.215, 0.0031), (0.0, -0.205, 0.0031), (-0.14, -0.215, 0.0031), (-0.3, -0.19, 0.0031), (-0.7, -0.25, 0.0031)])
    studyo()
    m = Vector((0.008, -0.015, 0.01))
    bak(yon(m, 0, 47, 1.42), m, 76, 11)


# ---------------------------------------------------------------- STANT KARELERİ
def sarj(m, uc):
    """Fişten çıkıp arkadaki oluktan masaya inen şarj kablosu"""
    M = m.kok.matrix_world
    D = m.o["derin"] * MM
    a = [M @ Vector(p) for p in ((0, 0.012, 0.012), (0, 0.03, 0.004), (0, D * 0.55, 0.0021), (0, D * 0.55 + 0.03, 0.002))]
    return kablo(a + [M.translation + Vector((x, y, 0.002)) for x, y in uc], 0.0017, "#efece6")


def s1():
    """Kapak: çalışma masasında gündüz, telefonla"""
    m_ = Model("kor", don=math.radians(-16))
    Telefon(m_)
    konsol("#8a6440", "#c39a6b", d=0.9, y=-0.12)
    duvar((0.5, 0.47, 0.42, 1), 0.30)
    vazo_dal(Vector((0.21, 0.13, 0)), 1.05, "#8d9a8a")
    kupa(Vector((-0.168, 0.13, 0)), math.radians(-18))
    sarj(m_, ((0.08, 0.17), (0.3, 0.2), (0.9, 0.18)))
    m = Vector((0.0, 0, 0.092))
    g = yon(m, -9, 14, 0.76)
    isiklandir(Vector((0, 0, 0.1)), m - g, {"isik": 28, "gunes": 1.6, "dolgu": 0.32, "dunya": 0.26, "gunesYuk": 36, "gunesAci": 34})
    bak(g, m, 76, 7.1, (0, -0.05, 0.06))


def s2():
    """Başucunda nöbetçi, akşam lambası"""
    m_ = Model("orman", don=math.radians(-20))
    Telefon(m_, 0.9)
    konsol(d=0.6)
    duvar((0.27, 0.3, 0.27, 1), 0.28)
    kitaplar(Vector((0.22, 0.11, 0)), 0.12, random.Random(5))
    mum(Vector((-0.155, 0.10, 0)), 0.06)
    isik_alan("abajur", Vector((-0.75, -0.55, 0.75)), Vector((0, 0, 0.06)), 0.28, 13, (1.0, 0.78, 0.52))
    isik_alan("kenar", Vector((0.8, 0.1, 0.8)), Vector((0, 0, 0.08)), 0.4, 6, (0.72, 0.82, 1.0))
    isik_alan("dolgu", Vector((0.8, -1.5, 0.8)), Vector((0, 0, 0.06)), 1.0, 5, (1.0, 0.86, 0.7))
    dunya("#5b6478", 0.12)
    m = Vector((0.0, 0, 0.09))
    bak(yon(m, -14, 12, 0.80), m, 76, 6.3, (-0.02, -0.06, 0.06))


def s3():
    """Yatay telefon, film keyfi"""
    m_ = Model("film", don=math.radians(-10))
    Telefon(m_, 1.6)
    konsol("#5b3d28", "#a67b50", d=0.9, y=-0.12)
    duvar((0.36, 0.33, 0.31, 1), 0.34)
    kupa(Vector((0.185, 0.13, 0)), math.radians(-60))
    bitki(Vector((-0.20, 0.17, 0)), 0.8, random.Random(4), "#d8cfbf")
    sarj(m_, ((-0.05, 0.18), (-0.3, 0.24), (-0.9, 0.22)))
    m = Vector((0.0, 0, 0.066))
    g = yon(m, -8, 15, 0.80)
    isiklandir(Vector((0, 0, 0.08)), m - g, {"isik": 24, "gunes": 1.2, "dolgu": 0.35, "dunya": 0.24, "gunesYuk": 30, "gunesAci": 34})
    bak(g, m, 76, 7.1, (0, -0.05, 0.05))


def s4():
    """Yakın: nöbetçinin başı, pullar, pençe"""
    Model("altin", don=math.radians(-30), yakin=0.35)
    konsol("#3a2416", "#8a5a36", d=1.0)
    duvar((0.33, 0.32, 0.3, 1), 0.5)
    isik_alan("ana", Vector((-0.6, -0.5, 0.6)), Vector((-0.03, -0.03, 0.05)), 0.22, 9, (1.0, 0.9, 0.76))
    isik_alan("kenar", Vector((0.55, 0.45, 0.6)), Vector((0, 0, 0.06)), 0.3, 6, (0.85, 0.92, 1.0))
    isik_alan("dolgu", Vector((0.6, -1.2, 0.5)), Vector((0, 0, 0.05)), 0.9, 5, (1.0, 0.92, 0.82))
    dunya("#ffffff", 0.12)
    m = Vector((-0.03, -0.01, 0.062))
    bak(yon(m, -10, 13, 0.62), m, 92, 9, (-0.045, -0.05, 0.055))


def s5():
    """Dört hazır yan yana, telefonsuz"""
    for ad, p, d in (("mor", (-0.115, -0.11, 0), 4), ("gece", (-0.135, 0.17, 0), 0), ("buz", (0.115, 0.17, 0), -10), ("tas", (0.115, -0.11, 0), -14)):
        Model(ad, p, math.radians(d))
    studyo((0.5, 0.44, 0.37, 1), 1.25)
    m = Vector((-0.005, 0.0, 0.055))
    bak(yon(m, -4, 33, 1.2), m, 82, 11, (0, -0.05, 0.05))


def s6():
    """Kutudan çıkanlar: kaya, ejderha, iki kanat, boynuzlar, isim levhası"""
    m_ = Model("kor")
    P = m_.parca
    koy(P["ejder1"], -0.105, 0.085, rz(-8))
    d = koy(P["kaya1"], 0.115, -0.045, rz(-10))
    for k in ("levha1", "yazi1"):
        P[k].parent = None
        P[k].matrix_world = d
    # Kanatlar basıldığı gibi yatık: montajdaki eğim geri alınır
    e = Matrix.Rotation(math.radians(m_.o["kanatAci"] - 90), 4, "X")
    koy(P["kanat1"], 0.045, 0.125, rz(28) @ e)
    koy(P["kanat2"], 0.16, 0.125, rz(-28) @ e)
    koy(P["boynuz1"], -0.115, -0.045, yatir(P["boynuz1"]))
    koy(P["boynuz2"], -0.07, -0.05, rz(150) @ yatir(P["boynuz2"]))
    studyo()
    m = Vector((0.02, 0.025, 0.008))
    bak(yon(m, 0, 46, 0.88), m, 76, 11)


# ---------------------------------------------------------------- HAREKET
def yumusak(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def kareler(N, kur):
    secili = os.environ.get("ADJY_KARELER")
    sc.render.use_persistent_data = True
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        kur(f)
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


def yerles(parca, plan, f, giz=14):
    """plan: ad → (başlangıç karesi, kare sayısı, gelinen yön m). Sırası gelmeyen parça görünmez."""
    for ad, (b, n, k) in plan.items():
        for q in parca[ad]:
            t = yumusak((f - b) / n)
            q.location = Vector(q["taban"]) + Vector(k) * (1 - t)
            q.hide_render = f < b


def lanim():
    """Montaj: kaide, duy ve ampul, iki yarım, boynuz, diş, göz; sonra ışık yanar (7 sn)"""
    l = Lamba("ofke", don=math.radians(-34))
    konsol()
    duvar((0.25, 0.265, 0.25, 1), 0.30)
    lamba_kablosu(l)
    kitaplar(Vector((0.235, 0.12, 0)), 0.1, random.Random(5))
    gece(3.4, 2.2)
    isik_alan("oda", Vector((-0.9, -1.0, 1.2)), Vector((0, 0, 0.1)), 0.5, 1, (1.0, 0.92, 0.82))
    oda = bpy.data.objects["oda"].data
    for q in (*l.parca.values(), *l.duy, l.ampul):
        q["taban"] = q.location
    G = {n: [q for k, q in l.parca.items() if k.startswith(n)] for n in ("kaide", "ayak", "yarim1", "yarim2", "boynuz1", "boynuz2", "disU", "disA", "goz1", "goz2", "levha", "yazi")}
    G["duy"], G["ampul"] = l.duy, [l.ampul]
    for q in (q for k, q in l.parca.items() if k.startswith("pim")):
        q.hide_render = True  # gövdenin içinde kalır
    plan = {"kaide": (-20, 10, (0, 0, 0)), "levha": (6, 14, (0, -0.10, 0)), "yazi": (6, 14, (0, -0.10, 0)), "ayak": (10, 16, (0, 0, 0.16)), "duy": (16, 16, (0, 0, 0.18)), "ampul": (24, 16, (0, 0, 0.18)),
            "yarim1": (38, 24, (-0.19, 0, 0)), "yarim2": (44, 24, (0.19, 0, 0)), "disA": (68, 14, (0, -0.11, 0)), "disU": (72, 14, (0, -0.10, 0.02)),
            "goz1": (80, 12, (-0.09, -0.04, 0.02)), "goz2": (80, 12, (0.09, -0.04, 0.02)), "boynuz1": (86, 16, (-0.08, 0.05, 0.10)), "boynuz2": (90, 16, (0.08, 0.05, 0.10))}

    def kur(f):
        yerles(G, plan, f)
        g = yumusak((f - 112) / 14)
        l.isik(g)
        oda.energy = 22 * (1 - g) + 0.01
        m = Vector((-0.012, 0, 0.112))
        bak(yon(m, -10 + 18 * yumusak((f - 1) / 167), 9, 0.94), m, 78, 5.6, (0, -0.05, 0.13))
    kareler(168, kur)


def sanim():
    """Montaj: kaya, ejderha, kanatlar, boynuzlar; telefon rafa oturur (7 sn)"""
    m_ = Model("kor", don=math.radians(-16))
    t = Telefon(m_)
    konsol("#8a6440", "#c39a6b", d=0.9, y=-0.12)
    duvar((0.5, 0.47, 0.42, 1), 0.30)
    vazo_dal(Vector((0.19, 0.14, 0)), 1.0, "#8d9a8a")
    m = Vector((0.0, 0, 0.104))
    isiklandir(Vector((0, 0, 0.1)), m - yon(m, -9, 14, 0.98), {"isik": 28, "gunes": 1.6, "dolgu": 0.32, "dunya": 0.26, "gunesYuk": 36, "gunesAci": 34})
    for q in m_.parca.values():
        q["taban"] = q.location
    G = {n: [q for k, q in m_.parca.items() if k.startswith(n)] for n in ("kaya", "ejder", "kanat1", "kanat2", "boynuz1", "boynuz2", "levha", "yazi")}
    plan = {"kaya": (-20, 10, (0, 0, 0)), "levha": (6, 16, (0, -0.10, 0)), "yazi": (6, 16, (0, -0.10, 0)), "ejder": (18, 26, (0, 0, 0.15)), "kanat1": (46, 22, (-0.02, 0.02, 0.14)), "kanat2": (54, 22, (0.02, 0.02, 0.14)),
            "boynuz1": (78, 16, (-0.03, 0, 0.09)), "boynuz2": (84, 16, (0.03, 0, 0.09))}

    def kur(f):
        yerles(G, plan, f)
        t.cek(0.10 * (1 - yumusak((f - 104) / 26)))
        t.govde.hide_render = t.ekran.hide_render = f < 104
        bak(yon(m, -22 + 26 * yumusak((f - 1) / 167), 14, 0.86), m, 76, 7.1, (0, -0.05, 0.06))
    kareler(168, kur)


globals()[KIP]()
if not KIP.endswith("anim"):
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
