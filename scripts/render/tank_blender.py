# -*- coding: utf-8 -*-
"""Tank maketi (Object 268): ürün kareleri ve videosu (Blender 4.x, Cycles).

    blender -b -P scripts/render/tank_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../tank-sahne.py çıktısıdır: aracın bastığı tank parçaları, kaide ve yazı.
Kip: "raf" | "arazi" | "col" | "kis" | "hediye" | "olcek" | "parcalar" | "anim".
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
from ortam import cubuk, dunya_isigi, isik_alan, kitaplar, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal  # noqa: E402
from yilbasi_ortam import SERIN, SICAK, bak, sc  # noqa: E402
from esya import mat_kumas, vazo_dal  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
BOY = int(os.environ.get("ADJY_BOY", 1100))
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 96))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.cycles.max_bounces = 8
sc.render.resolution_x = sc.render.resolution_y = BOY

# Katman izinin yönü: parçanın baskıda dikey duran ekseni
KATMAN = {"sol": "X", "sag": "X", "namlu": "Y"}
TANK = ("karin", "sol", "sag", "ust", "namlu", "mg")


# ---------------------------------------------------------------- MAKET (aracın ağları)
def mat_pla(ad, renk, ipek, yon):
    """Mat ya da ipek PLA: 0,16 mm katman izi"""
    m = mat_duz(ad, renk, 0.34 if ipek else 0.58)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    # Ekrandaki filament tonuna yakın: stüdyo ışığı doygunluğu artırıyor
    c = p.inputs["Base Color"].default_value[:3]
    g = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    koyu = 0.62 if g < 0.4 else 0.86
    p.inputs["Base Color"].default_value = (*((g + (q - g) * 0.72) * koyu for q in c), 1)
    if ipek:
        p.inputs["Metallic"].default_value = 0.55
    else:
        p.inputs["Specular IOR Level"].default_value = 0.4
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.bands_direction = yon
    w.inputs["Scale"].default_value = math.pi / (10 * 0.00016)
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.2
    b.inputs["Distance"].default_value = 0.00003
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def ag_oku(ad, mat, kesin=30):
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


class Maket:
    """Paketin parçaları tek köke bağlı; kök tabanın ortası, burun −Y'de."""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0):
        self.b = json.load(open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8"))
        self.kok = bpy.data.objects.new(ad, None)
        sc.collection.objects.link(self.kok)
        self.s = self.b["s"]
        self.p = {}
        for k, r in self.b["renk"].items():
            if k == "pim":
                continue
            o = ag_oku(f"{ad}-{k}", mat_pla(f"{ad}-{k}", r, self.b["ipek"][k], KATMAN.get(k, "Z")))
            o.parent = self.kok
            self.p[k] = o
        self.kok.location = konum
        self.kok.rotation_euler.z = math.radians(don)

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
    return Vector(yon).normalized()


def kayitlar(yon, orta, aralik=0.34, r=0.016):
    """Güneşin önüne pencere kayıtları (kameraya görünmez)"""
    m = mat_duz("kayit", "#ffffff", 0.9)
    yan = yon.cross(Vector((0, 0, 1))).normalized()
    dik = yan.cross(yon).normalized()
    c = orta + yon * 1.9
    for i in range(-2, 3):
        cubuk("kayit", c + yan * i * aralik - dik * 1.2, c + yan * i * aralik + dik * 1.2, r, m).visible_camera = False


def oda(duvar, y=0.42, ahsap=("#4a2e1b", "#96683f"), derin=0.9):
    kutu("konsol", (3.4, derin + y, 0.04), Vector((0, (y - derin) / 2, -0.02)), 0, mat_ahsap("ceviz", *ahsap, 0, derz=0, cila=0.3), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, y + 0.05, 1.2)), 0, mat_duvar("duvar", duvar), 0)


def isik(ana=9, dolgu=3, orta=0.03, dunya=0.3):
    h = Vector((0, 0, orta))
    isik_alan("ana", Vector((-0.75, -0.55, 0.70)), h, 0.35, ana, (1.0, 0.94, 0.86))
    isik_alan("dolgu", Vector((0.9, -0.8, 0.35)), h, 0.8, dolgu, SERIN)
    isik_alan("kontur", Vector((0.35, 0.45, 0.42)), h, 0.3, ana * 0.45, SICAK)
    dunya_isigi(dunya, 0.6)


def cek(m, yon, uzak, lens=88, f=8, net=None):
    m = Vector(m)
    bak(m + Vector(yon).normalized() * uzak, m, lens, f, net or tuple(m))


# ---------------------------------------------------------------- SAHNELER
def sahne_raf():
    """Kaidesiz 1:50, koyu ahşap kitaplığın gözünde"""
    Maket("raf", (0.0, 0.0, 0), -52)
    ah = mat_ahsap("raf", "#5a3b24", "#a87b4f", 0, derz=0, cila=0.25)
    kutu("rafAlt", (1.6, 0.36, 0.028), Vector((0, 0.02, -0.014)), 0, ah, 0.002)
    kutu("rafUst", (1.6, 0.36, 0.028), Vector((0, 0.02, 0.33)), 0, ah, 0.002)
    kutu("arka", (1.6, 0.012, 0.8), Vector((0, 0.2, 0.15)), 0, mat_duz("arka", "#6f7a78", 0.85), 0)
    rnd = random.Random(12)
    x = 0.225
    for i, c in enumerate(("#e4dac5", "#7a3226", "#2f4f55", "#c08a3e", "#ded3bd", "#3a4458", "#6b7a5a")):
        t, h, d = rnd.uniform(0.018, 0.032), rnd.uniform(0.17, 0.22), rnd.uniform(0.12, 0.14)
        x -= t + 0.0006
        kutu("cilt", (t, d, h), Vector((x + t / 2, 0.125, h / 2)), 0, mat_duz(f"cilt{i}", c, 0.65), 0.0015)
        for z in (0.18, 0.80):
            kutu("serit", (t + 0.0004, 0.0006, 0.004), Vector((x + t / 2, 0.125 - d / 2, h * z)), 0, mat_metal("yaldiz", "#b98d45", 0.35), 0)
    isik(8, 4, 0.03, 0.35)
    isik_alan("rafIsik", Vector((0.0, -0.05, 0.31)), Vector((0, 0.05, 0)), 0.22, 0.8, SICAK)
    sc.view_settings.exposure = 0.25
    cek((0.0, 0, 0.035), (-0.02, -1, 0.34), 0.52, 88, 13, (0, -0.04, 0.03))


def sahne_arazi():
    """Palet izli toprak kaide, konsolda"""
    Maket("arazi", (0, 0, 0), -48)
    oda((0.42, 0.44, 0.40, 1), 0.42)
    kitaplar(Vector((-0.17, 0.2, 0)), 0.12, random.Random(4))
    vazo_dal(Vector((0.17, 0.24, 0)), 0.9, "#b8ae9c")
    kayitlar(gunes((-0.75, -0.62, 0.62), 2.4), Vector((0, 0.2, 0.1)))
    isik(8, 3)
    sc.view_settings.exposure = 0.15
    cek((-0.004, 0, 0.034), (0.0, -1, 0.36), 0.56, 88, 11, (0, -0.05, 0.03))


def sahne_col():
    """Kum rengi, alçaktan ve yakından"""
    Maket("col", (0, 0, 0), -30)
    kutu("masa", (3.2, 2.4, 0.03), Vector((0, 0.3, -0.015)), 0, mat_kumas("keten", "#a08c6c", 1500, 0.4), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 0.8, 1.2)), 0, mat_duvar("duvar", (0.50, 0.36, 0.24, 1)), 0)
    gunes((-0.8, -0.35, 0.5), 2.7, (1.0, 0.80, 0.58), 1.0)
    isik(3.2, 1.4, dunya=0.2)
    sc.view_settings.exposure = 0.0
    cek((0.008, -0.03, 0.037), (-0.12, -1, 0.2), 0.42, 88, 10, (-0.02, -0.075, 0.035))


def sahne_kis():
    """Beyaz tank, taş yol; soğuk gün ışığı"""
    Maket("kis", (0, 0, 0), 44)
    oda((0.36, 0.43, 0.50, 1), 0.5, ("#6d5a48", "#b79a7c"))
    gunes((0.6, -0.7, 0.6), 2.0, (0.86, 0.92, 1.0), 2.5)
    isik(7, 4)
    sc.view_settings.exposure = 0.0
    cek((0.004, 0, 0.032), (0.04, -1, 0.38), 0.56, 88, 11, (0, -0.05, 0.03))


def sahne_hediye():
    """İsimli kaide: yazı kameraya bakar, arkada hediye kutusu"""
    m = Maket("hediye", (0, 0, 0), 20)
    oda((0.26, 0.17, 0.13, 1), 0.5, ("#5b3a22", "#a8774a"))
    krem, kur = mat_duz("kutuKagit", "#d9ccb4", 0.8), mat_duz("kurdele", "#7d1c31", 0.42)
    c, d = Vector((-0.13, 0.2, 0)), 0.3
    kutu("hediye", (0.14, 0.14, 0.08), c + Vector((0, 0, 0.04)), d, krem, 0.002)
    kutu("kapak", (0.147, 0.147, 0.026), c + Vector((0, 0, 0.085)), d, krem, 0.002)
    for b in ((0.018, 0.149, 0.1), (0.149, 0.018, 0.1)):
        kutu("serit", b, c + Vector((0, 0, 0.0495)), d, kur, 0.0004)
    isik(8, 3.5)
    isik_alan("yazi", Vector((-0.2, -0.45, 0.35)), Vector((0, -0.08, 0.01)), 0.12, 0.9, (1.0, 0.92, 0.8))
    sc.view_settings.exposure = 0.2
    cek((0.0, -0.015, 0.03), (0.02, -1, 0.52), 0.52, 88, 13, (0.02, -0.085, 0.015))
    return m


def sahne_olcek():
    """Üç ölçek yan yana: 1:72, 1:50, 1:35"""
    Maket("cep", (0.084, -0.066, 0), -38)
    Maket("raf", (0.018, -0.014, 0), -38)
    Maket("buyuk", (-0.070, 0.062, 0), -38)
    oda((0.45, 0.42, 0.36, 1), 0.55, ("#6b4526", "#b9864f"))
    kayitlar(gunes((-0.7, -0.7, 0.6), 2.2), Vector((0, 0.2, 0.1)))
    isik(11, 4)
    sc.view_settings.exposure = 0.05
    cek((-0.018, 0.0, 0.03), (0.0, -1, 0.55), 0.86, 88, 16, (0, -0.02, 0.03))


def sahne_parcalar():
    """Kutudan önce: ayrı basılan altı parça ve kaide, kesim matında"""
    m = Maket("arazi")
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.0225)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("mat", (0.44, 0.32, 0.0025), Vector((0, 0.0, -0.00125)), 0, mat_duz("mat", "#2f5b52", 0.8), 0.001)
    cizgi = mat_duz("cizgi", "#8fb3a8", 0.8)
    for i in range(-8, 9):
        kutu("c", (0.0003, 0.30, 0.0001), Vector((i * 0.025, 0, 0.00002)), 0, cizgi, 0)
    for i in range(-6, 7):
        kutu("c", (0.42, 0.0003, 0.0001), Vector((0, i * 0.025, 0.00002)), 0, cizgi, 0)
    K = math.radians
    durus = {
        "kaide": ((-0.135, 0.015, 0), Matrix.Rotation(K(6), 3, "Z")),
        "ust": ((-0.02, 0.03, 0), Matrix.Rotation(K(-14), 3, "Z")),
        "karin": ((0.075, 0.03, 0), Matrix.Rotation(K(8), 3, "Z") @ Matrix.Rotation(math.pi, 3, "X")),
        "sol": ((0.145, 0.03, 0), Matrix.Rotation(K(-4), 3, "Z") @ Matrix.Rotation(math.pi / 2, 3, "Y")),
        "sag": ((0.055, -0.105, 0), Matrix.Rotation(K(82), 3, "Z") @ Matrix.Rotation(math.pi / 2, 3, "Y")),
        "namlu": ((-0.045, -0.105, 0), Matrix.Rotation(K(68), 3, "Z")),
        "mg": ((0.155, -0.10, 0), Matrix.Rotation(K(35), 3, "Z")),
    }
    for k, (yer, R) in durus.items():
        o = m.p[k]
        q = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
        o.data.vertices.foreach_get("co", q)
        q = q.reshape(-1, 3) @ np.array(R).T
        mn, mx = q.min(0), q.max(0)
        kay = Vector((yer[0] - (mn[0] + mx[0]) / 2, yer[1] - (mn[1] + mx[1]) / 2, -mn[2] + 0.0001))
        o.matrix_world = Matrix.Translation(kay) @ R.to_4x4()
    isik(10, 6, 0.0, 0.4)
    sc.view_settings.exposure = 0.1
    cek((0.0, -0.018, 0.0), (0.0, -0.62, 1), 0.92, 88, 14)


# ---------------------------------------------------------------- HAREKET
def yum(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


N = 168


def anim():
    """7 sn: altı parça birleşir, kaideye iner · çöl · kar · isimli hediye."""
    H = {a: Maket(a) for a in ("arazi", "col", "kis", "hediye")}
    oda((0.42, 0.44, 0.40, 1), 0.5)
    kitaplar(Vector((-0.24, 0.32, 0)), 0.12, random.Random(4))
    vazo_dal(Vector((0.25, 0.33, 0)), 0.9, "#b8ae9c")
    kayitlar(gunes((-0.75, -0.62, 0.62), 2.2), Vector((0, 0.2, 0.1)))
    isik(8, 3.5)
    sc.view_settings.exposure = 0.12
    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue
        # palet takımları 6–30 · üst gövde 26–48 · namlu 44–62 · tüfek 58–72 · kaideye iner 74–92 · 108 / 128 / 148
        ad = "arazi" if f < 108 else "col" if f < 128 else "kis" if f < 148 else "hediye"
        for a, h in H.items():
            h.goster(a == ad)
        h = H[ad]
        bas = {"arazi": -99, "col": 108, "kis": 128, "hediye": 148}[ad]
        k = min(1, (f - bas) / 10)
        s = 1 + 0.04 * math.sin(math.pi * k) * (1 - k) if ad != "arazi" else 1
        h.kok.scale = (s, s, s)
        don = {"arazi": -48, "col": -48, "kis": -40, "hediye": 30}[ad]
        h.kok.rotation_euler.z = math.radians(don + (0 if ad == "arazi" else -22 * (1 - yum(k))))
        if ad == "arazi":
            kalk = 0.03 * (1 - yum((f - 74) / 18))
            yan = 0.045 * (1 - yum((f - 6) / 24))
            ust = 0.055 * (1 - yum((f - 26) / 22))
            nam = 0.05 * (1 - yum((f - 44) / 18))
            mg = 0.035 * (1 - yum((f - 58) / 14))
            h.p["karin"].location = (0, 0, kalk)
            h.p["sol"].location = (-yan, 0, kalk)
            h.p["sag"].location = (yan, 0, kalk)
            h.p["ust"].location = (0, 0, kalk + ust)
            h.p["namlu"].location = (0, -nam, kalk + ust)
            h.p["mg"].location = (0, 0, kalk + ust + mg)
        a = math.radians(-8 + 16 * (f - 1) / (N - 1))
        ge = yum((f - 60) / 40)
        cek((0, 0, 0.058 - 0.026 * ge), (math.sin(a), -math.cos(a), 0.42), 0.88 - 0.26 * ge, 84, 11, (0, -0.03, 0.03))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if KIP == "anim":
    sc.render.use_persistent_data = True
    anim()
else:
    {"raf": sahne_raf, "arazi": sahne_arazi, "col": sahne_col, "kis": sahne_kis, "hediye": sahne_hediye, "olcek": sahne_olcek, "parcalar": sahne_parcalar}[KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
