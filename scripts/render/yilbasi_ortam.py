# -*- coding: utf-8 -*-
"""Yılbaşı sahnesi: ışıklı çam, hediye paketleri, kamera ve çizim ayarları.

İçe aktarınca boş bir sahne açar: nesne kurmadan önce aktarın. Kullananlar:
asker_blender.py, hediye_blender.py. Örnek sayısı, boy ve pozlama onlarda.
"""
import math
import random

import bpy
from mathutils import Matrix, Vector

from ortam import kutu, mat_duz, rgb, silindir

rnd = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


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
sc.render.image_settings.file_format = "PNG"

SICAK, SERIN = (1.0, 0.83, 0.62), (0.82, 0.9, 1.0)
