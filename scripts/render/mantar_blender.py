# -*- coding: utf-8 -*-
"""Mantar masa lambası: ürün kareleri ve videosu (Blender 4.x, Cycles).

    blender -b -P scripts/render/mantar_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../mantar-sahne.py çıktısıdır: aracın bastığı şapka, gövde ve kaide ağları.
Şapkanın ışığı o ağdan hesaplanır: ampulden iç yüze düşen ışık (kollar ve yuvalar gölge
yapar) duvarın o noktadaki kalınlığından süzülür.

Kip: "kapak" | "gunduz" | "yanyana" | "yakin" | "benekli" | "fistolu" | "parcalar" | "anim".
anim kipinde <çıktı> kare klasörüdür (####.png), diğerlerinde tek .png.
ADJY_BOY kenar (piksel), ADJY_ORNEK örnek sayısı, ADJY_KARELER denenecek kareler.
"""
import json
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from ortam import bitki, cubuk, isik_alan, isiklandir, kitaplar, kupa, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb  # noqa: E402
from yilbasi_ortam import SERIN, bak, dunya, sc  # noqa: E402
from esya import doner, mat_kumas, vazo_dal, yastik, yuzey  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
BOY = int(os.environ.get("ADJY_BOY", 1100))
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 192))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.render.resolution_x = sc.render.resolution_y = BOY
LED = np.array((1.0, 0.70, 0.38))  # 2700 K
AMPUL_Z = (8, 22, 36, 50, 64)  # ampulün ışıyan bölümü, duy ağzından (mm)


# ---------------------------------------------------------------- LAMBA
def stl_ag(ad, yol, mat, kesin=32):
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
    m.set_sharp_from_angle(angle=math.radians(kesin))
    m.materials.append(mat)
    o = bpy.data.objects.new(ad, m)
    sc.collection.objects.link(o)
    return o


def katman(m, guc):
    """0,2 mm baskı katmanı kabartması"""
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.bands_direction = "Z"
    w.inputs["Scale"].default_value = math.pi / (10 * 0.0002)
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = guc
    b.inputs["Distance"].default_value = 0.00004
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])


def pla(ad, renk, yakin=0.0):
    m = mat_duz(ad, renk, 0.55)
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.38
    if yakin:
        katman(m, yakin)
    return m


class Lamba:
    """Bir hazır tasarım; isik(0..1) yakar ve söndürür."""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, yakin=0.0):
        with open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8") as f:
            self.o = o = json.load(f)
        self.ad = ad
        self.kok = bpy.data.objects.new(ad, None)
        sc.collection.objects.link(self.kok)
        yol = lambda k: os.path.join(KLASOR, f"{ad}-{k}.stl")
        r = o["renk"]
        sm = pla(ad + " sapka", r["sapka"], yakin)
        sm.cycles.emission_sampling = "NONE"  # odayı kabuk ışığı aydınlatır
        p = sm.node_tree.nodes["Principled BSDF"]
        p.inputs["Subsurface Weight"].default_value = 0.1
        p.inputs["Subsurface Radius"].default_value = (0.002, 0.0015, 0.001)
        p.inputs["Subsurface Scale"].default_value = 1.0
        at = sm.node_tree.nodes.new("ShaderNodeAttribute")
        at.attribute_name = "isinim"
        sm.node_tree.links.new(at.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 0.0
        self.gSapka = p.inputs["Emission Strength"]
        self.sapka = stl_ag("sapka", yol("sapka"), sm, 26)
        self.govde = stl_ag("govde", yol("govde"), pla(ad + " govde", r["govde"], yakin))
        self.kaide = stl_ag("kaide", yol("kaide"), pla(ad + " kaide", r["kaide"], yakin))
        bk = mat_duz("duy", "#efeae0", 0.35)
        self.duy = [stl_ag(k, yol(k), bk) for k in ("duy", "bilezik", "bilezik2")]
        am = mat_duz("opal ampul", (0.9, 0.89, 0.86, 1), 0.3)
        ap = am.node_tree.nodes["Principled BSDF"]
        ap.inputs["Emission Color"].default_value = (*(LED ** 0.8), 1)
        ap.inputs["Emission Strength"].default_value = 0.0
        self.gAmpul = ap.inputs["Emission Strength"]
        self.ampul = stl_ag("ampul", yol("ampul"), am, 60)
        self.ampul.location.z = o["ampulZ"] * MM
        self.isinim(r["sapka"])
        self.kabuk_kur(r["sapka"])
        self.hepsi = [self.sapka, self.govde, self.kaide, self.ampul, self.kabuk, *self.duy]
        for q in self.hepsi:
            q.parent = self.kok
        self.kok.location = konum
        self.kok.rotation_euler.z = don

    def isinim(self, renk):
        """Köşe başına ışıma: ampulden gelen ışık × duvarın geçirgenliği × filament rengi"""
        me = self.sapka.data
        n = len(me.vertices)
        co = np.empty(n * 3, np.float32)
        me.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3) / MM
        no = np.empty(n * 3, np.float32)
        me.vertices.foreach_get("normal", no)
        no = no.reshape(-1, 3)
        yuz = np.empty(len(me.polygons) * 3, np.int32)
        me.loops.foreach_get("vertex_index", yuz)
        agac = BVHTree.FromPolygons(co.tolist(), yuz.reshape(-1, 3).tolist())
        gm = self.govde.data
        gc = np.empty(len(gm.vertices) * 3, np.float32)
        gm.vertices.foreach_get("co", gc)
        gy = np.empty(len(gm.polygons) * 3, np.int32)
        gm.loops.foreach_get("vertex_index", gy)
        kol = BVHTree.FromPolygons((gc.reshape(-1, 3) / MM).tolist(), gy.reshape(-1, 3).tolist())
        z0 = self.o["ampulZ"]
        S = [Vector((0, 0, z0 + z)) for z in AMPUL_Z]
        orta = S[2]
        E = np.zeros(n, np.float32)
        G = np.ones(n, np.float32)  # kolun ve yuvasının gölgesi
        for i in range(n):
            p, nr = Vector(co[i]), Vector(no[i])
            if nr.dot((p - orta).normalized()) <= 0.02:
                continue  # iç yüz: ampulün kendisi aydınlatır
            v = agac.ray_cast(p - nr * 0.05, -nr, 60)
            kal = v[3] if v[0] else 1.2
            if kal > (3.4 if self.ad == "benekli" else 1.9):
                kal, G[i] = 1.2, 0.5  # arkası kol yuvası
            q = p - nr * (kal + 0.12)
            top, perde, say = 0.0, 0, 0
            for s in S:
                y = s - q
                d = y.length
                y /= d
                c = -y.dot(nr)
                if c > 0:
                    top += c * 9000 / (d * d + 900)
                    say += 1
                    perde += bool(kol.ray_cast(q, y, d)[0] or agac.ray_cast(q, y, d)[0])
            if say and G[i] == 1:
                G[i] = 1 - 0.5 * perde / say
            E[i] = (0.34 + top / len(S)) * math.exp(-0.62 * max(0, kal - 1.2))
        # Işık duvarın içinde ve şapkanın iç yüzünde yanlara yayılır: gölge keskin leke değil, yumuşak iz bırakır
        dis = np.flatnonzero(E > 0)
        kd = KDTree(len(dis))
        for i in dis:
            kd.insert(co[i], int(i))
        kd.balance()
        for i in {int(k) for i in np.flatnonzero((G < 1) & (E > 0)) for _, k, _ in kd.find_range(co[i], 9)}:
            q = [(G[k], 1 - u / 9.01) for _, k, u in kd.find_range(co[i], 9)]
            E[i] *= sum(g * a for g, a in q) / sum(a for _, a in q)
        r = np.array(rgb(renk)[:3])
        c = np.ones((n, 4), np.float32)
        c[:, :3] = E[:, None] * (LED * r ** 1.25)[None, :]
        a = me.attributes.new("isinim", "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", c.ravel())
        print("OLCU", self.ad, "isinim ort", float(E[E > 0].mean()), "en", float(E.max()))

    def kabuk_kur(self, renk):
        """Odayı aydınlatan kabuk: şapkanın dışbükey zarfı; kamerada görünmez, gölge atmaz"""
        bm = bmesh.new()
        V = self.sapka.data.vertices
        for i in range(0, len(V), max(1, len(V) // 2500)):
            bm.verts.new(V[i].co)
        r = bmesh.ops.convex_hull(bm, input=bm.verts)
        bmesh.ops.delete(bm, geom=[g for g in {*r["geom_interior"], *r["geom_unused"]} if isinstance(g, bmesh.types.BMVert)], context="VERTS")
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(5), verts=bm.verts, edges=bm.edges)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.9], context="FACES")
        me = bpy.data.meshes.new("kabuk")
        bm.to_mesh(me)
        bm.free()
        m = bpy.data.materials.new("kabuk")
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        e = nt.nodes.new("ShaderNodeEmission")
        e.inputs["Color"].default_value = (*(LED * np.array(rgb(renk)[:3]) ** 1.1), 1)
        s, g, k, c = (nt.nodes.new(x) for x in ("ShaderNodeBsdfTransparent", "ShaderNodeNewGeometry", "ShaderNodeMixShader", "ShaderNodeOutputMaterial"))
        nt.links.new(g.outputs["Backfacing"], k.inputs[0])
        nt.links.new(e.outputs[0], k.inputs[1])
        nt.links.new(s.outputs[0], k.inputs[2])
        nt.links.new(k.outputs[0], c.inputs["Surface"])
        self.gKabuk = e.inputs["Strength"]
        me.materials.append(m)
        self.kabuk = bpy.data.objects.new("kabuk", me)
        sc.collection.objects.link(self.kabuk)
        self.kabuk.visible_camera = self.kabuk.visible_glossy = self.kabuk.visible_shadow = self.kabuk.visible_transmission = False

    def isik(self, g):
        self.gSapka.default_value = 1.5 * g
        self.gAmpul.default_value = 26 * g
        self.gKabuk.default_value = 1.5 * g
        self.kabuk.hide_render = g <= 0

    def gizle(self, evet):
        for q in self.hepsi:
            q.hide_render = evet


def kablo(noktalar, r=0.0029, renk="#e9e4d8", anahtar=None):
    """Yuvarlak kablo; anahtar: (konum, dönüş) ara anahtar gövdesi"""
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
    if anahtar:
        a, b = Vector(anahtar[0]), anahtar[1]
        kutu("anahtar", (0.058, 0.022, 0.0165), a + Vector((0, 0, 0.0085)), b, mat_duz("anahtar", "#efeae0", 0.35), 0.0075).modifiers["pah"].segments = 8
        kutu("tus", (0.017, 0.011, 0.004), a + Vector((0, 0, 0.0175)), b, mat_duz("tus", "#d8d2c5", 0.3), 0.0015)
    return o


# ---------------------------------------------------------------- MEKÂN
def komodin(w=0.60, d=0.46, x=-0.02):
    ah = mat_ahsap("ceviz", "#2c1a10", "#7a4d2e", 0, derz=0, cila=0.35)
    kutu("tabla", (w, d, 0.022), Vector((x, 0, -0.011)), 0, ah, 0.004)
    kutu("govde", (w - 0.03, d - 0.03, 0.42), Vector((x, 0.005, -0.232)), 0, ah, 0.003)
    kutu("cekmece", (w - 0.06, 0.018, 0.165), Vector((x, -d / 2 + 0.012, -0.12)), 0, ah, 0.003)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.012, location=(x, -d / 2 - 0.016, -0.12))
    o = bpy.context.active_object
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.materials.append(mat_metal("piring2", "#b98d45", 0.28))


def yatak(x0, ortu="#d9d2c6", yas="#eee9df", kir="#7d8a6d"):
    """x0'dan sağa: kanallı başlık, şilte, yorgan ve yastıklar"""
    bm_ = mat_kumas("dosek", "#77705f", 1900)
    for i in range(18):
        o = kutu("kanal", (0.0945, 0.075, 1.2), Vector((x0 + 0.095 * (i + 0.35), 0.25, 0.02)), 0, bm_, 0.034)
        o.modifiers["pah"].segments = 10
        for pg in o.data.polygons:
            pg.use_smooth = True
    kutu("silte", (1.6, 2.0, 0.25), Vector((x0 + 0.84, -0.83, -0.15)), 0, mat_kumas("carsaf", "#e9e4da"), 0.05).modifiers["pah"].segments = 8

    def f(u, v):
        x, y = x0 - 0.01 + 1.55 * u, -1.9 + 1.48 * v
        q = Vector((x * 3.1 + 2, y * 2.3 + 0.9 * x, 0))
        k = noise.noise(q) * 0.05 + (abs(noise.noise(q * 2.1 + Vector((4, 1, 0)))) ** 0.8) * 0.045 - noise.noise(q * 6) * 0.006
        return Vector((x, y, 0.035 + k - 0.3 * max(0, (x0 + 0.09 - x) / 0.1) ** 1.6))
    yuzey("yorgan", 260, 220, f, mat_kumas("yorgan", ortu, 2200))
    yastik("yastik", Vector((x0 + 0.46, -0.02, 0.17)), (0.66, 0.46, 0.17), Euler((math.radians(64), 0, math.radians(-3))), mat_kumas("kilif", yas, 2400), 1.0)
    yastik("kirlent", Vector((x0 + 0.40, -0.26, 0.125)), (0.42, 0.32, 0.13), Euler((math.radians(50), 0, math.radians(-8))), mat_kumas("kirlent", kir, 1500, 0.8), 9.0)


def duvar_kur(renk, y):
    kutu("duvar", (7, 0.1, 4), Vector((0, y + 0.05, 1.0)), 0, mat_duvar("duvar", renk), 0)


def basucu():
    komodin()
    duvar_kur((0.22, 0.225, 0.195, 1), 0.29)
    yatak(0.29)
    kitaplar(Vector((-0.20, -0.02, 0)), 0.18, random.Random(5))


def gece_isigi(ay=1.0, dolgu=1.0, lambalar=()):
    isik_alan("mehtap", Vector((-1.7, -0.7, 1.5)), Vector((0.1, 0, 0.05)), 0.8, 7.0 * ay, (0.45, 0.62, 1.0))
    isik_alan("dolgu", Vector((0.7, -1.9, 1.1)), Vector((0, 0, 0.05)), 1.4, 3.2 * dolgu, (1.0, 0.72, 0.46))
    dunya("#33425f", 0.03)
    haric("mehtap", *[l.sapka for l in lambalar])


def haric(isik, *nesneler, durum="EXCLUDE"):
    """Işık bu nesnelere vurmaz (soğuk ışık yanan şapkayı morartmasın); INCLUDE: yalnız bunlara vurur"""
    k = bpy.data.collections.new("haric " + isik)
    for o in nesneler:
        k.objects.link(o)
    for c in k.collection_objects:
        c.light_linking.link_state = durum
    bpy.data.objects[isik].light_linking.receiver_collection = k


ARKA_KABLO = [(0, 0.05, 0.0034), (0, 0.09, 0.0032), (0.02, 0.15, 0.0032), (0.12, 0.19, 0.0032), (0.24, 0.205, 0.0032), (0.276, 0.205, -0.01), (0.28, 0.205, -0.3)]


# ---------------------------------------------------------------- KARELER
def sahne_kapak():
    l = Lamba("sivri", don=math.radians(-9))
    l.isik(1)
    basucu()
    kablo(ARKA_KABLO)
    gece_isigi(2.6, 2.0, [l])
    sc.view_settings.exposure = 0.15
    m = Vector((0.03, 0, 0.145))
    bak(m + Vector((-0.2, -1.22, 0.24)), m, 80, 4.0, (0, -0.08, 0.2))


def sahne_gunduz():
    """Konsol üstünde, öğle ışığında, sönük"""
    l = Lamba("kubbe", don=math.radians(-10))
    l.isik(0)
    ah = mat_ahsap("mese", "#8a6440", "#c39a6b", 0, derz=0, cila=0.2)
    kutu("konsol", (1.5, 0.42, 0.03), Vector((0.05, 0.0, -0.015)), 0, ah, 0.004)
    kutu("konsolGovde", (1.44, 0.38, 0.2), Vector((0.05, 0.0, -0.13)), 0, ah, 0.003)
    duvar_kur((0.56, 0.52, 0.46, 1), 0.215)
    vazo_dal(Vector((-0.235, 0.075, 0)), 1.25, "#b98a6c")
    kitaplar(Vector((0.225, 0.045, 0)), -0.08, random.Random(3))
    kablo([(0, 0.05, 0.0034), (0, 0.09, 0.0032), (0.05, 0.13, 0.0032), (0.16, 0.17, 0.0032), (0.5, 0.17, 0.0032)])
    m = Vector((0.0, 0, 0.142))
    g = m + Vector((0.12, -1.22, 0.20))
    isiklandir(Vector((0, 0, 0.12)), (m - g), {"isik": 34, "gunes": 1.7, "dolgu": 0.3, "dunya": 0.28, "gunesYuk": 34, "gunesAci": 34})
    sc.view_settings.exposure = 0.0
    bak(g, m, 74, 7.1, (0, -0.08, 0.17))


def sahne_yanyana():
    """Dört hazır lamba, akşam, uzun konsolda"""
    L = [Lamba("yassi", (-0.265, 0.05, 0), 0.15), Lamba("fistolu", (-0.025, 0.17, 0)), Lamba("benekli", (0.265, 0.07, 0), -0.15), Lamba("mini", (0.105, -0.11, 0))]
    for l in L:
        l.isik(0.85)
    ah = mat_ahsap("ceviz", "#3a2416", "#8a5a36", 0, derz=0, cila=0.0)
    kutu("konsol", (3, 1.1, 0.03), Vector((0, -0.12, -0.015)), 0, ah, 0.004)
    kutu("govde", (2.96, 1.06, 0.5), Vector((0, -0.12, -0.28)), 0, ah, 0.003)
    duvar_kur((0.30, 0.335, 0.32, 1), 0.42)
    gece_isigi(3.0, 3.0, L)
    sc.view_settings.exposure = 0.3
    m = Vector((0.0, 0, 0.125))
    bak(m + Vector((0.0, -1.74, 0.50)), m, 78, 9, (0, -0.03, 0.12))


def sahne_yakin():
    """Plise dokusu, eteğin altından süzülen ışık"""
    l = Lamba("sivri", don=math.radians(-17), yakin=0.35)
    l.isik(0.9)
    basucu()
    gece_isigi(1.6, 0.8, [l])
    isik_alan("yalayan", Vector((-0.5, -0.25, 0.45)), Vector((0, -0.05, 0.2)), 0.1, 0.8, (1.0, 0.82, 0.62))
    sc.view_settings.exposure = 0.0
    m = Vector((-0.017, -0.06, 0.19))
    bak(m + Vector((-0.17, -0.55, 0.04)), m, 88, 7.1, (0.0, -0.105, 0.19))


def sahne_benekli():
    """Çocuk odası rafı: benekler ışıkta belirir"""
    l = Lamba("benekli", don=math.radians(-5))
    l.isik(1)
    ah = mat_ahsap("kayin", "#a67c52", "#d6b186", 0, derz=0, cila=0.2)
    kutu("raf", (2.2, 0.40, 0.03), Vector((0, 0.02, -0.015)), 0, ah, 0.004)
    kutu("dolap", (2.16, 0.36, 0.6), Vector((0, 0.02, -0.33)), 0, mat_duz("dolap", "#e4ddd0", 0.6), 0.003)
    duvar_kur((0.30, 0.38, 0.40, 1), 0.23)
    bitki(Vector((-0.215, 0.07, 0)), 0.95, random.Random(4), "#e8e0d0")
    kitaplar(Vector((0.235, 0.04, 0)), 0.06, random.Random(8))
    # Ahşap küpler
    for i, (x, y, z, d, c) in enumerate(((0.145, -0.115, 0.0, 0.3, "#d98a5b"), (0.193, -0.108, 0.0, -0.2, "#7fa08a"), (0.168, -0.11, 0.036, 0.1, "#e3c56e"))):
        kutu(f"kup{i}", (0.036, 0.036, 0.036), Vector((x, y, z + 0.018)), d, mat_duz(f"kup{i}", c, 0.5), 0.003)
    kablo([(0, 0.05, 0.0034), (0, 0.09, 0.0032), (0.05, 0.15, 0.0032), (0.2, 0.19, 0.0032), (0.9, 0.19, 0.0032)])
    gece_isigi(3.0, 2.4, [l])
    sc.view_settings.exposure = 0.1
    m = Vector((0.008, 0, 0.128))
    bak(m + Vector((-0.1, -1.18, 0.20)), m, 76, 4.5, (0, -0.08, 0.17))


def sahne_fistolu():
    """Çalışma masası, akşam"""
    l = Lamba("fistolu", don=math.radians(5))
    l.isik(1)
    ah = mat_ahsap("mese", "#4a3220", "#a37748", 0, derz=0, cila=0.25)
    kutu("masa", (2.4, 1.3, 0.03), Vector((0, -0.3, -0.015)), 0, ah, 0.004)
    duvar_kur((0.36, 0.30, 0.28, 1), 0.36)
    kupa(Vector((0.20, -0.06, 0)), math.radians(-25))
    vazo_dal(Vector((0.235, 0.15, 0)), 1.1, "#e3dccd")
    defter = mat_duz("defter", "#5d6b57", 0.7)
    kutu("defter", (0.15, 0.21, 0.012), Vector((-0.195, -0.085, 0.006)), 0.28, defter, 0.0015)
    cubuk("kalem", Vector((-0.23, -0.14, 0.0158)), Vector((-0.165, -0.02, 0.0158)), 0.0037, mat_duz("kalem", "#e0b23a", 0.45), 6)
    kablo([(0, 0.05, 0.0034), (0, 0.1, 0.0032), (-0.06, 0.2, 0.0032), (-0.3, 0.28, 0.0032), (-0.9, 0.27, 0.0032)])
    gece_isigi(2.2, 2.4, [l])
    sc.view_settings.exposure = 0.1
    m = Vector((0.0, 0, 0.148))
    bak(m + Vector((0.12, -1.26, 0.26)), m, 74, 4.5, (0, -0.08, 0.2))


def sahne_parcalar():
    """Kutudan çıkanlar: şapka, gövde, kaide, takılı duy, ampul ve anahtarlı kablo"""
    l = Lamba("sivri")
    l.isik(0)
    o = l.o
    l.kabuk.hide_render = True
    # Şapka masada, ağzının üstünde; kaide sağda; gövde kaidenin arkasında dik
    l.sapka.location = Vector((-0.135, 0.06, -o["agiz"] * MM))
    l.kaide.location = Vector((0.175, -0.075, 0))
    for q in (l.govde, *l.duy):
        q.location = Vector((0.09, 0.13, -0.009))
    l.ampul.rotation_euler = (math.radians(90), 0, math.radians(62))
    l.ampul.location = Vector((0.0, -0.115, 0.0185))
    # Ampulün vidalı dibi (basılmaz, önizlemede duyun içinde kalır)
    R = Matrix.Rotation(math.radians(62), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "X")
    d = R @ Vector((0, 0, 1))
    a = l.ampul.location
    cubuk("dip", a, a - d * 0.004, 0.0131, mat_duz("dip", "#efeae0", 0.4), 48)
    cubuk("vida", a - d * 0.004, a - d * 0.021, 0.0068, mat_metal("nikel", "#c9ccd1", 0.25), 48)
    zemin = mat_duvar("zemin", (0.52, 0.46, 0.38, 1))
    kutu("zemin", (8, 8, 0.02), Vector((0, 0, -0.01)), 0, zemin, 0)
    kutu("fon", (8, 0.02, 6), Vector((0, 2.2, 2.5)), 0, zemin, 0)
    kablo([(0.09, 0.13, 0.05), (0.09, 0.13, 0.01), (0.12, 0.15, 0.0032), (0.24, 0.13, 0.0032), (0.315, 0.0, 0.0032), (0.27, -0.16, 0.0032), (0.12, -0.2, 0.0032), (-0.03, -0.185, 0.0032), (-0.16, -0.17, 0.0032), (-0.27, -0.2, 0.0032), (-0.6, -0.12, 0.0032)],
          anahtar=((-0.095, -0.178, 0), math.radians(-7)))
    isik_alan("ana", Vector((-0.95, -0.75, 1.1)), Vector((0, 0, 0.06)), 0.5, 27, (1.0, 0.95, 0.87))
    isik_alan("kenar", Vector((0.8, 0.8, 0.9)), Vector((0, 0, 0.08)), 0.5, 10, (1.0, 0.84, 0.64))
    isik_alan("dolgu", Vector((1.0, -1.2, 0.7)), Vector((0, 0, 0.05)), 1.0, 7, SERIN)
    dunya("#ffffff", 0.18)
    sc.view_settings.exposure = 0.0
    m = Vector((0.01, -0.005, 0.07))
    bak(m + Vector((0.02, -1.25, 0.72)), m, 84, 11)


# ---------------------------------------------------------------- HAREKET
def yumusak(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def anim():
    """Başucunda lamba yanar; şapkanın biçimi ve rengi dört kez değişir, kamera ağır döner (7 sn)."""
    N, ADIM = 168, 42
    L = [Lamba(a, don=d) for a, d in (("sivri", 0.0), ("kubbe", 0.0), ("fistolu", 0.0), ("benekli", 0.0))]
    basucu()
    kablo(ARKA_KABLO)
    gece_isigi(3.0, 2.2, L)
    # Sönük şapkayı bu ışık gösterir; lamba yandıkça çekilir
    isik_alan("sonuk", Vector((-1.7, -0.7, 1.5)), Vector((0, 0, 0.2)), 0.5, 1, (0.72, 0.80, 1.0))
    haric("sonuk", *[l.sapka for l in L], durum="INCLUDE")
    sc.view_settings.exposure = 0.25
    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        i, k = divmod(f - 1, ADIM)
        for j, l in enumerate(L):
            l.gizle(j != i)
        g = yumusak((k - 4) / 10) * (1 - yumusak((k - 36) / 6))
        L[i].isik(g)
        bpy.data.objects["sonuk"].data.energy = 30 * (1 - g) ** 2
        a = math.radians(-14 + 26 * (f - 1) / (N - 1))
        m = Vector((0.015, 0, 0.142))
        bak(m + Vector((math.sin(a) * 1.24, -math.cos(a) * 1.24, 0.26)), m, 84, 4.5, (0, -0.08, 0.18))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if KIP == "anim":
    sc.render.use_persistent_data = True
    anim()
else:
    {"kapak": sahne_kapak, "gunduz": sahne_gunduz, "yanyana": sahne_yanyana, "yakin": sahne_yakin, "benekli": sahne_benekli,
     "fistolu": sahne_fistolu, "parcalar": sahne_parcalar}[KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
