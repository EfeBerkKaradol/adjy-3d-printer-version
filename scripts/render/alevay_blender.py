# -*- coding: utf-8 -*-
"""Alev ve ay küreli masa lambaları: ürün kareleri ve videosu (Blender 4.x, Cycles).

    blender -b -P scripts/render/alevay_blender.py -- <sahne klasörü> <alev | ay> <kip> <çıktı>

<sahne klasörü> ../lamba-sahne.py çıktısıdır: aracın bastığı parçalar. Süzülen ışık o ağdan
hesaplanır: ampulden iç yüze düşen ışık (önündeki dilim gölge yapar) duvarın o noktadaki
kalınlığından geçer. Kurulum mantar_blender.py ile aynıdır.

Kip: "kapak" | "gunduz" | "yanyana" | "yakin" | "ikinci" | "parcalar" | "anim".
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
from esya import mat_kumas, vazo_dal, yastik, yuzey  # noqa: E402

KLASOR, TUR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:4]
BOY = int(os.environ.get("ADJY_BOY", 1100))
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 96))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.render.resolution_x = sc.render.resolution_y = BOY
LED = np.array((1.0, 0.70, 0.38))  # 2700 K
AMPUL_Z = (8, 22, 36, 50, 64)  # ampulün ışıyan bölümü, duy ağzından (mm)
ISIKLI, PARCA = {"alev": ("govde", ("govde", "ayak", "kaide")), "ay": ("ay", ("ay", "ayak", "duy"))}[TUR]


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
        sm = pla(ad + " isikli", r[ISIKLI], yakin)
        sm.cycles.emission_sampling = "NONE"  # odayı kabuk ışığı aydınlatır
        p = sm.node_tree.nodes["Principled BSDF"]
        p.inputs["Subsurface Weight"].default_value = 0.1
        p.inputs["Subsurface Radius"].default_value = (0.002, 0.0015, 0.001)
        p.inputs["Subsurface Scale"].default_value = 1.0
        at = sm.node_tree.nodes.new("ShaderNodeAttribute")
        at.attribute_name = "isinim"
        sm.node_tree.links.new(at.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 0.0
        self.gIsikli = p.inputs["Emission Strength"]
        self.isikli = stl_ag(ISIKLI, yol(ISIKLI), sm, 40)
        self.parca = {ISIKLI: self.isikli}
        for k in PARCA[1:]:
            self.parca[k] = stl_ag(k, yol(k), pla(f"{ad} {k}", r[k], yakin))
        bk = mat_duz("duy", "#efeae0", 0.35)
        self.duy = [stl_ag(k, yol(k), bk) for k in ("soket", "bilezik", "bilezik2")]
        am = mat_duz("opal ampul", (0.9, 0.89, 0.86, 1), 0.3)
        ap = am.node_tree.nodes["Principled BSDF"]
        ap.inputs["Emission Color"].default_value = (*(LED ** 0.8), 1)
        ap.inputs["Emission Strength"].default_value = 0.0
        self.gAmpul = ap.inputs["Emission Strength"]
        self.ampul = stl_ag("ampul", yol("ampul"), am, 60)
        self.ampul.location.z = o["ampulZ"] * MM
        self.isinim(r[ISIKLI])
        self.kabuk_kur(r[ISIKLI])
        self.hepsi = [*self.parca.values(), self.ampul, self.kabuk, *self.duy]
        for q in self.hepsi:
            q.parent = self.kok
        self.kok.location = konum
        self.kok.rotation_euler.z = don

    def isinim(self, renk):
        """Köşe başına ışıma: ampulden gelen ışık × duvarın geçirgenliği × filament rengi"""
        me = self.isikli.data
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
        z0, ay = self.o["ampulZ"], TUR == "ay"
        S = [Vector((0, 0, z0 + z)) for z in AMPUL_Z]
        orta = S[2]
        E = np.zeros(n, np.float32)
        G = np.ones(n, np.float32)  # öndeki dilimin gölgesi
        for i in range(n):
            p, nr = Vector(co[i]), Vector(no[i])
            if nr.dot((p - orta).normalized()) <= 0.02:
                continue  # iç yüz: ampulün kendisi aydınlatır
            if ay:  # kraterin eğimi kalınlık ölçüsünü bozmasın: merkeze doğru
                m = p - Vector((0, 0, self.o["zc"]))
                nr = m.normalized()
            v = agac.ray_cast(p - nr * 0.05, -nr, 60)
            kal = v[3] if v[0] else 1.2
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
                    perde += not ay and bool(agac.ray_cast(q, y, d)[0])
            if say:
                G[i] = 1 - 0.5 * perde / say
            top /= len(S)
            # Kürede ışık iç yüzde döner, dağılım eşitlenir; koyu düzlüklerde duvar kalındır
            E[i] = (0.75 + 0.35 * top) * math.exp(-0.95 * max(0, kal - 1.1)) if ay else (0.34 + top) * math.exp(-0.62 * max(0, kal - 1.3))
        if not ay:
            dis = np.flatnonzero(E > 0)
            kd = KDTree(len(dis))
            for i in dis:
                kd.insert(co[i], int(i))
            kd.balance()
            for i in {int(k) for i in np.flatnonzero((G < 1) & (E > 0)) for _, k, _ in kd.find_range(co[i], 7)}:
                q = [(G[k], 1 - u / 7.01) for _, k, u in kd.find_range(co[i], 7)]
                E[i] *= sum(g * a for g, a in q) / sum(a for _, a in q)
            # Dipteki kilit bileziği kalındır: ışık orada aşağı doğru yumuşak söner
            kh = self.o["kaideH"]
            ust = [i for i in dis if kh + 25 < co[i][2] < kh + 33]
            kd = KDTree(len(ust))
            aci = lambda i: (co[i][0] / math.hypot(co[i][0], co[i][1]) * 40, co[i][1] / math.hypot(co[i][0], co[i][1]) * 40, 0)
            for i in ust:
                kd.insert(aci(i), int(i))
            kd.balance()
            for i in dis:
                if co[i][2] < kh + 26:
                    q = [E[i]] if self.ad in ("damla", "bal") else [E[k] for _, k, _ in kd.find_n(aci(i), 8)]
                    t = max(0, (co[i][2] - kh) / 26)
                    E[i] = sum(q) / len(q) * (0.22 + 0.78 * t * t * (3 - 2 * t))
        r = np.array(rgb(renk)[:3])
        c = np.ones((n, 4), np.float32)
        c[:, :3] = E[:, None] * (LED ** (0.8 if ay else 1) * r ** (1.2 if ay else 0.95))[None, :]
        a = me.attributes.new("isinim", "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", c.ravel())
        print("OLCU", self.ad, "isinim ort", float(E[E > 0].mean()), "en", float(E.max()))

    def kabuk_kur(self, renk):
        """Odayı aydınlatan kabuk: ışıklı parçanın dışbükey zarfı; kamerada görünmez, gölge atmaz"""
        bm = bmesh.new()
        V = self.isikli.data.vertices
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
        self.gIsikli.default_value = (1.2 if TUR == "ay" else 0.8) * g
        self.gAmpul.default_value = 26 * g
        self.gKabuk.default_value = (3.2 if TUR == "ay" else 1.5) * g
        self.kabuk.hide_render = g <= 0

    def gizle(self, evet):
        for q in self.hepsi:
            q.hide_render = evet


def yere(o, x, y, don=0.0):
    """Parçayı tablaya, en alt noktasıyla koyar"""
    o.rotation_euler = (0, 0, don)
    o.location = (x, y, -min(v.co.z for v in o.data.vertices))
    return o.location.z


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


def basucu(x=-0.20, duvar=(0.22, 0.225, 0.195, 1)):
    komodin()
    duvar_kur(duvar, 0.29)
    yatak(0.29)
    kitaplar(Vector((x, -0.02, 0)), 0.18, random.Random(5))


def gece_isigi(ay=1.0, dolgu=1.0, lambalar=()):
    isik_alan("mehtap", Vector((-1.7, -0.7, 1.5)), Vector((0.1, 0, 0.05)), 0.8, 7.0 * ay, (0.45, 0.62, 1.0))
    isik_alan("dolgu", Vector((0.7, -1.9, 1.1)), Vector((0, 0, 0.05)), 1.4, 3.2 * dolgu, (1.0, 0.72, 0.46))
    dunya("#33425f", 0.03)
    haric("mehtap", *[l.isikli for l in lambalar])


def haric(isik, *nesneler, durum="EXCLUDE"):
    """Işık bu nesnelere vurmaz (soğuk ışık yanan şapkayı morartmasın); INCLUDE: yalnız bunlara vurur"""
    k = bpy.data.collections.new("haric " + isik)
    for o in nesneler:
        k.objects.link(o)
    for c in k.collection_objects:
        c.light_linking.link_state = durum
    bpy.data.objects[isik].light_linking.receiver_collection = k


ARKA_KABLO = [(0, 0.05, 0.0034), (0, 0.09, 0.0032), (0.02, 0.15, 0.0032), (0.12, 0.19, 0.0032), (0.24, 0.205, 0.0032), (0.276, 0.205, -0.01), (0.28, 0.205, -0.3)]
UZUN_KABLO = [(0, 0.05, 0.0034), (0, 0.09, 0.0032), (0.05, 0.13, 0.0032), (0.16, 0.17, 0.0032), (0.9, 0.17, 0.0032)]
SICAK = (0.33, 0.245, 0.185, 1)  # akşam ışığında toprak tonu duvar
AD = {
    "alev": dict(kapak="mese", gunduz="damla", yanyana=("girdap", "bal", "mercan", "kor"), yakin="kor", ikinci="mercan", parcalar="mese", anim=("mese", "kor")),
    "ay": dict(kapak="siyah", gunduz="ceviz", yanyana=("bugday", "lotus", "halka", "mini"), yakin="lotus", ikinci="halka", parcalar="siyah", anim=("siyah", "lotus")),
}[TUR]


# ---------------------------------------------------------------- KARELER
def konsol(koyu, acik, cila=0.2, w=1.5):
    ah = mat_ahsap("konsol", koyu, acik, 0, derz=0, cila=cila)
    kutu("konsol", (w, 0.42, 0.03), Vector((0.05, 0.0, -0.015)), 0, ah, 0.004)
    kutu("konsolGovde", (w - 0.06, 0.38, 0.5), Vector((0.05, 0.0, -0.28)), 0, ah, 0.003)


def sahne_kapak():
    """Akşam, oturma odası: lamba yanar"""
    l = Lamba(AD["kapak"], don=math.radians(-6))
    l.isik(1)
    if TUR == "alev":
        konsol("#3a2416", "#8f5d38", 0.25, 2.4)
        duvar_kur((0.36, 0.235, 0.165, 1), 0.215)
        vazo_dal(Vector((-0.15, 0.08, 0)), 1.05, "#d8cbb4")
        kitaplar(Vector((0.175, 0.05, 0)), -0.1, random.Random(3))
        kablo(UZUN_KABLO)
        gece_isigi(2.2, 2.6, [l])
    else:
        basucu(-0.195, SICAK)
        kablo(ARKA_KABLO)
        gece_isigi(3.4, 4.0, [l])
    sc.view_settings.exposure = 0.1 if TUR == "alev" else 0.3
    m = Vector((0.01, 0, 0.142))
    bak(m + Vector((-0.12, -1.27, 0.22)), m, 112, 4.5, (0, -0.06, 0.2))


def sahne_gunduz():
    """Konsol üstünde, öğle ışığında, sönük"""
    l = Lamba(AD["gunduz"], don=math.radians(-10))
    l.isik(0)
    konsol("#8a6440", "#c39a6b")
    duvar_kur((0.56, 0.52, 0.46, 1), 0.215)
    vazo_dal(Vector((0.155, 0.08, 0)), 1.05, "#8f9b86")
    kitaplar(Vector((-0.175, 0.05, 0)), 0.08, random.Random(6))
    kablo(UZUN_KABLO)
    m = Vector((0.0, 0, 0.138))
    g = m + Vector((0.12, -1.26, 0.20))
    isiklandir(Vector((0, 0, 0.12)), (m - g), {"isik": 34, "gunes": 1.7, "dolgu": 0.3, "dunya": 0.28, "gunesYuk": 34, "gunesAci": 34})
    sc.view_settings.exposure = 0.0
    bak(g, m, 108, 7.1, (0, -0.06, 0.17))


def sahne_yanyana():
    """Dört hazır lamba, akşam, uzun konsolda"""
    a, b, c, d = AD["yanyana"]
    L = [Lamba(a, (-0.235, 0.02, 0), 0.15), Lamba(b, (-0.075, 0.16, 0)), Lamba(c, (0.105, 0.11, 0)), Lamba(d, (0.235, -0.05, 0), -0.12)]
    for l in L:
        l.isik(0.85)
    ah = mat_ahsap("ceviz", "#3a2416", "#8a5a36", 0, derz=0, cila=0.0)
    kutu("konsol", (3, 1.1, 0.03), Vector((0, -0.12, -0.015)), 0, ah, 0.004)
    kutu("govde", (2.96, 1.06, 0.5), Vector((0, -0.12, -0.28)), 0, ah, 0.003)
    duvar_kur((0.27, 0.30, 0.30, 1), 0.42)
    gece_isigi(3.0, 3.0, L)
    sc.view_settings.exposure = 0.2
    m = Vector((0.0, 0, 0.135))
    bak(m + Vector((0.0, -1.74, 0.42)), m, 104, 9, (0, 0.0, 0.14))


def sahne_yakin():
    """Alev: yarıktan çıkan ışık. Ay: kraterler ve küreyi kavrayan yaprak"""
    l = Lamba(AD["yakin"], don=math.radians(0 if TUR == "alev" else -25), yakin=0.3)
    l.isik(0.9)
    basucu()
    gece_isigi(1.6, 1.4, [l])
    isik_alan("yalayan", Vector((-0.5, -0.25, 0.45)), Vector((0, -0.05, 0.2)), 0.1, 0.8, (1.0, 0.82, 0.62))
    sc.view_settings.exposure = 0.0
    m = Vector((-0.008, -0.04, 0.15)) if TUR == "alev" else Vector((0.0, -0.05, 0.178))
    bak(m + Vector((-0.17, -0.62, 0.05)), m, 88, 7.1, (-0.02, -0.055, 0.15) if TUR == "alev" else (0.0, -0.07, 0.17))


def sahne_ikinci():
    """Çalışma masası, akşam"""
    l = Lamba(AD["ikinci"], don=math.radians(5))
    l.isik(1)
    ah = mat_ahsap("mese", "#4a3220", "#a37748", 0, derz=0, cila=0.25)
    kutu("masa", (2.4, 1.3, 0.03), Vector((0, -0.3, -0.015)), 0, ah, 0.004)
    duvar_kur((0.30, 0.33, 0.29, 1) if TUR == "alev" else (0.36, 0.30, 0.28, 1), 0.36)
    kupa(Vector((0.150, -0.03, 0)), math.radians(-25))
    bitki(Vector((-0.19, 0.17, 0)), 0.85, random.Random(4), "#e8e0d0")
    kutu("defter", (0.15, 0.21, 0.012), Vector((-0.16, -0.10, 0.006)), 0.28, mat_duz("defter", "#5d6b57", 0.7), 0.0015)
    cubuk("kalem", Vector((-0.185, -0.155, 0.0158)), Vector((-0.13, -0.04, 0.0158)), 0.0037, mat_duz("kalem", "#e0b23a", 0.45), 6)
    kablo([(0, 0.05, 0.0034), (0, 0.1, 0.0032), (0.06, 0.2, 0.0032), (0.3, 0.28, 0.0032), (0.9, 0.27, 0.0032)])
    gece_isigi(2.4, 3.4, [l])
    sc.view_settings.exposure = 0.2
    m = Vector((0.0, 0, 0.148))
    bak(m + Vector((0.12, -1.33, 0.26)), m, 106, 4.5, (0, -0.06, 0.2))


def sahne_parcalar():
    """Kutudan çıkanlar: basılan üç parça, takılı duy, ampul ve anahtarlı kablo"""
    l = Lamba(AD["parcalar"])
    l.isik(0)
    P = l.parca
    if TUR == "alev":
        yere(P["govde"], -0.125, 0.07, -0.3)
        yere(P["kaide"], 0.175, -0.07)
        z, boru, yer = yere(P["ayak"], 0.075, 0.12), "ayak", (0.075, 0.12)
    else:
        yere(P["ay"], -0.135, 0.05, -0.3)
        yere(P["ayak"], 0.045, 0.12, 0.2)
        z, boru, yer = yere(P["duy"], 0.165, -0.03), "duy", (0.165, -0.03)
    for q in l.duy:
        q.location = (*yer, z)
    R = Matrix.Rotation(math.radians(62), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "X")
    l.ampul.rotation_euler = R.to_euler()
    l.ampul.location = a = Vector((0.03, -0.115, 0.0185))
    # Ampulün vidalı dibi (basılmaz, önizlemede duyun içinde kalır)
    d = R @ Vector((0, 0, 1))
    cubuk("dip", a, a - d * 0.004, 0.0131, mat_duz("dip", "#efeae0", 0.4), 48)
    cubuk("vida", a - d * 0.004, a - d * 0.021, 0.0068, mat_metal("nikel", "#c9ccd1", 0.25), 48)
    zemin = mat_duvar("zemin", (0.52, 0.46, 0.38, 1))
    kutu("zemin", (8, 8, 0.02), Vector((0, 0, -0.01)), 0, zemin, 0)
    kutu("fon", (8, 0.02, 6), Vector((0, 2.2, 2.5)), 0, zemin, 0)
    x, y = yer
    kablo([(x, y, 0.03), (x, y, 0.008), (x + 0.02, y + 0.02, 0.0032), (0.27, y + 0.03, 0.0032), (0.315, 0.0 if TUR == "alev" else -0.05, 0.0032), (0.27, -0.165, 0.0032), (0.12, -0.2, 0.0032), (-0.03, -0.185, 0.0032), (-0.16, -0.17, 0.0032), (-0.27, -0.2, 0.0032), (-0.6, -0.12, 0.0032)],
          anahtar=((-0.095, -0.178, 0), math.radians(-7)))
    isik_alan("ana", Vector((-0.95, -0.75, 1.1)), Vector((0, 0, 0.06)), 0.5, 27, (1.0, 0.95, 0.87))
    isik_alan("kenar", Vector((0.8, 0.8, 0.9)), Vector((0, 0, 0.08)), 0.5, 10, (1.0, 0.84, 0.64))
    isik_alan("dolgu", Vector((1.0, -1.2, 0.7)), Vector((0, 0, 0.05)), 1.0, 7, SERIN)
    dunya("#ffffff", 0.18)
    sc.view_settings.exposure = 0.0
    m = Vector((0.01, -0.005, 0.085))
    bak(m + Vector((0.02, -1.32, 0.68)), m, 106, 11)


# ---------------------------------------------------------------- HAREKET
def yumusak(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def anim():
    """Parçalar sırayla iner, çevrilip kilitlenir, lamba yanar; sonunda ikinci tasarım. Kamera ağır döner (7 sn)."""
    N, DEG = 168, 124
    L = [Lamba(a) for a in AD["anim"]]
    basucu(duvar=SICAK)
    kablo(ARKA_KABLO)
    gece_isigi(3.0, 2.6, L)
    # Sönük lambayı bu ışık gösterir; lamba yandıkça çekilir
    isik_alan("sonuk", Vector((-1.7, -0.7, 1.5)), Vector((0, 0, 0.2)), 0.5, 1, (0.86, 0.90, 1.0))
    sc.view_settings.exposure = 0.2
    l = L[0]
    boru = l.parca["ayak" if TUR == "alev" else "duy"]
    yer0 = {q: q.location.z for q in l.hepsi}
    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        i = int(f >= DEG)
        # (grup, başlangıç karesi, yükseklik, kilit dönüşü)
        for grup, bas, yuk, don in (((boru, *l.duy), 6, 0.20, 40), ((l.ampul,), 24, 0.24, 300), ((l.isikli, l.kabuk), 44, 0.30, 0 if TUR == "ay" else 30)):
            t, t2 = yumusak((f - bas) / 20), yumusak((f - bas - 17) / 9)
            for q in grup:
                q.location.z = yer0[q] + yuk * (1 - t)
                q.rotation_euler.z = math.radians(-don) * (1 - t2)
        for j, x in enumerate(L):
            x.gizle(j != i)
        if not i and f < 44:
            l.isikli.hide_render = l.kabuk.hide_render = True
        if not i and f < 24:
            l.ampul.hide_render = True
        g = yumusak((f - 76) / 14) * (1 - yumusak((f - DEG + 9) / 8)) if not i else yumusak((f - DEG - 1) / 10)
        L[i].isik(g)
        if not i and f < 44:
            l.kabuk.hide_render = True
        bpy.data.objects["sonuk"].data.energy = 34 * (1 - g) ** 2
        a = math.radians(-14 + 26 * (f - 1) / (N - 1))
        m = Vector((0.015, 0, 0.155))
        bak(m + Vector((math.sin(a) * 1.4, -math.cos(a) * 1.4, 0.27)), m, 110, 5, (0, -0.06, 0.18))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if KIP == "anim":
    sc.render.use_persistent_data = True
    anim()
else:
    {"kapak": sahne_kapak, "gunduz": sahne_gunduz, "yanyana": sahne_yanyana, "yakin": sahne_yakin, "ikinci": sahne_ikinci, "parcalar": sahne_parcalar}[KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
