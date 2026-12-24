# -*- coding: utf-8 -*-
"""Fındıkkıran asker: ürün kareleri ve birleşme animasyonu (Blender 4.x, Cycles).

    blender -b -P scripts/render/asker_blender.py -- <json klasörü> <kip> <çıktı>

<json klasörü>/<paket>.json aracın kendi dışa aktarımıdır
(window.__ADJY_FA.blender()): her parçanın her rengi montaj duruşunda ayrı STL
(base64, mm), renk, ipek bilgisi ve patlatma kayması. Ön yüz -Y'ye bakar.
Kip: "ana" | "yuz" | "dev" | "paletler" | "parcalar" | "isim" | "anim".
anim kipinde <çıktı> kare klasörüdür (####.png), diğerlerinde tek .png dosyası.

ADJY_BOY kenar (piksel), ADJY_ORNEK örnek sayısı, ADJY_KARELER denenecek kareler.
"""
import base64
import json
import math
import os
import random
import sys
import tempfile

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from ortam import cubuk, isik_alan, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402

arg = sys.argv[sys.argv.index("--") + 1:]
KLASOR, KIP, CIKTI = arg[0], arg[1], arg[2]
BOY = int(os.environ.get("ADJY_BOY", 1100))
ORNEK = int(os.environ.get("ADJY_ORNEK", 96))
MM = 0.001
rnd = random.Random(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
gecici = tempfile.mkdtemp(prefix="asker-")


# ---------------------------------------------------------------- ASKER
def mat_pla(renk, ipek, isikli, katman):
    m = bpy.data.materials.new(f"pla {renk}")
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = rgb(renk)
    p.inputs["Roughness"].default_value = 0.27 if ipek else 0.46
    p.inputs["Metallic"].default_value = 0.62 if ipek else 0.0
    if not ipek:
        p.inputs["Specular IOR Level"].default_value = 0.42
    if isikli:
        p.inputs["Emission Color"].default_value = rgb("#ffb03a")
        p.inputs["Emission Strength"].default_value = 2.2
    # Baskı katmanları: düşeyde 0,2 mm'lik ince dalga
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.wave_type = "BANDS"
    w.bands_direction = "Z"
    w.inputs["Scale"].default_value = math.pi / (10 * katman)
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.16
    b.inputs["Distance"].default_value = katman * 0.18
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def asker(paket, konum=(0, 0, 0), don=0.0):
    """Askeri kurar; döner: (kök, [(nesne, parça adı, patlatma m, montaj z'si)], yükseklik m)"""
    with open(os.path.join(KLASOR, paket + ".json"), encoding="utf-8") as f:
        J = json.load(f)
    kok = bpy.data.objects.new(paket, None)
    sc.collection.objects.link(kok)
    mats, liste = {}, []
    for i, p in enumerate(J["parcalar"]):
        yol = os.path.join(gecici, f"{paket}-{i}.stl")
        with open(yol, "wb") as f:
            f.write(base64.b64decode(p["stl"]))
        bpy.ops.wm.stl_import(filepath=yol)
        o = bpy.context.selected_objects[0]
        o.name = f"{p['ad']} {p['bolge']}"
        o.scale = (MM, MM, MM)
        bpy.ops.object.transform_apply(scale=True)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(33))
        k = (p["renk"], p["ipek"], p["bolge"] == "isik")
        if k not in mats:
            mats[k] = mat_pla(*k, 0.0002)
        o.data.materials.append(mats[k])
        o.parent = kok
        z = [c[2] for c in o.bound_box]
        liste.append((o, p, Vector(p["patla"]) * MM, (min(z) + max(z)) / 2))
    kok.location = konum
    kok.rotation_euler = (0, 0, don)
    return kok, liste, J["H"] * MM


# ---------------------------------------------------------------- YILBAŞI AĞACI VE EŞYALAR
def ag(ad, v, y, mat):
    me = bpy.data.meshes.new(ad)
    me.from_pydata(v, [], y)
    me.materials.append(mat)
    return me


def dal_agi(mat_igne, mat_dal, boy=0.2):
    """Tek çam dalı: +X boyunca sap, çevresinde iğneler."""
    v, y = [], []

    def cubuk_(a, b, r, uc):
        yon = (b - a).normalized()
        q = Vector((0, 0, 1)).rotation_difference(yon)
        n = len(v)
        for i in range(3):
            f = math.tau * i / 3
            v.append(tuple(a + q @ Vector((r * math.cos(f), r * math.sin(f), 0))))
        for i in range(3):
            f = math.tau * i / 3
            v.append(tuple(b + q @ Vector((uc * math.cos(f), uc * math.sin(f), 0))))
        for i in range(3):
            j = (i + 1) % 3
            y.append((n + i, n + j, n + 3 + j, n + 3 + i))

    kollar = [(Vector((0, 0, 0)), Vector((boy, 0, 0)))]
    for t, s in ((0.3, 1), (0.42, -1), (0.55, 1), (0.68, -1)):
        k = Vector((boy * t, 0, 0))
        kollar.append((k, k + Vector((boy * 0.34, s * boy * 0.3 * (1.2 - t), 0))))
    for a, b in kollar:
        cubuk_(a, b, 0.0022, 0.001)
    sap = len(y)
    for a, b in kollar:
        d = b - a
        q = Vector((1, 0, 0)).rotation_difference(d.normalized())
        n = int(d.length / 0.0011)
        for i in range(n):
            t = (i + rnd.random()) / n
            f = rnd.uniform(0, math.tau)
            e = math.radians(rnd.uniform(38, 62))
            u = q @ Vector((math.cos(e), math.sin(e) * math.cos(f), math.sin(e) * math.sin(f)))
            k = a + d * t
            cubuk_(k, k + u * rnd.uniform(0.018, 0.027) * (1.1 - 0.4 * t), 0.0008, 0.0003)
    me = ag("dal", v, y, mat_igne)
    me.materials.append(mat_dal)
    for i in range(sap):
        me.polygons[i].material_index = 1
    return me


def kopya(ad, me, mat4):
    o = bpy.data.objects.new(ad, me)
    sc.collection.objects.link(o)
    o.matrix_world = mat4
    return o


def kure_agi(ad, r, mat, kes=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=kes, ring_count=kes // 2, radius=r, location=(0, 0, -50))
    o = bpy.context.active_object
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.materials.append(mat)
    return o.data


def mat_isik(ad, renk, guc):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0, 0, 0, 1)
    p.inputs["Emission Color"].default_value = rgb(renk)
    p.inputs["Emission Strength"].default_value = guc
    return m


def agac(taban, boy=1.7, r=0.62, isik=26, isikR=0.0045, sus=("#a3161c", "#c89a3c", "#e9e2d2")):
    """Işıklı çam: kat kat dallar, toplar ve sıcak ampuller."""
    mats = [mat_duz(f"igne{i}", c, 0.55) for i, c in enumerate(("#1c4a2a", "#24583a", "#163c24"))]
    kabuk = mat_duz("kabuk", "#4a3020", 0.9)
    dallar = [dal_agi(m, kabuk) for m in mats]
    silindir("govde", 0.035, 0.3, taban, kabuk)
    ic = silindir("ic", r * 0.55, boy * 0.86, taban + Vector((0, 0, 0.2)), mat_duz("ic", "#0d2114", 1.0), r2=0.004)
    ic.visible_shadow = True
    kat = 26
    for i in range(kat):
        t = i / (kat - 1)
        z = 0.22 + (boy - 0.3) * t
        R = r * (1 - t) ** 0.92 + 0.02
        n = max(5, int(46 * (1 - t) + 6))
        for j in range(n):
            f = math.tau * (j + rnd.random() * 0.7) / n + i * 0.9
            egim = math.radians(rnd.uniform(8, 24) - 34 * t)
            olc = rnd.uniform(0.85, 1.25) * (0.55 + 0.75 * (1 - t))
            for ic_ in (0, 1) if t < 0.85 else (0,):
                ry = max(0.0, R - 0.17 * olc - 0.1 * ic_ * (1 - t))
                M = (Matrix.Translation(taban + Vector((ry * math.cos(f), ry * math.sin(f), z - ry * 0.12)))
                     @ Matrix.Rotation(f + ic_ * 0.05, 4, "Z") @ Matrix.Rotation(egim, 4, "Y")
                     @ Matrix.Rotation(rnd.uniform(-0.6, 0.6), 4, "X") @ Matrix.Scale(olc, 4))
                kopya("dal", rnd.choice(dallar), M)
    toplar = []
    for c in sus:
        m = mat_duz(f"top {c}", c, 0.16, Metallic=0.75 if c != "#e9e2d2" else 0.1)
        m.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.5
        toplar.append(kure_agi("top", 0.027, m, 32))
    ampul = kure_agi("ampul", isikR, mat_isik("ampul", "#ffb765", isik), 12)
    altin = 2.39996
    for i in range(64):
        t = ((i + 0.5) / 64) ** 1.25 * 0.92
        R = r * (1 - t) ** 0.92 + 0.012
        f = i * altin
        kopya("top", toplar[i % len(toplar)], Matrix.Translation(taban + Vector((R * math.cos(f), R * math.sin(f), 0.2 + (boy - 0.3) * t - 0.03))) @ Matrix.Scale(rnd.uniform(0.7, 1.12), 4))
    for i in range(230):
        t = ((i + 0.5) / 230) ** 1.2 * 0.97
        R = r * (1 - t) ** 0.92 + 0.02 + rnd.uniform(-0.03, 0.012)
        f = i * altin * 1.7
        kopya("ampul", ampul, Matrix.Translation(taban + Vector((R * math.cos(f), R * math.sin(f), 0.2 + (boy - 0.3) * t))))


def hediye(taban, boyut, don, kagit, kurdele):
    w, d, h = boyut
    m1, m2 = mat_duz(f"kagit {kagit}", kagit, 0.55), mat_duz(f"kurdele {kurdele}", kurdele, 0.28, Metallic=0.25)
    c = taban + Vector((0, 0, h / 2))
    e = max(boyut) * 0.11
    kutu("hediye", (w, d, h), c, don, m1, 0.002)
    kutu("kurdele", (e, d + 0.0014, h + 0.0014), c, don, m2, 0.0004)
    kutu("kurdele", (w + 0.0014, e, h + 0.0014), c, don, m2, 0.0004)
    for s in (-1, 1):  # fiyonk
        bpy.ops.mesh.primitive_torus_add(major_radius=e * 0.8, minor_radius=e * 0.24, major_segments=32, minor_segments=12)
        o = bpy.context.active_object
        o.scale = (1.15, 0.75, 1)
        o.rotation_euler = (math.radians(78), 0, don + s * 0.35)
        o.location = c + Matrix.Rotation(don, 3, "Z") @ Vector((s * e * 0.85, 0, h / 2 + e * 0.5))
        for pg in o.data.polygons:
            pg.use_smooth = True
        o.data.materials.append(m2)


def dal_susu(taban, n, w, d, dallar):
    """Masaya serilmiş çam dalları"""
    for _ in range(n):
        kopya("dal", rnd.choice(dallar), Matrix.Translation(taban + Vector((rnd.uniform(-w, w), rnd.uniform(-d, d), rnd.uniform(0.008, 0.022))))
              @ Matrix.Rotation(rnd.uniform(0, math.tau), 4, "Z") @ Matrix.Rotation(rnd.uniform(-0.1, 0.05), 4, "Y") @ Matrix.Scale(rnd.uniform(0.6, 0.95), 4))


def yeni_dallar():
    kabuk = mat_duz("kabuk2", "#4a3020", 0.9)
    return [dal_agi(mat_duz(f"igne2{i}", c, 0.55), kabuk) for i, c in enumerate(("#1f5230", "#2a6340"))]


def dunya(renk, guc):
    d = bpy.data.worlds.new("dunya")
    d.use_nodes = True
    d.node_tree.nodes["Background"].inputs["Color"].default_value = rgb(renk)
    d.node_tree.nodes["Background"].inputs["Strength"].default_value = guc
    sc.world = d


# ---------------------------------------------------------------- KAMERA VE AYARLAR
kv = bpy.data.cameras.new("kam")
kv.clip_start = 0.001
kv.clip_end = 60
kam = bpy.data.objects.new("kam", kv)
sc.collection.objects.link(kam)
sc.camera = kam
hedef_ = bpy.data.objects.new("hedef", None)
sc.collection.objects.link(hedef_)
iz = kam.constraints.new("TRACK_TO")
iz.target = hedef_
iz.track_axis = "TRACK_NEGATIVE_Z"
iz.up_axis = "UP_Y"


def bak(goz, merkez, lens=70, f=5.6, odak=None):
    kam.location = goz
    hedef_.location = merkez
    kv.lens = lens
    kv.dof.use_dof = True
    kv.dof.aperture_fstop = f
    kv.dof.aperture_blades = 0
    kv.dof.focus_distance = (Vector(odak if odak is not None else merkez) - Vector(goz)).length


sc.render.engine = "CYCLES"
sc.cycles.samples = ORNEK
sc.cycles.use_denoising = True
sc.cycles.sample_clamp_indirect = 6
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != "CPU"
    sc.cycles.device = "GPU"
except Exception:
    pass
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = {"dev": 0.0, "parcalar": 0.0, "yuz": 0.05}.get(KIP, 0.35)
sc.render.resolution_x = sc.render.resolution_y = BOY
sc.render.image_settings.file_format = "PNG"

SICAK, SERIN = (1.0, 0.83, 0.62), (0.82, 0.9, 1.0)


def oda(z_masa=0.0, duvar=(0.22, 0.2, 0.18, 1), y=1.5):
    """Loş oda: arkada duvar; masa üstü z=0"""
    kutu("duvar", (8, 0.1, 5), Vector((0, y, 0.6)), 0, mat_duvar("duvar", duvar), 0)


def ahsap_masa(w=2.2, d=0.8, y=0.06, koyu="#4a2f1c", acik="#8a5c38"):
    kutu("masa", (w, d, 0.035), Vector((0, y, -0.0175)), 0, mat_ahsap("masa", koyu, acik, 0, derz=0, cila=0.35), 0.004)


# ---------------------------------------------------------------- SAHNELER
def sahne_ana():
    kok, _, H = asker("klasik", (0, 0, 0), math.radians(-6))
    ahsap_masa()
    oda(y=1.75)
    agac(Vector((-0.42, 1.0, -0.75)), 1.9, 0.68)
    hediye(Vector((0.155, 0.13, 0)), (0.12, 0.1, 0.075), 0.35, "#1f4a35", "#c89a3c")
    hediye(Vector((0.235, 0.05, 0)), (0.07, 0.07, 0.045), -0.3, "#a3161c", "#e9e2d2")
    dal_susu(Vector((-0.17, 0.12, 0)), 9, 0.09, 0.05, yeni_dallar())
    isik_alan("ana", Vector((-0.75, -0.95, 0.85)), Vector((0, 0, 0.12)), 0.6, 24, SICAK)
    isik_alan("kenar", Vector((0.75, 0.55, 0.6)), Vector((0, 0, 0.15)), 0.35, 9, (1.0, 0.72, 0.42))
    isik_alan("dolgu", Vector((0.8, -1.0, 0.35)), Vector((0, 0, 0.12)), 0.9, 7, SERIN)
    dunya("#ffdcb0", 0.05)
    bak(Vector((0.08, -0.84, 0.2)), Vector((0.022, 0, 0.12)), 92, 3.2, (0, -0.03, 0.15))


def sahne_yuz():
    kok, _, H = asker("klasik", (0, 0, 0), math.radians(-14))
    ahsap_masa()
    oda(y=1.75)
    agac(Vector((0.45, 0.95, -0.75)), 1.9, 0.68)
    isik_alan("ana", Vector((-0.45, -0.6, 0.5)), Vector((0, 0, 0.17)), 0.35, 8.5, SICAK)
    isik_alan("kenar", Vector((0.45, 0.35, 0.4)), Vector((0, 0, 0.17)), 0.25, 5, (1.0, 0.72, 0.42))
    isik_alan("dolgu", Vector((0.5, -0.6, 0.2)), Vector((0, 0, 0.17)), 0.5, 1.6, SERIN)
    dunya("#ffdcb0", 0.05)
    m = Vector((0.0, -0.012, 0.163))
    bak(m + Vector((-0.03, -0.42, 0.015)), m, 105, 7.1, (0, -0.026, 0.165))


def kapi(x, y):
    """Kasetli iç kapı, pervaz ve kol (gerçek ölçü: 85 × 205 cm)"""
    beyaz = mat_duz("kapi", "#5d6f63", 0.42)
    perv = mat_duz("pervaz", "#e6e0d4", 0.45)
    W, H = 0.85, 2.05
    kutu("kapi", (W, 0.04, H), Vector((x, y - 0.02, H / 2)), 0, beyaz, 0.002)
    for cz, ch in ((0.42, 0.56), (1.38, 0.98)):
        for sx in (-1, 1):
            c = Vector((x + sx * 0.195, y - 0.041, cz))
            for dx, dz, bw, bh in ((0, ch / 2, 0.29, 0.018), (0, -ch / 2, 0.29, 0.018), (0.136, 0, 0.018, ch), (-0.136, 0, 0.018, ch)):
                kutu("cita", (bw, 0.016, bh), c + Vector((dx, 0, dz)), 0, beyaz, 0.005)
            kutu("pano", (0.2, 0.01, ch - 0.1), c, 0, beyaz, 0.004)
    for sx in (-1, 1):
        kutu("pervaz", (0.09, 0.05, H + 0.09), Vector((x + sx * (W / 2 + 0.045), y - 0.025, (H + 0.09) / 2)), 0, perv, 0.006)
    kutu("pervaz", (W, 0.05, 0.09), Vector((x, y - 0.025, H + 0.045)), 0, perv, 0.006)
    pr = mat_metal("pirinc", "#c49a4a", 0.25)
    k = Vector((x - W / 2 + 0.065, y - 0.045, 1.03))
    kutu("ayna", (0.04, 0.008, 0.2), k, 0, pr, 0.003)
    cubuk("kol", k, k + Vector((0, -0.05, 0)), 0.009, pr)
    cubuk("kol", k + Vector((0, -0.05, 0)), k + Vector((0.12, -0.052, 0)), 0.009, pr)


def celenk(merkez, R, dallar):
    for i in range(110):
        f = math.tau * i / 110
        r = R + rnd.uniform(-0.03, 0.03)
        M = (Matrix.Translation(merkez + Vector((r * math.cos(f), rnd.uniform(-0.035, 0.0), r * math.sin(f))))
             @ Matrix.Rotation(-(f + math.pi / 2 + rnd.uniform(-0.6, 0.6)), 4, "Y") @ Matrix.Rotation(rnd.uniform(-0.35, 0.35), 4, "Z") @ Matrix.Scale(0.62, 4))
        kopya("dal", rnd.choice(dallar), M)
    kir = kure_agi("celenkTop", 0.02, mat_duz("celenkTop", "#c89a3c", 0.18, Metallic=0.75))
    pem = kure_agi("celenkTop2", 0.017, mat_duz("celenkTop2", "#d98aa6", 0.2, Metallic=0.4))
    for i in range(18):
        f = math.tau * (i + 0.3) / 18
        kopya("top", kir if i % 2 else pem, Matrix.Translation(merkez + Vector((R * math.cos(f), -0.05, R * math.sin(f)))))


def koltuk(k, don):
    """Sade berjer: gerçek ölçü (75 × 78 × 90 cm)"""
    kumas = mat_duz("kumas", "#8d7a63", 0.95)
    kumas.node_tree.nodes["Principled BSDF"].inputs["Sheen Weight"].default_value = 0.35
    ayak = mat_ahsap("ayak", "#4a2f1c", "#7a5232", 0, derz=0, cila=0.2)
    R = Matrix.Rotation(don, 3, "Z")
    for b, c, p in (((0.55, 0.6, 0.2), (0, -0.03, 0.27), 0.03), ((0.53, 0.56, 0.13), (0, -0.05, 0.43), 0.05), ((0.72, 0.17, 0.66), (0, 0.3, 0.56), 0.07),
                    ((0.12, 0.66, 0.42), (-0.32, -0.03, 0.39), 0.055), ((0.12, 0.66, 0.42), (0.32, -0.03, 0.39), 0.055)):
        o = kutu("koltuk", b, k + R @ Vector(c), don, kumas, p)
        o.modifiers["pah"].segments = 8
        for pg in o.data.polygons:
            pg.use_smooth = True
    for sx in (-1, 1):
        for sy in (-1, 1):
            silindir("ayak", 0.014, 0.18, k + R @ Vector((sx * 0.27, sy * 0.27, 0)), ayak, r2=0.022)
    o = kutu("kirlent", (0.38, 0.12, 0.38), k + R @ Vector((0.03, 0.14, 0.66)), don, mat_duz("kirlent", "#d59ab0", 0.9), 0.05)
    o.modifiers["pah"].segments = 8
    o.rotation_euler = (math.radians(-14), math.radians(6), don)


def sahne_dev():
    kok, _, H = asker("pembe", (0.02, 0, 0), math.radians(8))
    zemin = mat_ahsap("parke", "#6a472c", "#a5764b", math.pi / 2, derz=0.14, cila=0.25)
    kutu("zemin", (8, 8, 0.04), Vector((0, 0, -0.02)), 0, zemin, 0)
    y = 0.42
    kutu("duvar", (8, 0.1, 3), Vector((0, y + 0.05, 1.5)), 0, mat_duvar("duvar", (0.5, 0.45, 0.38, 1)), 0)
    kutu("supurge", (8, 0.02, 0.1), Vector((0, y - 0.01, 0.05)), 0, mat_duz("supurge", "#e6e0d4", 0.45), 0.004)
    kapi(-0.62, y)
    dallar = yeni_dallar()
    celenk(Vector((-0.62, y - 0.05, 1.5)), 0.19, dallar)
    koltuk(Vector((0.78, 0.0, 0)), math.radians(-24))
    kutu("paspas", (0.8, 0.5, 0.012), Vector((-0.62, 0.05, 0.006)), 0, mat_duz("paspas", "#7a2f38", 0.98), 0.005)
    isik_alan("ana", Vector((-1.5, -2.2, 2.3)), Vector((0, 0, 0.6)), 1.3, 120, (1.0, 0.88, 0.72))
    isik_alan("lamba", Vector((1.5, -0.3, 1.9)), Vector((0.2, 0, 0.6)), 0.5, 32, (1.0, 0.72, 0.42))
    isik_alan("dolgu", Vector((1.6, -2.4, 0.9)), Vector((0, 0, 0.6)), 1.6, 28, SERIN)
    dunya("#ffe6c8", 0.12)
    bak(Vector((0.2, -3.4, 1.05)), Vector((-0.06, 0, 0.73)), 66, 5.6, (0, -0.1, 0.6))


def sahne_paletler():
    ahsap_masa(2.6, 0.95)
    oda(y=1.6)
    agac(Vector((0.05, 1.0, -0.85)), 2.0, 0.72, isik=20)
    for i, p in enumerate(("lacivert-masa", "pembe-masa", "klasik", "isimli", "kar")):
        x = (i - 2) * 0.108
        asker(p, (x, 0.03 * abs(i - 2) - 0.02, 0), math.radians(-4 * (i - 2)))
    isik_alan("ana", Vector((-0.8, -1.2, 0.9)), Vector((0, 0, 0.12)), 0.8, 22, (1.0, 0.88, 0.72))
    isik_alan("kenar", Vector((0.9, 0.6, 0.65)), Vector((0, 0, 0.15)), 0.4, 9, (1.0, 0.72, 0.42))
    isik_alan("dolgu", Vector((0.9, -1.2, 0.4)), Vector((0, 0, 0.12)), 1.0, 7, SERIN)
    dunya("#ffdcb0", 0.06)
    bak(Vector((0.0, -1.36, 0.29)), Vector((0, 0, 0.128)), 88, 5.6, (0, -0.02, 0.13))


def sahne_parcalar():
    kok, liste, H = asker("lacivert", (0, 0, 0), math.radians(24))
    for o, p, patla, _ in liste:
        o.location = patla
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o, *_ in liste for c in o.bound_box]
    zu, xs = max(v.z for v in pts), [v.x for v in pts]
    fon = mat_duvar("fon", (0.42, 0.36, 0.29, 1))
    kutu("zemin", (12, 12, 0.02), Vector((0, 0, -0.01)), 0, fon, 0)
    kutu("fon", (12, 0.02, 8), Vector((0, 2.6, 3)), 0, fon, 0)
    isik_alan("ana", Vector((-1.7, -2.4, 2.2)), Vector((0, 0, 0.6)), 1.3, 120, (1.0, 0.92, 0.8))
    isik_alan("kenar", Vector((1.7, 1.2, 1.6)), Vector((0, 0, 0.6)), 0.6, 40, (1.0, 0.76, 0.48))
    isik_alan("dolgu", Vector((1.8, -2.0, 0.8)), Vector((0, 0, 0.6)), 1.6, 36, SERIN)
    dunya("#ffeeda", 0.2)
    m = Vector(((min(xs) + max(xs)) / 2, 0, zu / 2))
    uz = zu * 0.5 / (0.94 * 18 / 85)
    bak(m + Vector((0, -uz, 0.16 * uz)), m, 85, 16)


def sahne_isim():
    kok, _, H = asker("isimli", (0, 0, 0), math.radians(-10))
    ahsap_masa()
    oda(y=1.6)
    agac(Vector((-0.4, 0.85, -0.8)), 1.8, 0.66)
    dal_susu(Vector((0.13, 0.1, 0)), 8, 0.08, 0.04, yeni_dallar())
    isik_alan("ana", Vector((-0.42, -0.45, 0.42)), Vector((0, 0, 0.03)), 0.28, 5.0, SICAK)
    isik_alan("yalayan", Vector((0.42, -0.2, 0.2)), Vector((0, -0.03, 0.02)), 0.16, 2.0, (1.0, 0.76, 0.48))
    isik_alan("dolgu", Vector((0.4, -0.7, 0.2)), Vector((0, 0, 0.05)), 0.5, 1.4, SERIN)
    dunya("#ffdcb0", 0.06)
    m = Vector((0.002, -0.029, 0.021))
    bak(m + Vector((-0.06, -0.3, 0.08)), m, 110, 14, (-0.005, -0.0285, 0.015))


# ---------------------------------------------------------------- ANİMASYON
def yumusak(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def anim():
    """24 kare/sn, 7,5 sn: patlatılmış parçalar alttan üste birleşir; sonra asker, kamera
    yay çizerken bir tam tur döner (arkası da görünür)."""
    N = 180
    kok, liste, H = asker("klasik")
    ahsap_masa(3.2, 1.7, y=0.1)
    oda(y=2.2)
    agac(Vector((-0.24, 1.5, -0.8)), 2.1, 0.76)
    isik_alan("ana", Vector((-0.75, -1.05, 0.95)), Vector((0, 0, 0.13)), 0.7, 19, (1.0, 0.86, 0.68))
    isik_alan("kenar", Vector((0.75, 0.6, 0.6)), Vector((0, 0, 0.15)), 0.35, 9, (1.0, 0.72, 0.42))
    isik_alan("dolgu", Vector((0.8, -1.1, 0.4)), Vector((0, 0, 0.12)), 0.9, 6, SERIN)
    dunya("#ffdcb0", 0.06)
    # Aynı parçanın renkleri birlikte iner; sıra montaj yüksekliğine göre
    ad_z = {}
    for o, p, patla, z in liste:
        ad_z.setdefault(p["ad"], []).append(z + (0.012 if abs(patla.y) > abs(patla.z) else 0))
    sira = sorted(ad_z, key=lambda a: sum(ad_z[a]) / len(ad_z[a]))
    BAS, SON_, SURE = 10, 104, 20
    basla = {a: BAS + (SON_ - SURE - BAS) * i / max(1, len(sira) - 1) for i, a in enumerate(sira)}
    zTop = max((o.location + pt).z + z for o, _, pt, z in liste)

    def kare(f):
        for o, p, patla, _ in liste:
            t = yumusak((f - basla[p["ad"]]) / SURE)
            o.location = patla * (1 - t)
        g = yumusak((f - 30) / 80)  # patlatılmış boydan bütün askere yaklaşma
        a = math.radians(-15 + 27 * yumusak(f / N))
        uz = zTop / 0.74 / (36 / 85) * (1 - g) + 0.76 * g
        mz = zTop * 0.53 * (1 - g) + 0.12 * g
        kok.rotation_euler = (0, 0, math.radians(-4 + 360 * yumusak((f - 106) / (N - 4 - 106))))
        goz = Vector((uz * math.sin(a), -uz * math.cos(a), mz + 0.1 + 0.05 * g))
        bak(goz, Vector((0, 0, mz)), 85, 4.5)

    secili = os.environ.get("ADJY_KARELER")
    for f in (map(int, secili.split(",")) if secili else range(1, N + 1)):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        kare(f)
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if KIP == "anim":
    sc.render.use_persistent_data = True
    anim()
else:
    {"ana": sahne_ana, "yuz": sahne_yuz, "dev": sahne_dev, "paletler": sahne_paletler, "parcalar": sahne_parcalar, "isim": sahne_isim}[KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
