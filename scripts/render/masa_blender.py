# -*- coding: utf-8 -*-
"""Modüler masa istasyonu: ürün kareleri ve videosu (Blender 4.x, Cycles).

    blender -b -P scripts/render/masa_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../masa-sahne.py çıktısıdır: aracın bastığı parçaların ağları ve
markasız önizleme eşyaları (kulaklık, oyun kolu, telefon, tablet, kalem, anahtar).
Kip: "kapak" | "oyuncu" | "bos" | "isim" | "giris" | "tablet" | "parcalar" | "anim".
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
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import ortam as O  # noqa: E402
from ortam import cubuk, isik_alan, kitaplar, kupa, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402
from yilbasi_ortam import SERIN, bak, dunya, sc  # noqa: E402
from esya import doner, mat_kumas, vazo_dal, yuzey  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 128))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.render.resolution_x = sc.render.resolution_y = int(os.environ.get("ADJY_BOY", 1100))
D, H = 108 * MM, 15 * MM
YAN = {"kulaklik", "kol", "kolcift"}  # yan yatık basılır: katmanlar x boyunca


# ---------------------------------------------------------------- MALZEME
def pla(ad, renk, eksen="Z"):
    """Mat PLA; 0,2 mm katman izi baskı yönünde"""
    m = mat_duz(ad, renk, 0.5)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Specular IOR Level"].default_value = 0.42
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.bands_direction = eksen
    w.inputs["Scale"].default_value = math.pi / (10 * 0.0002)
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    bv = nt.nodes.new("ShaderNodeBevel")
    bv.samples = 4
    bv.inputs["Radius"].default_value = 0.0004
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.14
    b.inputs["Distance"].default_value = 0.00004
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(bv.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def boya(m, renk):
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = rgb(renk) if isinstance(renk, str) else renk


def stl(ad, dosya, mat):
    bpy.ops.wm.stl_import(filepath=os.path.join(KLASOR, dosya))
    o = bpy.context.selected_objects[0]
    o.name = ad
    o.scale = (MM, MM, MM)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.clear()
    o.data.materials.append(mat)
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(30))
    return o


def bos(ad, ust=None, konum=(0, 0, 0)):
    o = bpy.data.objects.new(ad, None)
    sc.collection.objects.link(o)
    o.location = konum
    o.parent = ust
    return o


ESYA_MAT = {}


def esya_mat(m):
    k = (m["renk"], m["puruz"], m["metal"], m["doku"])
    if k in ESYA_MAT:
        return ESYA_MAT[k]
    e = mat_duz("esya", m["renk"], m["puruz"], Metallic=1.0 if m["metal"] > 0.5 else 0.0)
    nt = e.node_tree
    p = nt.nodes["Principled BSDF"]
    if m["puruz"] == 0.9:  # yumuşak suni deri
        p.inputs["Roughness"].default_value = 0.62
        p.inputs["Sheen Weight"].default_value = 0.25
    if m["doku"]:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.join(KLASOR, m["doku"]))
        p.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1)
        p.inputs["Roughness"].default_value = 0.08
        nt.links.new(t.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = EKRAN_GUCU
    elif not m["metal"]:
        # Plastikte ince kum dokusu
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 2600
        tc = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = 0.12
        b.inputs["Distance"].default_value = 0.0001
        nt.links.new(n.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    ESYA_MAT[k] = e
    return e


EKRAN_GUCU = 0.9


def esya(ad, ust, konum):
    """Önizleme eşyası, modül yerelinde; tek boş nesneye bağlı"""
    with open(os.path.join(KLASOR, f"esya-{ad}.json"), encoding="utf-8") as f:
        l = json.load(f)
    kok = bos("esya-" + ad, ust, konum)
    for m in l:
        k, u = m["kose"], m["ucgen"]
        me = bpy.data.meshes.new("esya")
        me.from_pydata([(k[i] * MM, k[i + 1] * MM, k[i + 2] * MM) for i in range(0, len(k), 3)], [], [u[i:i + 3] for i in range(0, len(u), 3)])
        if m["uv"]:
            uv = me.uv_layers.new()
            for d in me.loops:
                uv.data[d.index].uv = (m["uv"][2 * d.vertex_index], m["uv"][2 * d.vertex_index + 1])
        else:
            bm = bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-6)
            bm.to_mesh(me)
            bm.free()
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(38))
        me.materials.append(esya_mat(m))
        o = bpy.data.objects.new("esya", me)
        sc.collection.objects.link(o)
        o.parent = kok
    return kok


class Istasyon:
    """Bir kurulum: parçalar yerinde; kok ile taşınır ve döner"""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, renk=None, esyali=True):
        with open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8") as f:
            self.b = b = json.load(f)
        r = {**b["renk"], **(renk or {})}
        self.mt = pla("taban", r["taban"])
        self.mm = {e: pla("modul" + e, r["modul"], e) for e in "XZ"}
        self.mv = {e: pla("vurgu" + e, r["vurgu"], e) for e in "YZ"}
        self.mi = pla("isimlik", r["taban"], "Y")
        self.kok = bos(ad)
        self.taban = [stl("taban", f"{ad}-taban-{i}.stl", self.mt) for i in range(b["taban"])]
        self.modul, self.vurgu, self.esya = [], [], []
        for i, m in enumerate(b["liste"]):
            yer = (b["xs"][i] * MM, 0, H)
            o = stl("modul", f"{ad}-modul-{i}.stl", self.mm["X" if m in YAN else "Z"])
            o.location = yer
            self.modul.append(o)
            v = None
            if b["vurgu"][i]:
                v = stl("vurgu", f"{ad}-vurgu-{i}.stl", self.mv["Z"])
                v.location = yer
            self.vurgu.append(v)
            self.esya.append(esya(m, self.kok, yer) if esyali else None)
        self.isim = [stl("isimlik", f"{ad}-isimlik.stl", self.mi), stl("harf", f"{ad}-harf.stl", self.mv["Y"])] if b["isimW"] else []
        for o in [*self.taban, *self.modul, *[v for v in self.vurgu if v], *self.isim]:
            o.parent = self.kok
        # kok: tabanın ortası döndürme merkezi
        for o in self.kok.children:
            o.location.y -= D / 2
        self.kok.location = konum
        self.kok.rotation_euler.z = don

    def renkler(self, r):
        boya(self.mt, r[0])
        boya(self.mi, r[0])
        for m in self.mm.values():
            boya(m, r[1])
        for m in self.mv.values():
            boya(m, r[2])


# ---------------------------------------------------------------- EŞYA VE ODA
def masa(renk=("#5b3c22", "#a9783f"), w=2.6, d=1.5, y=-0.32, derz=0.0, cila=0.3):
    return kutu("masa", (w, d, 0.034), Vector((0, y, -0.017)), 0, mat_ahsap("masa", renk[0], renk[1], 0, derz=derz, cila=cila), 0.004)


def duvar(renk, y):
    kutu("duvar", (7, 0.1, 4), Vector((0, y + 0.05, 1.0)), 0, mat_duvar("duvar", renk), 0)


def tablo(x, y, z, w, h, renkler=("#c9714d", "#e3c79a", "#41584b"), cita="#7a5230"):
    """Duvarda çerçeveli soyut baskı: üç yuvarlak form"""
    ah = mat_ahsap("cita", "#4a2f1c", cita, 0, derz=0, cila=0.2)
    c = 0.014
    for b, k in (((w, 0.02, c), (0, h / 2)), ((w, 0.02, c), (0, -h / 2)), ((c, 0.02, h + c), (-w / 2, 0)), ((c, 0.02, h + c), (w / 2, 0))):
        kutu("cita", b, Vector((x + k[0], y - 0.01, z + k[1])), 0, ah, 0.0015)
    kutu("kagit", (w, 0.004, h), Vector((x, y - 0.004, z)), 0, mat_duz("kagit", "#efe8da", 0.9), 0)
    for i, (dx, dz, r) in enumerate(((-0.12, 0.12, 0.2), (0.14, -0.06, 0.27), (-0.1, -0.24, 0.16))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=r * w, depth=0.001, location=(x + dx * w, y - 0.0066 - i * 0.0006, z + dz * h), rotation=(math.pi / 2, 0, 0))
        bpy.context.active_object.data.materials.append(mat_duz("form", renkler[i], 0.9))


def klavye(x, y, z, don, isik=None, renk="#1b1c1f", tus="#26282c"):
    """Markasız mekanik klavye; isik: tuş aralarından sızan ışık rengi"""
    kok = bos("klavye", None, (x, y, z))
    kok.rotation_euler = (math.radians(3), 0, don)
    p = [kutu("klavyeGovde", (0.33, 0.125, 0.018), Vector((0, 0, 0.009)), 0, mat_duz("kg", renk, 0.45), 0.004)]
    if isik:
        m = mat_duz("ki", "#000000", 0.5)
        q = m.node_tree.nodes["Principled BSDF"]
        q.inputs["Emission Color"].default_value = rgb(isik)
        q.inputs["Emission Strength"].default_value = 5
        p.append(kutu("klavyeIsik", (0.312, 0.106, 0.001), Vector((0, 0, 0.0185)), 0, m, 0))
    mt = mat_duz("tus", tus, 0.5)
    a = 0.0194
    for s in range(5):
        dx = -0.156
        genis = {0: [1] * 14 + [2], 1: [1.5] + [1] * 13 + [1.5], 2: [1.75] + [1] * 12 + [2.25], 3: [2.25] + [1] * 11 + [2.75], 4: [1.25, 1.25, 1.25, 6, 1.25, 1.25, 1.25, 1.25, 1.25]}[s]
        top = sum(genis)
        for g in genis:
            w = g * 0.312 / top
            o = kutu("tus", (w - 0.0022, a - 0.0022, 0.0085), Vector((dx + w / 2, 0.0415 - s * 0.0207, 0.0235)), 0, mt, 0.0016)
            p.append(o)
            dx += w
    for o in p:
        o.parent = kok


def fare(x, y, z, don, renk="#1b1c1f"):
    m = mat_duz("fare", renk, 0.42)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1, location=(x, y, z))
    o = bpy.context.active_object
    for v in o.data.vertices:
        v.co.z = max(0.0, v.co.z) ** 0.8 if v.co.z > 0 else 0
        v.co.x = math.copysign(abs(v.co.x) ** 0.85, v.co.x)
    o.scale = (0.031, 0.058, 0.036)
    o.rotation_euler.z = don
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.materials.append(m)
    silindir("teker", 0.007, 0.006, Vector((x, y, z)), mat_duz("teker", "#3a3c40", 0.6)).matrix_world = Matrix.Translation((x - math.sin(don) * 0.02, y + math.cos(don) * 0.02, z + 0.0285)) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "Y")


def monitor(x, y, w=0.62, h=0.36, z=0.13, don=0.0, renkler=("#1b2a6b", "#8a2f8f", "#e0694a"), guc=1.1):
    kok = bos("monitor", None, (x, y, 0))
    kok.rotation_euler.z = don
    koyu = mat_duz("kasa", "#141517", 0.4)
    l = [kutu("mk", (w, 0.028, h), Vector((0, 0.016, z + h / 2)), 0, koyu, 0.004), kutu("ayak", (0.05, 0.02, z + 0.12), Vector((0, 0.05, (z + 0.12) / 2)), 0, koyu, 0.004), kutu("ayakTaban", (0.24, 0.17, 0.01), Vector((0, 0.05, 0.005)), 0, koyu, 0.004)]
    m = mat_duz("ekran", "#050506", 0.25)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ay = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], ay.inputs[0])
    dal = nt.nodes.new("ShaderNodeTexNoise")
    dal.inputs["Scale"].default_value = 1.6
    nt.links.new(tc.outputs["Generated"], dal.inputs["Vector"])
    top = nt.nodes.new("ShaderNodeMath")
    top.operation = "MULTIPLY_ADD"
    top.inputs[1].default_value = 0.9
    nt.links.new(dal.outputs["Fac"], top.inputs[0])
    nt.links.new(ay.outputs["Z"], top.inputs[2])
    r = nt.nodes.new("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.35, rgb(renkler[2])
    e[1].position, e[1].color = 1.1 if False else 1.0, rgb(renkler[0])
    q = e.new(0.68)
    q.color = rgb(renkler[1])
    nt.links.new(top.outputs[0], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = guc
    l.append(kutu("ekran", (w - 0.012, 0.001, h - 0.016), Vector((0, 0.0012, z + h / 2 + 0.002)), 0, m, 0))
    for o in l:
        o.parent = kok


def kagit_defter(x, y, don, kapak="#3b4f45"):
    """Açık defter: iki bombeli sayfa ve üstünde kalem"""
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(don, 4, "Z")
    kutu("kapak", (0.302, 0.212, 0.003), Vector((x, y, 0.0015)), don, mat_duz("kapak", kapak, 0.7), 0.001)
    ky = mat_duz("sayfa", "#f1ebdd", 0.85)
    for s in (-1, 1):
        yuzey("sayfa", 40, 4, lambda u, v, s=s: M @ Vector((s * 0.148 * u, (v - 0.5) * 0.204, 0.0035 + 0.0085 * math.sin(math.pi * min(1, u * 1.05) ** 0.55) * (1 - 0.55 * u))), ky)
    cz = mat_duz("cizgi", "#7b7f86", 0.9)
    r = random.Random(4)
    for i in range(9):  # el yazısı satırları
        b = r.uniform(0.05, 0.1)
        kutu("satir", (b, 0.0009, 0.0002), M @ Vector((-0.125 + b / 2, 0.075 - i * 0.016, 0.0116)), don, cz, 0)
    a = M @ Vector((0.03, -0.06, 0.0125))
    c = M @ Vector((0.115, 0.045, 0.0105))
    cubuk("kalem", a, c, 0.0042, mat_duz("kalem", "#2a3a58", 0.35))
    cubuk("uc", a, a + (a - c).normalized() * 0.012, 0.0018, mat_metal("uc", "#c9a25a", 0.3))


def gun_isigi(hedef, guc=42, gunes=2.3, yuk=30, aci=30, dolgu=0.25, hdr=0.32):
    O.isiklandir(Vector(hedef), Vector((0.12, 1, 0)), {"isik": guc, "gunes": gunes, "gunesYuk": yuk, "gunesAci": aci, "dolgu": dolgu, "dunya": hdr})


# ---------------------------------------------------------------- SAHNELER
def oda_calisma():
    masa()
    duvar((0.62, 0.57, 0.48, 1), 0.36)
    tablo(0.13, 0.355, 0.40, 0.30, 0.38)
    vazo_dal(Vector((-0.245, 0.17, 0)), 1.0, "#d8cdb9")
    kitaplar(Vector((0.265, 0.15, 0)), 0.12, random.Random(3))
    kupa(Vector((0.235, -0.115, 0)), math.radians(-35))


def sahne_kapak():
    Istasyon("calisma", don=math.radians(-9))
    oda_calisma()
    kagit_defter(-0.13, -0.27, math.radians(9))
    gun_isigi((0, 0, 0.08))
    sc.view_settings.exposure = -0.1
    m = Vector((0.0, 0, 0.115))
    bak(m + Vector((-0.2, -1.22, 0.42)), m, 88, 6.3, (0, -0.05, 0.1))


def sahne_oyuncu():
    Istasyon("oyuncu", (0.06, 0, 0), don=math.radians(-12))
    masa(("#17120e", "#3a2c20"), cila=0.35)
    kutu("altlik", (0.86, 0.36, 0.003), Vector((-0.12, -0.275, 0.0015)), 0, mat_kumas("altlik", "#1b1d24", 3000, 0.4), 0.0012)
    duvar((0.20, 0.20, 0.235, 1), 0.34)
    monitor(-0.40, 0.17, don=math.radians(10))
    klavye(-0.17, -0.235, 0.003, math.radians(4), "#6a4dff")
    fare(0.13, -0.215, 0.003, math.radians(-8))
    kitaplar(Vector((0.31, 0.16, 0)), -0.2, random.Random(12))
    # Masanın arkasından duvarı yalayan ışık şeridi
    for x, r in ((-0.35, (0.34, 0.16, 1.0)), (0.1, (0.62, 0.14, 0.9)), (0.5, (0.05, 0.55, 0.8))):
        isik_alan("serit", Vector((x, 0.27, 0.02)), Vector((x, 0.345, 0.5)), 0.12, 2.6, r)
    isik_alan("lamba", Vector((0.62, -0.55, 0.85)), Vector((0.05, 0, 0.1)), 0.22, 9.5, (1.0, 0.72, 0.46))
    isik_alan("on", Vector((-0.8, -0.95, 0.75)), Vector((0, 0, 0.1)), 0.8, 7.0, (0.78, 0.82, 1.0))
    dunya("#2a2f48", 0.12)
    sc.view_settings.exposure = 0.25
    m = Vector((0.035, 0, 0.11))
    bak(m + Vector((-0.12, -1.18, 0.36)), m, 94, 5.0, (0.06, -0.05, 0.1))


def sahne_bos():
    Istasyon("calisma", (-0.06, -0.045, 0), math.radians(-14), esyali=False)
    Istasyon("tablet", (0.135, 0.135, 0), math.radians(-24), esyali=False)
    z = mat_duvar("zemin", (0.56, 0.49, 0.40, 1))
    yuzey("fon", 2, 60, lambda u, v: Vector(((u - 0.5) * 9, -2.4 + v * 5 if v < 0.62 else 0.7 + min(1, (v - 0.62) / 0.12) * 0.45 * math.sin(math.pi / 2 * min(1, (v - 0.62) / 0.12)), 0 if v < 0.62 else 0.45 * (1 - math.cos(math.pi / 2 * min(1, (v - 0.62) / 0.12))) + max(0, v - 0.74) * 14)), z)
    gun_isigi((0, 0.05, 0.08), 40, 1.6, 36, 24, 0.35, 0.4)
    sc.view_settings.exposure = -0.3
    m = Vector((0.015, 0.02, 0.098))
    bak(m + Vector((-0.12, -1.35, 0.56)), m, 104, 11, (0, 0, 0.08))


def sahne_isim():
    Istasyon("tam", don=math.radians(-20))
    oda_calisma()
    gun_isigi((0, 0, 0.05), 40, 2.0, 34, 34, 0.35)
    sc.view_settings.exposure = 0.0
    m = Vector((-0.012, -0.045, 0.041))
    bak(m + Vector((-0.15, -0.50, 0.15)), m, 128, 13, (-0.018, -0.052, 0.012))


def sahne_giris():
    Istasyon("giris", (0.0, 0, 0), math.radians(-12))
    masa(("#2c1a10", "#7a4d2e"), d=0.5, y=0.02, cila=0.4)
    duvar((0.46, 0.33, 0.24, 1), 0.27)
    # Yuvarlak ayna: duvarda, pirinç çerçeve
    pr = mat_metal("pirinc", "#b98d45", 0.28)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.16, minor_radius=0.0055, major_segments=160, minor_segments=16, location=(0.055, 0.258, 0.245), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.active_object
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.materials.append(pr)
    bpy.ops.mesh.primitive_cylinder_add(vertices=160, radius=0.16, depth=0.004, location=(0.055, 0.264, 0.245), rotation=(math.pi / 2, 0, 0))
    bpy.context.active_object.data.materials.append(mat_metal("ayna", "#dfe3e4", 0.03))
    kutu("karsiDuvar", (6, 0.05, 4), Vector((0, -2.9, 1)), 0, mat_duvar("karsi", (0.55, 0.47, 0.38, 1)), 0)
    vazo_dal(Vector((-0.165, 0.13, 0)), 1.05, "#efe6d6", "#7d7a4e")
    # Zarflar ve atkı
    for i, (r, a) in enumerate((("#efe7d6", 0.3), ("#d8c4a4", 0.12))):
        kutu("zarf", (0.17, 0.115, 0.0015), Vector((0.175 + i * 0.006, -0.085 + i * 0.012, 0.001 + i * 0.0016)), a, mat_duz("zarf", r, 0.85), 0.0004)
    kitaplar(Vector((0.21, 0.13, 0)), 0.1, random.Random(21))
    isik_alan("pencere", Vector((-1.2, -0.85, 0.95)), Vector((0, 0, 0.05)), 0.55, 24, (1.0, 0.93, 0.84))
    isik_alan("abajur", Vector((0.75, -0.25, 0.75)), Vector((0.02, 0.05, 0.05)), 0.25, 9, (1.0, 0.72, 0.44))
    O.dunya_isigi(0.28, 1.2)
    sc.view_settings.exposure = 0.05
    m = Vector((0.005, 0, 0.092))
    bak(m + Vector((-0.12, -0.98, 0.42)), m, 102, 7.1, (0, -0.04, 0.05))


def sahne_tablet():
    Istasyon("tablet", (0.0, 0, 0), math.radians(-10))
    # Tezgâh: açık renk taş; arkada el yapımı karo
    t = mat_duz("tas", "#d9d3c7", 0.28)
    nt = t.node_tree
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 3.2
    n.inputs["Detail"].default_value = 10
    n.inputs["Distortion"].default_value = 2.2
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.36, rgb("#c3bbad")
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.62, rgb("#e2dcd1")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    nt.links.new(geo.outputs["Position"], n.inputs["Vector"])
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    kutu("tezgah", (2.6, 1.0, 0.03), Vector((0, -0.12, -0.015)), 0, t, 0.004)
    kutu("derz", (2.4, 0.02, 1.2), Vector((0, 0.345, 0.55)), 0, mat_duz("derz", "#cfc6b4", 0.9), 0)
    km = [mat_duz(f"karo{i}", c, 0.16) for i, c in enumerate(("#8fa695", "#86a08d", "#99ad9c", "#7f9886"))]
    rk = random.Random(5)
    a = 0.1
    for i in range(-7, 8):
        for j in range(0, 8):
            o = kutu("karo", (a - 0.003, 0.009, a - 0.003), Vector((i * a, 0.332, 0.052 + j * a)), 0, rk.choice(km), 0.0022)
            o.rotation_euler = (rk.uniform(-0.012, 0.012), 0, rk.uniform(-0.012, 0.012))
    # Kesme tahtası, limonlar, yağ şişesi
    kt = mat_ahsap("tahta", "#6b4425", "#b8854c", math.pi / 2, derz=0, cila=0.15)
    o = kutu("tahta", (0.23, 0.018, 0.34), Vector((0.225, 0.292, 0.166)), 0, kt, 0.006)
    o.rotation_euler.x = math.radians(-9)
    sar = mat_duz("limon", "#e8bf2f", 0.42, **{"Subsurface Weight": 0.15})
    dn = [(0.0, 0.0), (0.028, 0.0), (0.045, 0.008), (0.07, 0.034), (0.078, 0.052), (0.075, 0.052), (0.067, 0.036), (0.042, 0.012), (0.0, 0.008)]
    ince = [(a_[0] + (b_[0] - a_[0]) * q / 8, a_[1] + (b_[1] - a_[1]) * q / 8) for a_, b_ in zip(dn, dn[1:]) for q in range(8)] + [dn[-1]]
    doner("kase", ince, Vector((0.235, 0.03, 0)), mat_duz("kaseS", "#efe8dc", 0.3))
    for x, y, z, d in ((0.215, 0.015, 0.042, 0.4), (0.262, 0.03, 0.043, 1.9), (0.232, 0.062, 0.044, 2.7), (0.238, 0.034, 0.078, 1.1)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=0.026, location=(x, y, z))
        l = bpy.context.active_object
        for v in l.data.vertices:
            q = v.co.z / 0.026
            v.co.z *= 1.22 + 0.18 * abs(q) ** 9
        l.rotation_euler = (1.35, 0.3, d)
        for pg in l.data.polygons:
            pg.use_smooth = True
        l.data.materials.append(sar)
    vazo_dal(Vector((-0.225, 0.17, 0)), 0.85, "#6f8374", "#5b7a4f")
    gun_isigi((0, 0, 0.1), 40, 2.0, 32, 32, 0.3, 0.34)
    sc.view_settings.exposure = -0.1
    m = Vector((0.0, 0, 0.124))
    bak(m + Vector((-0.16, -1.15, 0.40)), m, 90, 6.3, (0, -0.03, 0.1))


def sahne_parcalar():
    """Kutudan çıkanlar: iki parçalı taban, üç modül, yastık ve halka"""
    a = Istasyon("calisma", (0, 0, 0), 0, esyali=False)
    t0, t1 = a.taban
    t0.location += Vector((-0.024, -0.05, 0))
    t1.location += Vector((0.018, -0.05, 0))
    xs = [x * MM for x in a.b["xs"]]
    for i, (o, dx, d) in enumerate(zip(a.modul, (-0.012, -0.004, 0.02), (8, 0, -10))):
        o.location = Vector((xs[i] + dx, 0.05, 0.008))
        o.rotation_euler.z = math.radians(d)
    y, _, h = a.vurgu
    # Yastık ve halka masada, kendi alt yüzlerinde
    y.location = Vector((-0.045, -0.2, -0.2135))
    y.rotation_euler.z = math.radians(0)
    h.location = Vector((0.06, -0.165 - 0.064, -0.081))
    z = mat_ahsap("zemin", "#5b3c22", "#a9783f", 0, derz=0, cila=0.25)
    kutu("zemin", (5, 5, 0.02), Vector((0, 0, -0.01)), 0, z, 0)
    duvar((0.62, 0.57, 0.48, 1), 1.1)
    gun_isigi((0, 0, 0.05), 40, 1.7, 40, 24, 0.35, 0.36)
    sc.view_settings.exposure = -0.1
    m = Vector((0.0, -0.028, 0.068))
    bak(m + Vector((-0.1, -1.05, 0.74)), m, 98, 11, (0, -0.03, 0.03))


# ---------------------------------------------------------------- HAREKET
def yum(t):
    t = min(1, max(0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


def ara(f, a, b):
    return yum((f - a) / (b - a))


def kar(a, b, t):
    a, b = rgb(a), rgb(b)
    return tuple(p + (q - p) * t for p, q in zip(a, b))


N = 176
SEMA = [("#e6d9bb", "#a3bb8e", "#c45a3a"), ("#23345a", "#c9ccd0", "#e0b23a"), ("#efe9dc", "#c45a3a", "#23345a")]


def anim():
    """Modüller sırayla kızağa girer, telefon ile kalemlik yer değiştirirken renkler
    değişir, eşyalar yerleşir (7,3 sn)."""
    a = Istasyon("calisma")
    oda_calisma()
    gun_isigi((0, 0, 0.08))
    sc.view_settings.exposure = -0.1
    ev = [o.location.copy() for o in a.modul]
    x1, x2 = ev[1].x, ev[2].x
    evE = [o.location.copy() for o in a.esya]
    giris = [(4, 26), (15, 37), (26, 48)]
    a.vurguEv = a.vurgu[0].location.copy()

    def kizakYolu(t):
        """t 0 → havada, arkada; 0,55 → kanalın ağzında; 1 → yerinde"""
        if t < 0.55:
            u = yum(t / 0.55)
            return Vector((0, 0.115 + 0.05 * (1 - u), 0.17 * (1 - u)))
        return Vector((0, 0.115 * (1 - yum((t - 0.55) / 0.45)), 0))

    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        # 1) modüller kızağa girer
        kay = []
        for (s, e), o in zip(giris, a.modul):
            t = min(1, max(0, (f - s) / (e - s)))
            kay.append(kizakYolu(t))
            o.hide_render = f < s
        # 2) telefon ve kalemlik geri çekilir, yer değiştirir, girer
        geri = ara(f, 66, 76) * (1 - ara(f, 88, 99))
        dg = ara(f, 74, 90)
        yay = math.sin(math.pi * dg)
        p1 = Vector((x1 + (x2 - x1) * dg, 0, 0)) - Vector((x1, 0, 0)) + Vector((0, 0.118 * geri + 0.06 * yay, 0.0))
        p2 = Vector((x2 + (x1 - x2) * dg, 0, 0)) - Vector((x2, 0, 0)) + Vector((0, 0.118 * geri + 0.02 * yay, 0.155 * yay))
        ek = [kay[0], kay[1] + p1, kay[2] + p2]
        for o, k, e in zip(a.modul, ek, ev):
            o.location = e + k
        # Yastık yandan rayına, halka üstten yerine
        y, h = a.vurgu[0], a.vurgu[2]
        ty, th = ara(f, 34, 50), ara(f, 46, 58)
        y.location = a.vurguEv + Vector((-0.075 * (1 - ty), 0, 0))
        y.hide_render = f < 34
        h.location = ev[2] + ek[2] + Vector((0, 0, 0.09 * (1 - th)))
        h.hide_render = f < 46
        # 3) renkler
        t1, t2 = ara(f, 68, 88), ara(f, 98, 112)
        a.renkler([kar(SEMA[1][i], SEMA[2][i], t2) if f > 96 else kar(SEMA[0][i], SEMA[1][i], t1) for i in range(3)])
        # 4) eşyalar yerleşir
        for i, (s, e, k) in enumerate(((108, 126, Vector((0, 0, 0.16))), (116, 132, Vector((0, -0.02, 0.17))), (122, 138, Vector((0, 0, 0.2))))):
            t = ara(f, s, e)
            yer = evE[i] + (Vector((x2 - x1, 0, 0)) if i == 1 else Vector((x1 - x2, 0, 0)) if i == 2 else Vector((0, 0, 0)))
            a.esya[i].location = yer + k * (1 - t)
            for o in a.esya[i].children:
                o.hide_render = f < s
        w = math.radians(-13 + 17 * yum((f - 1) / (N - 1)))
        m = Vector((0.0, 0, 0.128))
        bak(m + Vector((math.sin(w) * 1.24, -math.cos(w) * 1.24, 0.44)), m, 88, 7, (0, -0.05, 0.1))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if KIP == "anim":
    sc.render.use_persistent_data = True
    anim()
else:
    globals()["sahne_" + KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
