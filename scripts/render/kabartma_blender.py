# -*- coding: utf-8 -*-
"""Kağıt kabartma mührü: ürün kareleri ve kapanma animasyonu (Blender 4.x, Cycles).

    blender -b -P scripts/render/kabartma_blender.py -- <klasör> <paket> <kip> <çıktı>

<klasör>/<paket>-alt.stl, -ust.stl, -kagit.stl ve <paket>.json aracın dışa aktarımıdır
(mm, print-in-place açık konum: alt plaka y<0, üst plaka y>0, menteşe ekseni X boyunca
y=0, z=T). Kip: "kapali" | "acik" | "kagit" | "anim". anim kipinde <çıktı> kare
klasörüdür (####.png), diğerlerinde tek .png dosyası.
"""
import json, math, os, sys

import bpy
from mathutils import Vector

arg = sys.argv[sys.argv.index("--") + 1:]
KLASOR, PAKET, KIP, CIKTI = arg[0], arg[1], arg[2], arg[3]
BOY = int(os.environ.get("ADJY_BOY", 1100))
ORNEK = int(os.environ.get("ADJY_ORNEK", 64))
MM = 0.001

with open(os.path.join(KLASOR, PAKET + ".json"), encoding="utf-8") as f:
    J = json.load(f)
T = float(J["T"])
YC = float(J["yCenter"])
EKSEN_Z = float(J.get("hingeAxisZ", T))
RENK = J.get("renkler", {})


def srgb(h, a=1.0):
    h = h.lstrip("#")
    def lin(c):
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), a)


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.unit_settings.scale_length = 1.0


def malzeme(ad, renk, puruz=0.5, kagit=False, ahsap=False):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = srgb(renk)
    p.inputs["Roughness"].default_value = puruz
    if kagit or ahsap:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        if ahsap:
            w = nt.nodes.new("ShaderNodeTexWave")
            w.inputs["Scale"].default_value = 45.0
            w.inputs["Distortion"].default_value = 1.2
            w.inputs["Detail"].default_value = 3.0
            nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
            cr = nt.nodes.new("ShaderNodeValToRGB")
            cr.color_ramp.elements[0].color = srgb("#5c3d28")
            cr.color_ramp.elements[1].color = srgb("#6f4b32")
            nt.links.new(w.outputs["Fac"], cr.inputs["Fac"])
            nt.links.new(cr.outputs["Color"], p.inputs["Base Color"])
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 900.0 if kagit else 120.0
        n.inputs["Detail"].default_value = 8.0
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = 0.08 if kagit else 0.05
        b.inputs["Distance"].default_value = 0.0002
        nt.links.new(n.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    else:
        # PLA katman çizgileri: z'ye bağlı ince dalga
        tc = nt.nodes.new("ShaderNodeTexCoord")
        w = nt.nodes.new("ShaderNodeTexWave")
        w.wave_type = "BANDS"
        w.bands_direction = "Z"
        w.inputs["Scale"].default_value = 1.0 / (0.16 * MM) / 6.283
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = 0.12
        b.inputs["Distance"].default_value = 0.00004
        nt.links.new(w.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def stl(ad, dosya, mat):
    bpy.ops.wm.stl_import(filepath=os.path.join(KLASOR, dosya))
    o = bpy.context.selected_objects[0]
    o.name = ad
    o.scale = (MM, MM, MM)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
    o.data.materials.append(mat)
    return o


m_alt = malzeme("alt", RENK.get("alt", "#2d2f36"), 0.45)
m_ust = malzeme("ust", RENK.get("ust", RENK.get("alt", "#2d2f36")), 0.45)
m_kagit = malzeme("kagit", RENK.get("kagit", "#e4d9c5"), 0.9, kagit=True)

alt = stl("alt", PAKET + "-alt.stl", m_alt)
ust = stl("ust", PAKET + "-ust.stl", m_ust)
kagit = stl("kagit", PAKET + "-kagit.stl", m_kagit)

# Menteşe pivotu: üst plaka X ekseni boyunca (0, 0, EKSEN_Z) etrafında döner
pivot = bpy.data.objects.new("pivot", None)
sc.collection.objects.link(pivot)
pivot.location = (0, 0, EKSEN_Z * MM)
bpy.context.view_layer.update()
ust.parent = pivot
ust.matrix_parent_inverse = pivot.matrix_world.inverted()

# Kâğıt: alt plakanın ortasına, kalıbın üstüne
kb = [kagit.matrix_world @ Vector(c) for c in kagit.bound_box]
kmin = Vector((min(v.x for v in kb), min(v.y for v in kb), min(v.z for v in kb)))
kmax = Vector((max(v.x for v in kb), max(v.y for v in kb), max(v.z for v in kb)))
kmerk = (kmin + kmax) / 2
ab = [alt.matrix_world @ Vector(c) for c in alt.bound_box]
ust_yuz = max(v.z for v in ab)
# Kalıp yüzü: plaka + kabartma (menteşe boğumları sınır kutusunu yükseltir, kullanılmaz)
kalip_z = (T + float(J.get("kabartma", 1.0))) * MM
kagit_yer = Vector((0, -YC * MM, kalip_z - 0.45 * MM))
kagit.location += Vector((kagit_yer.x - kmerk.x, kagit_yer.y - kmerk.y, kagit_yer.z - kmin.z))
kagit_kalin = kmax.z - kmin.z

# Düz kâğıt (basılmadan önce): kabartmalı kâğıdın tabanı kadar ince kutu
bpy.ops.mesh.primitive_cube_add(size=1)
duz = bpy.context.active_object
duz.name = "kagit-duz"
duz.scale = ((kmax.x - kmin.x), (kmax.y - kmin.y), 0.3 * MM)
bpy.ops.object.transform_apply(scale=True)
duz.location = kagit.location.copy()
duz.location.x = kagit_yer.x
duz.location.y = kagit_yer.y
duz.location.z = kalip_z + 0.15 * MM
duz.data.materials.append(m_kagit)

# Masa
bpy.ops.mesh.primitive_plane_add(size=2.0, location=(0, 0, -0.0002))
masa = bpy.context.active_object
masa.data.materials.append(malzeme("masa", "#6b4a33", 0.55, ahsap=True))

# Dünya: yumuşak sıcak ortam
dunya = bpy.data.worlds.new("dunya")
sc.world = dunya
dunya.use_nodes = True
dunya.node_tree.nodes["Background"].inputs["Color"].default_value = srgb("#e9e1d4")
dunya.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.12


def isik(ad, konum, hedef, boyut, guc, renk="#fff3e2"):
    l = bpy.data.lights.new(ad, "AREA")
    l.size = boyut
    l.energy = guc
    l.color = srgb(renk)[:3]
    o = bpy.data.objects.new(ad, l)
    sc.collection.objects.link(o)
    o.location = konum
    d = Vector(hedef) - Vector(konum)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o


R = max(float(J["W"]), float(J["L"])) * MM
isik("pencere", (-4 * R, -1.5 * R, 3.2 * R), (0, 0, 0), 2.5 * R, 700 * R * R)
isik("dolgu", (3.5 * R, 2.5 * R, 2.5 * R), (0, 0, 0), 3 * R, 160 * R * R, "#e8eeff")
yalayan = isik("yalayan", (0, -6 * R, 0.6 * R), (0, -YC * MM, 0), 1.2 * R, 0)  # kâğıt yakın planında açılır

kam_v = bpy.data.cameras.new("kam")
kam_v.lens = 70
kam_v.clip_start = 0.001
kam_v.dof.use_dof = True
kam_v.dof.aperture_fstop = 5.6
kam = bpy.data.objects.new("kam", kam_v)
sc.collection.objects.link(kam)
sc.camera = kam
hedef = bpy.data.objects.new("hedef", None)
sc.collection.objects.link(hedef)
kam_v.dof.focus_object = hedef
iz = kam.constraints.new("TRACK_TO")
iz.target = hedef
iz.track_axis = "TRACK_NEGATIVE_Z"
iz.up_axis = "UP_Y"


def bak(goz, merkez):
    kam.location = goz
    hedef.location = merkez


def kapak_aci(derece):
    pivot.rotation_euler = (math.radians(derece), 0, 0)


sc.render.engine = "CYCLES"
sc.cycles.samples = ORNEK
sc.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = "GPU"
except Exception:
    pass
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "Medium High Contrast"
sc.view_settings.exposure = -0.6
sc.render.resolution_x = BOY
sc.render.resolution_y = BOY
sc.render.image_settings.file_format = "PNG"

alt_merk = Vector((0, -YC * MM, ust_yuz))
genel = Vector((0, 0, T * MM))

if KIP == "kapali":
    kapak_aci(180)
    duz.hide_render = True
    kagit.location.x += 1.15 * float(J["W"]) * MM  # kabartmalı kart yanında
    kagit.location.z -= kagit_yer.z - 0.0001  # masaya iner
    m = (alt_merk + Vector((0.55 * float(J["W"]) * MM, 0, 0)))
    bak(m + Vector((-1.2 * R, -2.6 * R, 1.9 * R)), m)
    kam_v.dof.aperture_fstop = 16.0
elif KIP == "acik":
    kapak_aci(0)
    duz.hide_render = True
    kagit.hide_render = True
    bak(genel + Vector((0.9 * R, -2.4 * R, 3.1 * R)), genel)
elif KIP == "kagit":
    kapak_aci(0)
    for o in sc.objects:
        if o.type == "MESH" and o not in (kagit, masa):
            o.hide_render = True
    kagit.location.z -= kagit_yer.z
    yalayan.data.energy = 260 * R * R
    m = alt_merk.copy()
    m.z = kagit_kalin
    bak(m + Vector((0.35 * R, -1.7 * R, 1.45 * R)), m)
    kam_v.dof.aperture_fstop = 11.0

if KIP != "anim":
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

# ---------- Animasyon: 24 kare/sn, 6,5 sn ----------
sc.render.fps = 24
sc.frame_start, sc.frame_end = 1, 156
sc.render.filepath = os.path.join(CIKTI, "####")
D = float(J["L"]) * MM

# Kâğıt girişi: giriş kenarından (−Y) kayarak gelir
def kare(obje, yol, f, deger):
    setattr(obje, yol, deger)
    obje.keyframe_insert(data_path=yol, frame=f)

kagit.hide_render = True
kagit.keyframe_insert("hide_render", frame=1)
duz.hide_render = False
duz.keyframe_insert("hide_render", frame=1)
d0 = duz.location.copy()
kare(duz, "location", 1, d0 + Vector((0, -1.3 * D, 0)))
kare(duz, "location", 28, d0)
# Kapak: 0° açık → 180° kapalı (kâğıdın üstüne)
kare(pivot, "rotation_euler", 30, (0, 0, 0))
kare(pivot, "rotation_euler", 62, (math.radians(180), 0, 0))
kare(pivot, "rotation_euler", 74, (math.radians(180), 0, 0))
kare(pivot, "rotation_euler", 104, (0, 0, 0))
# Kapak kapanınca kâğıt kabartmalıya döner
duz.hide_render = True
duz.keyframe_insert("hide_render", frame=66)
kagit.hide_render = False
kagit.keyframe_insert("hide_render", frame=66)
k0 = kagit.location.copy()
kare(kagit, "location", 106, k0)
kare(kagit, "location", 120, k0 + Vector((0, -1.25 * D, 0)))  # plakadan kayar
kare(kagit, "location", 128, k0 + Vector((0, -1.25 * D, -kagit_yer.z + 0.0001)))  # masaya iner
# Kamera: genel plan → kâğıda yakın plan
g1 = genel + Vector((1.0 * R, -2.7 * R, 2.6 * R))
kare(kam, "location", 1, g1)
kare(kam, "location", 104, g1 + Vector((-0.2 * R, -0.2 * R, -0.1 * R)))
kare(hedef, "location", 1, genel)
kare(hedef, "location", 104, genel)
son = k0 + Vector((0, -1.25 * D, -kagit_yer.z + kagit_kalin))
kare(kam, "location", 140, son + Vector((0.4 * R, -1.8 * R, 1.5 * R)))
kare(hedef, "location", 140, son)
kare(kam, "location", 156, son + Vector((0.32 * R, -1.62 * R, 1.35 * R)))
kare(hedef, "location", 156, son)
kare(yalayan.data, "energy", 104, 0.0)
kare(yalayan.data, "energy", 130, 260 * R * R)
for o in (pivot, duz, kagit, kam, hedef):
    if o.animation_data and o.animation_data.action:
        for fc in o.animation_data.action.fcurves:
            for k in fc.keyframe_points:
                k.interpolation = "BEZIER"
                k.easing = "EASE_IN_OUT"
secili = os.environ.get("ADJY_KARELER")
if secili:  # deneme: yalnız seçilen kareler
    for f in map(int, secili.split(",")):
        sc.frame_set(f)
        sc.render.filepath = os.path.join(CIKTI, "%04d.png" % f)
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
