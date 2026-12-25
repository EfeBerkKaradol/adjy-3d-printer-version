# -*- coding: utf-8 -*-
"""Desenli sarkıt abajur: ürün kareleri ve videosu (Blender 4.x, Cycles).

    blender -b -P scripts/render/desenli_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../desenli-sahne.py çıktısıdır: aracın bastığı abajur ağı, köşe normalleri
ve duvar kalınlığı. Yanan abajurun dışa verdiği ışık o kalınlıktan ve ampule uzaklıktan
hesaplanır; kafesin gölgesini duvara gerçek nokta ışık düşürür.

Kip: masa | gunduz | uclu | golge | yakin | kose | onlu | anim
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
from mathutils import Euler, Matrix, Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from ortam import cubuk, isik_alan, kitaplar, kupa, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402
from yilbasi_ortam import sc  # noqa: E402
from esya import doner, mat_kumas, vazo_dal, yastik, yuzey  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
BOY = int(os.environ.get("ADJY_BOY", 1100))
MM = 0.001
rnd = random.Random(4)

sc.render.engine = "CYCLES"
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "OPTIX"
pr.get_devices()
for d in pr.devices:
    d.use = d.type != "CPU"
sc.cycles.device = "GPU"
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 192))
sc.cycles.use_denoising = True
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.cycles.sample_clamp_indirect = 8
sc.cycles.max_bounces = 10
sc.cycles.diffuse_bounces = 6
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.resolution_x = sc.render.resolution_y = BOY
sc.render.image_settings.file_format = "PNG"
SICAK = (1.0, 0.70, 0.38)


# ---------------------------------------------------------------- ABAJUR
def ag_kur(ad, pos, nor, mat, kal=None, olcek=MM):
    """Üçgen çorbası → kaynaklı ağ, aracın köşe normalleriyle; "yan" özniteliği dışa verilen ışık"""
    p = pos.reshape(-1, 3)
    _, ilk, ters = np.unique(np.round(p * 500).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    ters = ters.ravel()
    v = p[ilk] * olcek
    m = bpy.data.meshes.new(ad)
    m.vertices.add(len(v))
    m.vertices.foreach_set("co", v.astype(np.float32).ravel())
    n = len(ters)
    m.loops.add(n)
    m.loops.foreach_set("vertex_index", ters.astype(np.int32))
    m.polygons.add(n // 3)
    m.polygons.foreach_set("loop_start", np.arange(0, n, 3, dtype=np.int32))
    m.update()
    m.polygons.foreach_set("use_smooth", np.ones(n // 3, dtype=bool))
    m.normals_split_custom_set(nor.reshape(-1, 3).tolist())
    if kal is not None:
        d = p - np.array([0, 0, -62], np.float32)
        u = np.linalg.norm(d, axis=1)
        dik = np.einsum("ij,ij->i", d / u[:, None], nor.reshape(-1, 3))
        yum = np.clip((dik + 0.12) / 0.22, 0, 1)
        yan = np.exp(-np.maximum(0, np.minimum(kal, 5) - 1.2) / 2.6) * yum * yum * (3 - 2 * yum) * (0.3 + 0.7 * np.clip(dik, 0, 1)) * 130 / (u + 25)
        a = m.attributes.new("yan", "FLOAT", "CORNER")
        a.data.foreach_set("value", yan.astype(np.float32))
    m.materials.append(mat)
    o = bpy.data.objects.new(ad, m)
    sc.collection.objects.link(o)
    return o


def mat_abajur(ad, renk, yakin=False):
    """PLA; yanınca "yan" × güç kadar sıcak ışık verir. Döner: (malzeme, güç girişi)"""
    m = mat_duz(ad, renk, 0.5)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Specular IOR Level"].default_value = 0.4
    r = rgb(renk)
    p.inputs["Emission Color"].default_value = (*[(r[i] ** 1.15) * SICAK[i] for i in range(3)], 1)
    a = nt.nodes.new("ShaderNodeAttribute")
    a.attribute_name = "yan"
    c = nt.nodes.new("ShaderNodeMath")
    c.operation = "MULTIPLY"
    c.inputs[1].default_value = 0.0
    nt.links.new(a.outputs["Fac"], c.inputs[0])
    nt.links.new(c.outputs[0], p.inputs["Emission Strength"])
    if yakin:  # 0,2 mm katman
        tc = nt.nodes.new("ShaderNodeTexCoord")
        w = nt.nodes.new("ShaderNodeTexWave")
        w.bands_direction = "Z"
        w.inputs["Scale"].default_value = math.pi / (10 * 0.0002)
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = 0.22
        b.inputs["Distance"].default_value = 0.00004
        nt.links.new(w.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m, c.inputs[1]


class Lamba:
    """Bir hazır abajur: duy, ampul, kablo ve ışığıyla. konum: duy bileziği (m)"""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, renk=None, kablo=None, yakin=False, sade=False):
        with open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8") as f:
            self.J = J = json.load(f)
        Z = np.load(os.path.join(KLASOR, ad + ".npz"))
        self.boy, self.cap = J["boy"] * MM, J["cap"] * MM
        self.konum = Vector(konum)
        mat, self.guc = mat_abajur("abajur-" + ad, renk or J["renk"], yakin)
        self.abajur = ag_kur("abajur-" + ad, Z["abajur_pos"], Z["abajur_nor"], mat, Z["abajur_kal"])
        self.abajur.location = self.konum
        self.abajur.rotation_euler.z = don
        self.parca = [self.abajur]
        if sade:
            return
        beyaz = mat_duz("duy", "#ece7dc", 0.35)
        for i in (0, 1):
            self.ekle(ag_kur(f"duy{i}", Z[f"duy{i}_pos"], Z[f"duy{i}_nor"], beyaz))
        self.ekle(ag_kur("taban", Z["taban_pos"], Z["taban_nor"], mat_duz("taban", "#e8e4da", 0.35)))
        cam = mat_duz("cam", "#fbf5e8", 0.25)
        self.cam = cam.node_tree.nodes["Principled BSDF"].inputs
        self.cam["Emission Color"].default_value = rgb("#ffcf94")
        self.ampul = ag_kur("ampul", Z["ampul_pos"], Z["ampul_nor"], cam)
        self.ampul.visible_shadow = self.ampul.visible_diffuse = False  # ışığı nokta verir
        self.ekle(self.ampul)
        k = silindir("kablo", 0.0031, 2.2, self.konum + Vector((0, 0, J["kabloZ"] * MM - 0.004)), mat_duz("kablo", kablo or J["kablo"], 0.7), kose=20)
        self.parca.append(k)
        nl = bpy.data.lights.new("nokta", "POINT")
        nl.color = SICAK[0], SICAK[1] * 1.06, SICAK[2] * 1.2
        nl.energy = 0
        nl.shadow_soft_size = 0.012
        self.nokta = bpy.data.objects.new("nokta", nl)
        sc.collection.objects.link(self.nokta)
        self.nokta.location = self.konum + Vector((0, 0, -0.062))
        self.parca.append(self.nokta)

    def ekle(self, o):
        o.location = self.konum
        self.parca.append(o)

    def yak(self, watt=2.0, gorunur=2.2):
        self.nokta.data.energy = watt
        self.guc.default_value = gorunur
        self.cam["Emission Strength"].default_value = 9 if watt else 0

    @property
    def alt(self):
        return self.konum.z + 0.005 - self.boy


# ---------------------------------------------------------------- SAHNE
dunya = bpy.data.worlds.new("dunya")
sc.world = dunya
dunya.use_nodes = True


def ortam_isigi(renk, guc):
    a = dunya.node_tree.nodes["Background"].inputs
    a[0].default_value, a[1].default_value = rgb(renk), guc


def alan(konum, hedef, boyut, guc, renk):
    l = isik_alan("alan", Vector(konum), Vector(hedef), boyut, guc, rgb(renk)[:3])
    l.visible_camera = False
    return l


kv = bpy.data.cameras.new("kam")
kv.clip_start = 0.01
kam = bpy.data.objects.new("kam", kv)
sc.collection.objects.link(kam)
sc.camera = kam


def bak(goz, m, odak=70, f=None, netlik=None):
    goz, m = Vector(goz), Vector(m)
    kam.location = goz
    kam.rotation_euler = (m - goz).to_track_quat("-Z", "Y").to_euler()
    kv.lens = odak
    if f:
        kv.dof.use_dof = True
        kv.dof.focus_distance = (Vector(netlik or m) - goz).length
        kv.dof.aperture_fstop = f


def duvar(y, renk, sup=None, supZ=0.0):
    kutu("duvar", (8, 0.04, 5), Vector((0, y + 0.02, 0)), 0, mat_duvar("duvar", rgb(renk)), 0)
    if sup:  # lambri: alt kısım boyalı çıtalı ahşap
        m = mat_duz("lambri", sup, 0.55)
        kutu("lambri", (8, 0.012, 2), Vector((0, y - 0.006, supZ - 1)), 0, m, 0)
        kutu("pervaz", (8, 0.034, 0.022), Vector((0, y - 0.017, supZ + 0.011)), 0, m, 0.004)
        for i in range(-24, 25):
            kutu("cita", (0.012, 0.016, 2), Vector((i * 0.105, y - 0.014, supZ - 1)), 0, m, 0.003)


def tablo(x, y, z, w, h, renkler, cer="#6b4a30"):
    """Çerçeveli soyut baskı: üst üste kemerler"""
    m = mat_ahsap("cerceve", cer, "#a87a4f", 0.0, derz=0, cila=0.2)
    for dx, dz, a, b in ((0, h / 2, w + 0.018, 0.018), (0, -h / 2, w + 0.018, 0.018), (w / 2, 0, 0.018, h), (-w / 2, 0, 0.018, h)):
        kutu("cer", (a, 0.024, b), Vector((x + dx, y - 0.012, z + dz)), 0, m, 0.002)
    kutu("kagit", (w, 0.004, h), Vector((x, y - 0.004, z)), 0, mat_duz("kagit", "#f1ebdf", 0.9), 0)
    for i, c in enumerate(renkler):
        r = w * (0.36 - 0.085 * i)
        yuzey("kemer", 40, 1, lambda u, v, r=r, i=i: Vector((x + r * math.cos(math.pi * u), y - 0.0065 - 0.0004 * i, z - h * 0.24 + v * r * 1.35 * math.sin(math.pi * u) ** 0.55)), mat_duz(f"boya{i}", c, 0.9))


def masa(z, y=0.12, r=0.62, koyu="#5d3c22", acik="#a57445"):
    m = silindir("masa", r, 0.03, Vector((0, y, z - 0.03)), mat_ahsap("masa", koyu, acik, 0.15, cila=0.2), kose=180)
    p = m.modifiers.new("pah", "BEVEL")
    p.width, p.segments, p.limit_method = 0.009, 4, "ANGLE"
    kutu("zemin", (8, 8, 0.02), Vector((0, 0, z - 0.76)), 0, mat_ahsap("zemin", "#3b2a1e", "#6b4c34", 0.12, cila=0.3), 0)


def kase(x, y, z, r=0.095, renk="#e9e2d4"):
    """Seramik kâsede limonlar"""
    pr = [(0.0, 0.003), (r * 0.42, 0.0), (r * 0.5, 0.004), (r * 0.8, r * 0.3), (r, r * 0.62), (r * 0.985, r * 0.64), (r * 0.94, r * 0.6), (r * 0.72, r * 0.32), (r * 0.4, 0.014), (0, 0.012)]
    ince = [tuple(a[k] + (b[k] - a[k]) * t / 8 for k in (0, 1)) for a, b in zip(pr, pr[1:]) for t in range(8)] + [pr[-1]]
    doner("kase", ince, Vector((x, y, z)), mat_duz("kase", renk, 0.35))
    lm = mat_duz("limon", "#e8b92c", 0.42, **{"Subsurface Weight": 0.15})
    for i, (a, b, c) in enumerate(((-0.036, 0.018, 0.036), (0.036, 0.024, 0.036), (0.0, -0.036, 0.036), (0.004, 0.012, 0.074))):
        yon = Euler((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.5, 0.5), rnd.uniform(0, 3))).to_matrix()
        kr = Vector((x + a, y + b, z + c))

        def f(u, v, kr=kr, yon=yon):
            t = math.pi * v
            rr = 0.0265 * math.sin(t) ** 0.92
            return kr + yon @ Vector((-math.cos(t) * 0.036 - 0.005 * math.copysign(abs(math.cos(t)) ** 14, math.cos(t)), rr * math.cos(math.tau * u), rr * math.sin(math.tau * u)))
        yuzey("limon", 40, 30, f, lm, True)


def tabak(x, y, z, r=0.13, renk="#f0ebe0"):
    pr = [(0, 0.004), (r * 0.55, 0.003), (r * 0.62, 0.005), (r * 0.9, 0.016), (r, 0.019), (r * 0.99, 0.021), (r * 0.88, 0.019), (r * 0.62, 0.0085), (0, 0.007)]
    doner("tabak", pr, Vector((x, y, z)), mat_duz("tabak", renk, 0.22))


def mum(x, y, z, h, renk="#efe6d6"):
    pr = [(0, 0), (0.034, 0), (0.036, 0.003), (0.03, 0.008), (0.008, 0.014), (0.007, h * 0.5), (0.0135, h * 0.62), (0.0135, h * 0.72), (0.0105, h * 0.72), (0, h * 0.7)]
    doner("samdan", pr, Vector((x, y, z)), mat_metal("pirinc", "#b98d4a", 0.28))
    silindir("mum", 0.0102, 0.17, Vector((x, y, z + h * 0.7)), mat_duz("mum", renk, 0.5, **{"Subsurface Weight": 0.3}), r2=0.0088)
    cubuk("fitil", Vector((x, y, z + h * 0.7 + 0.17)), Vector((x + 0.001, y, z + h * 0.7 + 0.179)), 0.0006, mat_duz("fitil", "#2b2420", 0.9), 8)


def runner(z, x0, x1, y0, y1, renk):
    """Keten masa örtüsü; masanın kenarından sarkar"""
    def f(u, v):
        x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * v
        return Vector((x, y, z + 0.0016 + 0.0011 * noise.noise(Vector((x * 7, y * 9, 0))) + 0.0006 * noise.noise(Vector((x * 21, y * 25, 2)))))
    yuzey("runner", 160, 160, f, mat_kumas("keten", renk, 2100, 0.6, 0.2)).modifiers.new("kal", "SOLIDIFY").thickness = 0.0014


def koltuk(x, y, z, don, renk):
    """Yuvarlak hatlı berjer. z: zemin"""
    k = mat_kumas("berjer", renk, 1700, 0.9, 0.6)
    a = mat_ahsap("ayak", "#5b3b22", "#94683f", 0.0, derz=0, cila=0.25)
    M = Euler((0, 0, don)).to_matrix()
    yer = Vector((x, y, z))

    def ek(ad, boyut, merkez, pah, egim=0.0):
        o = kutu(ad, boyut, yer + M @ Vector(merkez), 0, k, pah)
        o.rotation_euler = Euler((egim, 0, don))
        o.modifiers["pah"].segments = 14
        o.modifiers.new("ny", "WEIGHTED_NORMAL")
        for g in o.data.polygons:
            g.use_smooth = True
    ek("oturma", (0.62, 0.62, 0.17), (0, -0.02, 0.37), 0.06)
    ek("sirt", (0.66, 0.17, 0.62), (0, 0.29, 0.68), 0.075, math.radians(-9))
    for s in (-1, 1):
        ek("kol", (0.13, 0.6, 0.34), (s * 0.36, 0.0, 0.46), 0.06)
        for t in (-0.22, 0.24):
            cubuk("ayak", yer + M @ Vector((s * 0.28, t, 0.3)), yer + M @ Vector((s * 0.33, t * 1.15, 0.0)), 0.014, a, 24)
    return M, yer


# ---------------------------------------------------------------- KİPLER
def yemek_kosesi(L, arka=0.72, yakin_esya=True):
    z = L.alt - 0.285
    duvar(arka, "#8f9a86", "#e4ddcf", z + 0.055)
    masa(z)
    tablo(-0.30, arka, L.konum.z - 0.055, 0.27, 0.36, ("#b4553a", "#d9a05b", "#33524c"))
    tablo(0.33, arka, L.konum.z - 0.02, 0.2, 0.27, ("#33524c", "#c98b5a"))
    runner(z, -0.62, 0.62, 0.0, 0.26, "#d8ccb6")
    vazo_dal(Vector((0.245, 0.27, z + 0.003)), 0.85, "#d9cfbd")
    kase(-0.06, 0.13, z + 0.004)
    if yakin_esya:
        mum(-0.27, 0.2, z + 0.003, 0.15)
        mum(-0.205, 0.265, z + 0.003, 0.10)
        tabak(0.155, -0.12, z)
        kupa(Vector((-0.21, -0.12, z)), 2.6)
    return z


if KIP == "masa":
    L = Lamba("elmas", yakin=True)
    z = yemek_kosesi(L)
    ortam_isigi("#8fa0bf", 0.16)
    alan((-1.9, -0.9, 0.5), (0, 0.2, -0.2), 1.0, 14, "#b2c4e0")
    alan((1.7, -1.4, 0.5), (0, 0.2, -0.3), 1.3, 7, "#ffd2a0")
    L.nokta.data.shadow_soft_size = 0.006
    L.yak(3.0, 0.8)
    sc.view_settings.exposure = 0.75
    m = Vector((0, 0, -0.165))
    bak(m + Vector((0.2, -1.42, 0.10)), m, 78, 5.6, (0, -0.1, -0.1))
elif KIP == "gunduz":
    L = Lamba("yelpaze", yakin=True, renk="#6d4aa8")
    z = L.alt - 0.17
    duvar(0.5, "#e2d3bf")
    masa(z, 0.1, 0.62, "#a77a4e", "#d9b07d")
    vazo_dal(Vector((-0.2, 0.2, z)), 0.95, "#8f9f8c")
    kitaplar(Vector((0.18, 0.18, z)), 0.3, rnd)
    ortam_isigi("#f1ede6", 0.42)
    # Pencere: gölgesi duvara düşen çıtalı güneş
    g = bpy.data.lights.new("gunes", "SUN")
    g.energy, g.angle, g.color = 3.6, 0.012, rgb("#ffe6c4")[:3]
    o = bpy.data.objects.new("gunes", g)
    o.rotation_euler = (-Vector((-1.25, -1.35, 0.95))).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
    cm = mat_duz("cita", "#ffffff", 0.6)
    yon = Vector((-1.25, -1.35, 0.95)).normalized()
    R = yon.to_track_quat("Z", "Y").to_matrix().to_4x4()
    for a, b, w, h in ((0, 0, 0.035, 1.5), (0, 0.05, 1.3, 0.03), (0.95, 0, 0.9, 3), (-0.95, 0, 0.9, 3), (0, 1.0, 3, 0.9), (0, -1.0, 3, 0.9)):
        q = kutu("golge", (w, h, 0.01), Vector((0, 0, 0)), 0, cm, 0)
        q.matrix_world = Matrix.Translation(yon * 2.6 + Vector((0, 0.2, -0.1))) @ R @ Matrix.Translation(Vector((a, b, 0)))
        q.visible_camera = False
    alan((1.6, -1.6, 0.3), (0, 0, -0.1), 1.5, 9, "#e4ebf7")
    sc.view_settings.exposure = 0.55
    m = Vector((0, 0, -0.105))
    bak(m + Vector((-0.24, -1.3, -0.03)), m, 86, 5.6, (0, -0.1, -0.1))
elif KIP == "uclu":
    A = Lamba("teras", (-0.31, 0.02, 0.07))
    B = Lamba("lamel", (0.0, 0.0, -0.035), kablo="#1b1b1f")
    C = Lamba("burgu", (0.31, 0.02, 0.05))
    z = -0.52
    duvar(0.62, "#3f4d4a")
    m = kutu("tezgah", (2.6, 0.62, 0.04), Vector((0, 0.1, z - 0.02)), 0, mat_ahsap("tezgah", "#7a5233", "#bb8a58", 0.0, derz=0, cila=0.2), 0.005)
    kutu("tezgahAlt", (2.6, 0.55, 0.9), Vector((0, 0.12, z - 0.5)), 0, mat_duz("alt", "#e4ddcf", 0.6), 0)
    raf = mat_ahsap("raf", "#6b4526", "#a57445", 0.0, derz=0, cila=0.2)
    kase(0.05, 0.07, z, 0.1)
    vazo_dal(Vector((-0.36, 0.22, z)), 0.8, "#d9cfbd")
    kitaplar(Vector((0.36, 0.2, z)), -0.2, rnd)
    tabak(-0.17, -0.02, z, 0.09, "#c9b79c")
    ortam_isigi("#8fa0bf", 0.12)
    alan((-2.0, -1.2, 0.7), (0, 0.1, -0.1), 1.2, 15, "#bccbe4")
    alan((1.9, -1.6, 0.4), (0, 0.1, -0.1), 1.4, 9, "#ffd9ae")
    A.yak(2.4, 1.15)
    B.yak(2.4, 0.95)
    C.yak(2.4, 0.85)
    sc.view_settings.exposure = 0.7
    m = Vector((0, 0, -0.17))
    bak(m + Vector((0.1, -2.05, 0.02)), m, 74, 8, (0, -0.1, -0.1))
elif KIP == "golge":
    L = Lamba("elmas")
    duvar(0.27, "#cdbda6")
    ortam_isigi("#6f7d99", 0.045)
    alan((-1.4, -1.6, 0.4), (0, 0, -0.1), 1.4, 3.0, "#9fb2d6")
    L.nokta.data.shadow_soft_size = 0.0028
    L.yak(9, 1.3)
    sc.view_settings.exposure = 0.55
    m = Vector((0, 0.05, -0.06))
    bak(m + Vector((0.5, -1.6, -0.1)), m, 58)
elif KIP == "yakin":
    L = Lamba("kozalak", yakin=True)
    duvar(0.9, "#4a5550")
    ortam_isigi("#8fa0bf", 0.14)
    alan((-0.9, -0.6, 0.35), (0, 0, -0.1), 0.45, 9, "#e6ecf8")
    alan((0.8, 0.5, 0.3), (0, 0, -0.1), 0.4, 6, "#ffcf9c")
    L.yak(1.6, 1.0)
    sc.view_settings.exposure = 0.55
    m = Vector((0.012, -0.03, -0.115))
    bak(m + Vector((-0.2, -0.56, -0.05)), m, 66, 7.1, (-0.03, -0.1, -0.11))
elif KIP == "kose":
    L = Lamba("sevron", (0.06, 0.0, 0), kablo="#1b1b1f")
    zem = -1.12
    duvar(0.62, "#b9826a", None)
    kutu("zemin", (8, 8, 0.02), Vector((0, 0, zem - 0.01)), 0, mat_ahsap("zemin", "#6d4b30", "#a77b52", 0.12, cila=0.3), 0)
    kutu("supurgelik", (8, 0.018, 0.09), Vector((0, 0.611, zem + 0.045)), 0, mat_duz("sup", "#eee6d8", 0.5), 0.003)
    M, yer = koltuk(-0.36, 0.12, zem, math.radians(24), "#e3d9c6")
    yastik("yastik", yer + M @ Vector((0.03, 0.12, 0.62)), (0.4, 0.4, 0.13), Euler((math.radians(74), 0, math.radians(24) + 0.12)), mat_kumas("yas", "#3f5a52", 2300, 0.7, 0.4), 3)
    # Yan sehpa
    sx, sy, sz = 0.36, 0.1, zem + 0.5
    s = silindir("sehpa", 0.2, 0.022, Vector((sx, sy, sz - 0.022)), mat_ahsap("sehpa", "#4f331d", "#8a5f3a", 0.0, derz=0, cila=0.25), kose=120)
    s.modifiers.new("pah", "BEVEL").width = 0.005
    sm = mat_metal("siyah", "#23211f", 0.45)
    for i in range(3):
        a = math.tau * i / 3 + 0.4
        cubuk("sayak", Vector((sx + 0.08 * math.cos(a), sy + 0.08 * math.sin(a), sz - 0.02)), Vector((sx + 0.17 * math.cos(a), sy + 0.17 * math.sin(a), zem)), 0.007, sm, 20)
    kitaplar(Vector((sx + 0.05, sy + 0.05, sz)), 0.4, rnd)
    kupa(Vector((sx - 0.09, sy - 0.07, sz)), 2.4)
    tablo(-0.42, 0.62, 0.02, 0.34, 0.44, ("#33524c", "#d9a05b", "#f0e2c8"))
    yuzey("hali", 96, 8, lambda u, v: Vector((0.0 + 0.95 * v * math.cos(math.tau * u), -0.25 + 0.62 * v * math.sin(math.tau * u), zem + 0.012)), mat_kumas("hali", "#cfc3ae", 900, 1.0, 0.5), True)
    ortam_isigi("#8fa0bf", 0.2)
    alan((-2.1, -1.4, 0.5), (0, 0.2, -0.4), 1.3, 30, "#b9c9e4")
    alan((1.9, -1.8, 0.3), (0, 0.1, -0.4), 1.6, 12, "#ffd9ae")
    L.yak(6, 1.2)
    sc.view_settings.exposure = 0.7
    m = Vector((0.0, 0.1, -0.39))
    bak(m + Vector((0.25, -2.75, 0.12)), m, 66, 8, (0.06, -0.1, -0.1))
elif KIP == "onlu":
    # Ağızları aşağıda, üç basamaklı kaidede: ürünün tabladan çıkan hâli
    SIRALAR = (("elmas", "kovan", "lamel"), ("burgu", "yelpaze", "sevron", "teras"), ("kozalak", "lale", "hasir"))
    kz = mat_duz("kaide", "#dcd2c2", 0.75)
    for s_, adlar in enumerate(SIRALAR):
        for i, ad in enumerate(adlar):
            l = Lamba(ad, sade=True)
            l.abajur.location = Vector(((i - (len(adlar) - 1) / 2) * 0.262, 0.31 * s_, l.boy - 0.005 + 0.2 * s_))
            l.abajur.rotation_euler = (0, 0, 0.2 * i)
        if s_:
            kutu("basamak", (4, 0.31, 0.2 * s_), Vector((0, 0.31 * s_, 0.1 * s_)), 0, kz, 0.004)
    kutu("on", (4, 1.4, 0.04), Vector((0, -0.545, -0.02)), 0, kz, 0)
    duvar(0.775, "#cbbba6")
    ortam_isigi("#f3efe8", 0.42)
    alan((-1.7, -1.3, 1.7), (0, 0.3, 0.2), 0.7, 74, "#fff0dc")
    alan((1.8, -1.6, 0.9), (0, 0.3, 0.2), 1.6, 12, "#e4ebf7")
    sc.view_settings.exposure = 0.45
    m = Vector((0, 0.3, 0.27))
    bak(m + Vector((0, -2.75, 0.85)), m, 82)

if KIP != "anim":
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

# ---------------------------------------------------------------- VİDEO (8 sn): altı desen, aynı masa
sc.render.fps = 24
SIRA = ("elmas", "teras", "burgu", "sevron", "kozalak", "yelpaze")
PAY = 32
KARE = PAY * len(SIRA)
sc.frame_start, sc.frame_end = 1, KARE
sc.render.use_persistent_data = True
L = [Lamba(a, kablo="#1b1b1f") for a in SIRA]
L[0].konum.z = 0
z = yemek_kosesi(max(L, key=lambda l: l.boy))
for l in L:  # ağızları aynı yükseklikte durmasa da duyları aynı noktada
    l.nokta.data.shadow_soft_size = 0.007
ortam_isigi("#8fa0bf", 0.18)
alan((-1.9, -0.9, 0.5), (0, 0.2, -0.2), 1.0, 16, "#b2c4e0")
alan((1.7, -1.4, 0.5), (0, 0.2, -0.3), 1.3, 8, "#ffd2a0")
sc.view_settings.exposure = 0.75
GORUNUR = {"elmas": 0.8, "teras": 1.2, "burgu": 0.9, "sevron": 1.1, "kozalak": 1.1, "yelpaze": 1.2}


def yumusak(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def kareyi_kur(f):
    i, k = divmod((f - 1) % KARE, PAY)
    for j, l in enumerate(L):
        for o in l.parca:
            o.hide_render = j != i
    l = L[i]
    a = yumusak(k / 7) * yumusak((PAY - k) / 4)  # yanar, sönmeden az önce kısılır
    l.yak(0.25 + 2.9 * a, GORUNUR[SIRA[i]] * (0.06 + 0.94 * a))
    # Değişimde hızlı, ortada ağır dönüş
    u = k / PAY
    l.abajur.rotation_euler.z = math.radians(-70 * (1 - yumusak(u / 0.3)) + 26 * u)
    t = (f - 1) / KARE
    aci = math.radians(8 * math.sin(math.tau * t))
    m = Vector((0, 0, -0.175))
    bak(m + Vector((math.sin(aci) * 1.45, -math.cos(aci) * 1.45, 0.09 + 0.03 * math.cos(math.tau * t))), m, 74, 5.6, (0, -0.1, -0.1))


secili = os.environ.get("ADJY_KARELER")
for f in (map(int, secili.split(",")) if secili else range(1, KARE + 1)):
    yol = os.path.join(CIKTI, "%04d.png" % f)
    if not secili and os.path.exists(yol):
        continue
    kareyi_kur(f)
    sc.render.filepath = yol
    bpy.ops.render.render(write_still=True)
