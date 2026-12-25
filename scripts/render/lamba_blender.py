# -*- coding: utf-8 -*-
"""Modüler sarkıt lamba: ürün kareleri ve montaj animasyonu (Blender 4.x, Cycles).

    blender -b -P scripts/render/lamba_blender.py -- <klasör> <paket> <kip> <çıktı>

Girdi aracın kendi dışa aktarımıdır (window.__ADJY_MS.blender()): <paket>.json,
<paket>-kat<N>.stl (montaj duruşu), -kat<N>-baski.stl (baskı duruşu), -duy.stl,
-ampul.stl, -taban.stl. mm, Z yukarı, duyun abajur bileziği orijinde.

Kip: aksam   → yemek masasının üstünde, yanık (ana kare)
     gunduz  → gündüz ışığında, sönük
     gece    → duvara yakın, yanık: delik deseni duvara vurur
     yakin   → yanık, yakın plan
     parcalar→ abajurlar masada, ampulle yan yana
     anim    → abajurlar sırayla takılır, ışık yanar; <çıktı> kare klasörüdür
Ortam: ADJY_BOY, ADJY_ORNEK, ADJY_KARELER=1,40,90 (animasyonda yalnız o kareler).
"""
import json, math, os, random, sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import ortam as O

arg = sys.argv[sys.argv.index("--") + 1:]
KLASOR, PAKET, KIP, CIKTI = arg[0], arg[1], arg[2], arg[3]
BOY = int(os.environ.get("ADJY_BOY", 1100))
ORNEK = int(os.environ.get("ADJY_ORNEK", 96))
MM = 0.001

with open(os.path.join(KLASOR, PAKET + ".json"), encoding="utf-8") as f:
    J = json.load(f)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def pla(ad, renk, gecirgen=0.22, cizgi=False):
    """İnce cidarlı PLA: yarı mat, arkadan gelen ışığın bir kısmını geçirir."""
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = O.rgb(renk)
    p.inputs["Roughness"].default_value = 0.5
    p.inputs["Specular IOR Level"].default_value = 0.35
    tr = nt.nodes.new("ShaderNodeBsdfTranslucent")
    tr.inputs["Color"].default_value = O.rgb(renk)
    k = nt.nodes.new("ShaderNodeMixShader")
    k.inputs["Fac"].default_value = gecirgen
    nt.links.new(p.outputs["BSDF"], k.inputs[1])
    nt.links.new(tr.outputs["BSDF"], k.inputs[2])
    nt.links.new(k.outputs["Shader"], nt.nodes["Material Output"].inputs["Surface"])
    if cizgi:  # katman çizgisi yalnız yakın planda seçilir
        tc = nt.nodes.new("ShaderNodeTexCoord")
        w = nt.nodes.new("ShaderNodeTexWave")
        w.bands_direction = "Z"
        w.inputs["Scale"].default_value = 1.0 / (0.2 * MM) / 6.283
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = 0.25
        b.inputs["Distance"].default_value = 0.00004
        nt.links.new(w.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def stl(ad, dosya, mat, aci=35):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.wm.stl_import(filepath=os.path.join(KLASOR, dosya))
    o = bpy.context.selected_objects[0]
    o.name = ad
    bpy.context.view_layer.objects.active = o
    o.scale = (MM, MM, MM)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(aci))
    o.data.materials.clear()
    o.data.materials.append(mat)
    return o


def kutu_al(objeler):
    bpy.context.view_layer.update()
    nok = [o.matrix_world @ Vector(c) for o in objeler for c in o.bound_box]
    return (Vector([min(v[i] for v in nok) for i in range(3)]), Vector([max(v[i] for v in nok) for i in range(3)]))


# ---------- Lamba ----------
katlar = []
for i, k in enumerate(J["katlar"]):
    dosya = "%s-kat%d%s.stl" % (PAKET, i + 1, "-baski" if KIP == "parcalar" else "")
    katlar.append(stl("kat%d" % (i + 1), dosya, pla("kat%d" % (i + 1), k["renk"], cizgi=KIP == "yakin")))

duy = stl("duy", PAKET + "-duy.stl", O.mat_duz("duy", "#ece7dc", 0.35))
taban = stl("taban", PAKET + "-taban.stl", O.mat_duz("taban", "#e8e4da", 0.35))
ampul = stl("ampul", PAKET + "-ampul.stl", O.mat_duz("ampul", "#fbf5e8", 0.25), 60)
am = ampul.data.materials[0].node_tree.nodes["Principled BSDF"]
am.inputs["Emission Color"].default_value = O.rgb("#ffca86")
am.inputs["Emission Strength"].default_value = 0.0

amp_merkez = Vector(J["ampul"]["merkez"]) * MM
nl = bpy.data.lights.new("nokta", "POINT")
nl.shadow_soft_size = 0.004
nl.color = O.rgb("#ffd79e" if KIP in ("aksam", "anim") else "#ffc684")[:3]
nl.energy = 0.0
nokta = bpy.data.objects.new("nokta", nl)
sc.collection.objects.link(nokta)
nokta.location = amp_merkez
# Işığı nokta verir; cam onu gölgelemez, yalnız görünür parlar (delik deseni net kalsın)
ampul.visible_shadow = False
ampul.visible_diffuse = False

kablo = None
if KIP != "parcalar":
    kablo = O.silindir("kablo", 0.003, 1.6, Vector((0, 0, J["kablo"]["alt"] * MM - 0.002)), O.mat_duz("kablo", J["kablo"]["renk"], 0.55), kose=24)

mn, mx = kutu_al(katlar)
mn.z = min(mn.z, (J["ampul"]["merkez"][2] - J["ampul"]["cap"] / 2) * MM)
merkez = (mn + mx) / 2
R = max(mx.x - mn.x, mx.z - mn.z) * 0.5

dunya = bpy.data.worlds.new("dunya")
sc.world = dunya
dunya.use_nodes = True
arka = dunya.node_tree.nodes["Background"]

sc.render.engine = "CYCLES"
sc.cycles.samples = ORNEK
sc.cycles.use_denoising = True
sc.cycles.denoising_use_gpu = True
sc.cycles.sample_clamp_indirect = 8
sc.cycles.max_bounces = 10
sc.cycles.diffuse_bounces = 6
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != "CPU"
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU yok:", e)
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Punchy"
sc.render.resolution_x = sc.render.resolution_y = BOY
sc.render.image_settings.file_format = "PNG"

kv = bpy.data.cameras.new("kam")
kv.clip_start = 0.001
kam = bpy.data.objects.new("kam", kv)
sc.collection.objects.link(kam)
sc.camera = kam
hedef = bpy.data.objects.new("hedef", None)
sc.collection.objects.link(hedef)
iz = kam.constraints.new("TRACK_TO")
iz.target = hedef
iz.track_axis = "TRACK_NEGATIVE_Z"
iz.up_axis = "UP_Y"


def bak(goz, m, odak=55, f=None):
    kam.location, hedef.location = goz, m
    kv.lens = odak
    if f:
        kv.dof.use_dof = True
        kv.dof.focus_distance = (Vector(goz) - Vector(m)).length
        kv.dof.aperture_fstop = f


GUC = {"pencere": 0.0, "dolgu": 0.0, "dunya": 0.0}


def yak(a, watt=9.0):
    """a: 0 sönük, 1 yanık"""
    nl.energy = watt * a
    am.inputs["Emission Strength"].default_value = 9.0 * a


def duvar(y, renk):
    return O.kutu("duvar", (7, 0.04, 4), Vector((0, y + 0.02, 0)), 0, O.mat_duvar("duvar", O.rgb(renk)), 0)


def oda(masa_z, duvar_y, duvar_renk="#c9b49a", esya=True, donuk=False):
    """Yemek köşesi: yuvarlak ahşap masa, arkada duvar; masada küçük eşyalar."""
    rnd = random.Random(5)
    duvar(duvar_y, duvar_renk)
    ahsap = O.mat_ahsap("masa", "#6b4526", "#b07c48", 0.15, cila=0.18)
    m = O.silindir("masa", 0.62, 0.032, Vector((0, 0.12, masa_z - 0.032)), ahsap, kose=160)
    mod = m.modifiers.new("pah", "BEVEL")
    mod.width, mod.segments, mod.limit_method = 0.006, 3, "ANGLE"
    O.kutu("zemin", (7, 7, 0.02), Vector((0, 0, masa_z - 0.76)), 0, O.mat_duz("zemin", "#4a3a2e", 0.6), 0)
    if esya:
        O.bitki(Vector((-0.27, 0.36, masa_z)), 1.0, rnd, "#d8cdbb")
        O.kitaplar(Vector((0.27, 0.34, masa_z)), 0.25, rnd)
        if KIP != "anim":
            O.kupa(Vector((0.15, 0.1, masa_z)), -0.5)


def alan(ad, konum, hedefi, boyut, guc, renk):
    return O.isik_alan(ad, Vector(konum), Vector(hedefi), boyut, guc, O.rgb(renk)[:3])


def masa_isigi(masa_z, guc=2.2):
    """Ampulün masaya ve duvara düşürdüğü ışığın payı: abajurun içi patlamadan oda ısınır"""
    l = O.isik_alan("masaIsigi", Vector((0, 0, mn.z - 0.012)), Vector((0, 0, masa_z)), 0.09, guc, O.rgb("#ffbd74")[:3])
    l.visible_camera = False
    return l


def dunya_ayar(renk, guc):
    arka.inputs["Color"].default_value = O.rgb(renk)
    arka.inputs["Strength"].default_value = guc


# ---------- Kipler ----------
if KIP == "aksam":
    masa_z = mn.z - 0.27
    oda(masa_z, 0.85)
    dunya_ayar("#8fa0bf", 0.16)
    alan("pencere", (-1.9, -0.9, 0.6), (0, 0.2, -0.1), 1.0, 9, "#cfc3cf")  # mavi ışıkta mor abajur lacivert görünüyordu
    alan("sicak", (1.6, -1.5, 0.7), (0, 0.2, -0.2), 1.2, 10, "#ffd2a0")
    yak(1, 1.7)
    masa_isigi(masa_z)
    sc.view_settings.exposure = 0.95
    m = Vector((0, 0, merkez.z - 0.048))
    bak(m + Vector((0.16, -1.42, 0.07)), m, 90, 5.6)
elif KIP == "gunduz":
    duvar(0.42, "#b98f6e")
    dunya_ayar("#f3efe8", 0.42)
    alan("pencere", (-1.7, -1.1, 0.9), merkez, 0.5, 46, "#fff0da")
    alan("dolgu", (1.5, -1.6, 0.1), merkez, 1.4, 7, "#e6ecf7")
    sc.view_settings.exposure = 1.15
    m = merkez + Vector((0, 0, 0.022))
    bak(m + Vector((0.3, -6.6 * R - 0.12, -0.12 * R)), m, 82)
elif KIP == "gece":
    duvar(0.2, "#cbb9a2")
    dunya_ayar("#6f7d99", 0.05)
    alan("dolgu", (-1.4, -1.6, 0.5), merkez, 1.4, 2.5, "#9fb2d6")
    yak(1, 7)
    sc.view_settings.exposure = 0.7
    m = merkez + Vector((0, 0, 0.03))
    bak(m + Vector((0.42, -8.2 * R - 0.12, -0.1 * R)), m, 62)
elif KIP == "yakin":
    duvar(0.7, "#8d7560")
    dunya_ayar("#8fa0bf", 0.12)
    alan("yan", (-0.8, -0.7, 0.35), merkez, 0.4, 5, "#dfe6f5")
    yak(1, 4.5)
    sc.view_settings.exposure = 0.7
    m = merkez + Vector((0.012, -0.03, 0.004))
    bak(m + Vector((-0.17, -0.47, -0.06)), m, 70, 8)
elif KIP == "parcalar":
    # Baskı duruşu: flanş masada, ağzı yukarıda; ampul ve duy önde
    aras = 0.025
    x = 0.0
    sirali = sorted(katlar, key=lambda o: -(o.bound_box[6][0] - o.bound_box[0][0]))
    genis = []
    for o in sirali:
        a, b = kutu_al([o])
        o.location += Vector((x - a.x, -(a.y + b.y) / 2, -a.z))
        genis.append((x, b.x - a.x))
        x += b.x - a.x + aras
    a, b = kutu_al(sirali)
    for o in sirali:
        o.location.x -= (a.x + b.x) / 2
    a, b = kutu_al(sirali)
    onde = a.y - 0.055
    duy.rotation_euler = (math.radians(90), 0, math.radians(24))
    da, db = kutu_al([duy])
    duy.location += Vector((-0.09 - (da.x + db.x) / 2, onde - (da.y + db.y) / 2, -da.z))
    for o in (ampul, taban):
        o.rotation_euler = (math.radians(-90), 0, math.radians(38))
    da, db = kutu_al([ampul, taban])
    for o in (ampul, taban):
        o.location += Vector((0.08 - (da.x + db.x) / 2, onde - (da.y + db.y) / 2, -da.z))
    ampul.visible_shadow = ampul.visible_diffuse = True
    ahsap = O.mat_ahsap("masa", "#8a6240", "#c99f6c", 0.0, derz=0, cila=0.15)
    O.kutu("masa", (3, 2.4, 0.04), Vector((0, 0.35, -0.02)), 0, ahsap, 0.004)
    dunya_ayar("#f3efe8", 0.4)
    alan("pencere", (-1.3, -0.4, 1.1), (0, 0, 0), 0.6, 24, "#fff1de")
    alan("dolgu", (1.4, -1.2, 0.8), (0, 0, 0), 1.2, 6, "#e6ecf7")
    sc.view_settings.exposure = 1.05
    m = Vector(((a.x + b.x) / 2 + 0.012, (a.y + b.y) / 2 - 0.03, 0.03))
    w = b.x - a.x
    bak(m + Vector((0.04, -1.4 * w, 1.28 * w)), m, 62)

if KIP != "anim":
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

# ---------- Animasyon (7 sn): duy → abajurlar → ampul → ışık yanar ----------
sc.render.fps = 24
KARE = 168
sc.frame_start, sc.frame_end = 1, KARE
sc.render.filepath = os.path.join(CIKTI, "####")
sc.render.use_persistent_data = True
oda(mn.z - 0.27, 0.6)
pen = alan("pencere", (-1.7, -1.2, 0.9), merkez, 0.7, 30, "#fff0dc")
dol = alan("dolgu", (1.5, -1.6, 0.3), merkez, 1.4, 9, "#e6ecf7")
dunya_ayar("#e6e2da", 0.35)


def kare(obje, yol, f, deger):
    setattr(obje, yol, deger)
    obje.keyframe_insert(data_path=yol, frame=f)


# Takma sırası: en üstteki flanş önce. Parçalar masada bekler, duyun altına kayar, yukarı çıkar.
sira = [o for o, _ in sorted(zip(katlar, J["katlar"]), key=lambda t: -t[1]["flans"])]
MASA = mn.z - 0.27
YERLER = [(-0.2, -0.02), (0.21, 0.0), (0.0, 0.2)]


def cikar(objeler, yer, bas, sure):
    """Masadaki yerinden (yer) montaj konumuna"""
    a, _ = kutu_al(objeler)
    dz = MASA - a.z
    for o in objeler:
        kare(o, "location", 1, Vector((yer[0], yer[1], dz)))
        kare(o, "location", bas, Vector((yer[0], yer[1], dz)))
        kare(o, "location", bas + sure // 2, Vector((0, 0, dz * 0.72)))
        kare(o, "location", bas + sure, Vector((0, 0, 0)))
        kare(o, "rotation_euler", bas + sure // 2, (0, 0, math.radians(-40)))
        kare(o, "rotation_euler", bas + sure, (0, 0, 0))


for i, o in enumerate(sira):
    cikar([o], YERLER[i], 8 + i * 22, 28)
son = 8 + (len(sira) - 1) * 22 + 28
cikar([ampul, taban], (0.02, -0.17), son - 10, 26)
son += 16

for f, a in ((son + 4, 0.0), (son + 26, 1.0)):
    yak(a, 3.2)
    pen.data.energy = 30 - 23 * a
    dol.data.energy = 9 - 6 * a
    dunya_ayar("#e6e2da", 0.35 - 0.24 * a)
    sc.view_settings.exposure = 0.65 + 0.15 * a
    nl.keyframe_insert("energy", frame=f)
    am.inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
    pen.data.keyframe_insert("energy", frame=f)
    dol.data.keyframe_insert("energy", frame=f)
    arka.inputs["Strength"].keyframe_insert("default_value", frame=f)
    sc.keyframe_insert("view_settings.exposure", frame=f)

m = Vector((0, 0, merkez.z - 0.03))
kv.lens = 62
for f in (1, KARE):
    t = (f - 1) / (KARE - 1)
    aci = math.radians(-13 + 30 * t)
    u = 1.32 - 0.12 * t
    kare(kam, "location", f, m + Vector((math.sin(aci) * u, -math.cos(aci) * u, 0.1 - 0.16 * t)))
hedef.location = m

secili = os.environ.get("ADJY_KARELER")
if secili:
    for f in map(int, secili.split(",")):
        sc.frame_set(f)
        sc.render.filepath = os.path.join(CIKTI, "%04d.png" % f)
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
