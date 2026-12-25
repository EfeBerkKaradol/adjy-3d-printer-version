# -*- coding: utf-8 -*-
"""Modüler şarap rafı: ürün kareleri ve kurulum animasyonu (Blender 4.x, Cycles).

    blender -b -P scripts/render/sarap_blender.py -- <klasör> <paket> <kip> <çıktı>

<klasör>/<paket>.json ile <paket>-modul-N.stl ve <paket>-yazi.stl aracın dışa
aktarımıdır (window.__ADJY_SR.blender()): modül yerel duruşta, mm; x sağa, y arkaya
(0 = ön yüz), z yukarı, şişe ekseni z = 0. <klasör>/etiket.png şişe etiketi.
Kip: "mutfak" (dolu raf tezgâhta) | "kilit" (üst modül kilide inerken, yakın) |
"parcalar" (modüller yan yana) | "yazi" (isimlik yakından) | "anim".
anim kipinde <çıktı> kare klasörüdür. ADJY_KARELER=1,40,90: yalnız o kareler (deneme).
Şişeler gerçek ölçüde burada çizilir; ürünün parçası değildir.
"""
import json
import math
import os
import random
import sys

sys.dont_write_bytecode = True
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortam as O  # noqa: E402

arg = sys.argv[sys.argv.index("--") + 1:]
KLASOR, PAKET, KIP, CIKTI = arg[:4]
BOY = int(os.environ.get("ADJY_BOY", 1100))
ORNEK = int(os.environ.get("ADJY_ORNEK", 96))
MM = 0.001
with open(os.path.join(KLASOR, PAKET + ".json"), encoding="utf-8") as f:
    J = json.load(f)
D, S = J["D"] * MM, J["s"] * MM
SISE = J["sise"]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


# ---------------------------------------------------------------- malzemeler
def pla(ad, renk):
    """PLA: yarı mat; katman çizgileri baskı yönünde (rafta derinlik, y); kenarlar hafif yuvarlak."""
    m = O.mat_duz(ad, renk, 0.46)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Specular IOR Level"].default_value = 0.42
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.wave_type, w.bands_direction = "BANDS", "Y"
    w.inputs["Scale"].default_value = 1.0 / (0.2 * MM) / 6.283 / 3.18
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    bv = nt.nodes.new("ShaderNodeBevel")
    bv.samples = 4
    bv.inputs["Radius"].default_value = 0.35 * MM
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.1
    b.inputs["Distance"].default_value = 0.00004
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(bv.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def cam(ad, renk, puruz=0.02):
    return O.mat_duz(ad, renk, puruz, **{"Transmission Weight": 1.0, "IOR": 1.5})


CAM_RENK = {"bordo": "#5f7f4a", "burgonya": "#8a8f4a", "sampanya": "#4f7a52"}
KAPSUL_RENK = {"bordo": "#5a1020", "burgonya": "#1d1b1a", "sampanya": "#c39a45"}


def stl(ad, dosya, mat):
    bpy.ops.wm.stl_import(filepath=os.path.join(KLASOR, dosya))
    o = bpy.context.selected_objects[0]
    o.name = ad
    o.scale = (MM, MM, MM)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(32))
    o.data.materials.clear()
    o.data.materials.append(mat)
    return o


# ---------------------------------------------------------------- dönel gövde
def donel(ad, profil, mat, kose=96):
    """[(r, z)] (mm) profilini z ekseninde çevirir; ilk ve son nokta eksende olabilir."""
    v, f, halka = [], [], []
    for r, z in profil:
        if r < 0.05:
            halka.append([len(v)])
            v.append((0, 0, z * MM))
        else:
            bas = len(v)
            for k in range(kose):
                a = 2 * math.pi * k / kose
                v.append((r * MM * math.cos(a), r * MM * math.sin(a), z * MM))
            halka.append(list(range(bas, bas + kose)))
    for a, b in zip(halka, halka[1:]):
        for k in range(kose):
            q = (k + 1) % kose
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                f.append((a[0], b[q], b[k]))
            elif len(b) == 1:
                f.append((a[k], a[q], b[0]))
            else:
                f.append((a[k], a[q], b[q], b[k]))
    me = bpy.data.meshes.new(ad)
    me.from_pydata(v, [], f)
    me.update()
    o = bpy.data.objects.new(ad, me)
    sc.collection.objects.link(o)
    me.materials.append(mat)
    for pg in me.polygons:
        pg.use_smooth = True
    return o


def yaricap(profil, z):
    for (r0, z0), (r1, z1) in zip(profil, profil[1:]):
        if z1 > z0 and z0 <= z <= z1:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return 0.0


SISE_AG = {}


def sise(ad, tip, profil, boy):
    """Boş bir nesneye bağlı şişe: cam gövde (iki yüzlü), içinde şarap, kapsül, etiket. Dip z = 0."""
    if tip not in SISE_AG:
        dis = [tuple(q) for q in profil]
        r = max(q[0] for q in dis)
        # iç yüz: gövdede 2,6 mm, dipte 5 mm et
        dolum = boy - 74
        ic = [(0, 20)] + [(r * 0.5, 14), (r - 7, 7), (r - 2.6, 13)]
        ic += [(q[0] - 2.6, q[1]) for q in dis if 14 < q[1] < boy - 30 and q[0] > 6]
        sarap = [(a - 0.02 if a else 0, b + (0.05 if a else 0.05)) for a, b in ic if b < dolum]
        rs = yaricap(dis, dolum) - 2.6
        sarap += [(rs, dolum), (0, dolum)]
        ic += [(yaricap(dis, boy - 30) - 2.6, boy - 30), (0, boy - 30)]
        kes = boy - (92 if tip == "sampanya" else 60)
        kap = [(yaricap(dis, kes) + 0.12, kes)]
        kap += [(yaricap(dis, kes + (boy - 50 - kes) * i / 6) + 0.4, kes + (boy - 50 - kes) * i / 6) for i in range(1, 6) if boy - 50 > kes]
        kap += [(a + 0.4 if a else 0, b + (0 if a else 0.35)) for a, b in dis if b > max(kes, boy - 50)]
        g = donel("sise", dis, cam("cam-" + tip, CAM_RENK[tip]))
        i_ = donel("sise-ic", list(reversed(ic)), g.data.materials[0])
        s_ = donel("sarap", sarap, O.mat_duz("sarap", "#1c0206" if tip != "sampanya" else "#5a4a16", 0.05, **{"Specular IOR Level": 0.3}))
        k_ = donel("kapsul", kap, O.mat_duz("kapsul-" + tip, KAPSUL_RENK[tip], 0.34, Metallic=0.55 if tip == "sampanya" else 0.25))
        # Etiket: gövdeye sarılı kâğıt
        z0 = 62 if tip == "bordo" else 40
        v, f, uv, n, yari = [], [], [], 40, 1.05
        for i in range(n + 1):
            a = -yari + 2 * yari * i / n
            for z in (z0, z0 + 76):
                v.append(((r + 0.2) * MM * math.sin(a), -(r + 0.2) * MM * math.cos(a), z * MM))
        for i in range(n):
            f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        me = bpy.data.meshes.new("etiket")
        me.from_pydata(v, [], f)
        ul = me.uv_layers.new(name="uv")
        for pg in me.polygons:
            pg.use_smooth = True
            for li in pg.loop_indices:
                q = me.loops[li].vertex_index
                ul.data[li].uv = ((q // 2) / n, q % 2)
        mt = O.mat_duz("etiket", "#efe7d6", 0.8)
        yol = os.path.join(KLASOR, "etiket.png")
        if os.path.exists(yol):
            t = mt.node_tree.nodes.new("ShaderNodeTexImage")
            t.image = bpy.data.images.load(yol)
            mt.node_tree.links.new(t.outputs["Color"], mt.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
        me.materials.append(mt)
        e_ = bpy.data.objects.new("etiket", me)
        sc.collection.objects.link(e_)
        SISE_AG[tip] = [o.data for o in (g, i_, s_, k_, e_)]
        for o in (g, i_, s_, k_, e_):
            bpy.data.objects.remove(o)
    bos = bpy.data.objects.new(ad, None)
    sc.collection.objects.link(bos)
    for me in SISE_AG[tip]:
        o = bpy.data.objects.new(ad + "-" + me.name, me)
        o.parent = bos
        sc.collection.objects.link(o)
    return bos


def kadeh(ad, taban, dolu=True):
    """Şarap kadehi: ince cam, yarısına kadar kırmızı şarap."""
    g = cam("kadeh", "#f6fbfa", 0.0)
    # Ağız ve ayak kenarında sık nokta: uzun yüzde yumuşatılan normal camı karartır
    dis = [(0, 0), (33, 0), (34, 0.02), (35, 0.8), (34.2, 1.85), (33, 2.0), (12, 4.5), (4.6, 10), (3.6, 30), (3.6, 78), (5, 86), (18, 94), (33, 108), (41, 126), (43, 146), (40, 172), (35.9, 198), (35.64, 199.6), (35.2, 200)]
    ic = [(34.8, 200), (34.4, 199.6), (34.65, 198), (38.9, 172), (41.9, 146), (39.9, 126), (32, 109.4), (17, 95.8), (6, 90), (0, 89)]
    a = donel(ad, dis + ic, g)
    a.location = taban
    if dolu:
        s = donel(ad + "-sarap", [(0, 89.1), (6, 90.1), (17, 95.9), (31.95, 109.5), (39.85, 126), (40.6, 134), (0, 134)], O.mat_duz("kadehSarap", "#5c0716", 0.02, **{"Transmission Weight": 0.75, "IOR": 1.34}))
        s.location = taban
    return a


# ---------------------------------------------------------------- raf
def raf_kur(aciklik=0.0, sadece_modul=False):
    moduller = []
    for i, st in enumerate(J["satirlar"]):
        o = stl("modul-%d" % (i + 1), "%s-modul-%d.stl" % (PAKET, i + 1), pla("pla-%d" % (i + 1), J["renkler"][i]))
        o.location = (st["cx"] * MM, 0, st["y"] * MM + i * aciklik)
        moduller.append(o)
    if os.path.exists(os.path.join(KLASOR, PAKET + "-yazi.stl")) and J.get("yaziVar"):
        y = stl("yazi", PAKET + "-yazi.stl", pla("pla-yazi", J["renkYazi"]))
        y.location = moduller[0].location
    siseler = []
    if not sadece_modul:
        rnd = random.Random(4)
        for q in SISE["yerler"]:
            b = sise("sise-%d" % len(siseler), SISE["tip"], SISE["profil"], SISE["boy"])
            # Boyun öne (−y); ağırlık merkezi rafın ortasında; şişeler hafif farklı dönük
            b.rotation_euler = (math.radians(90), rnd.uniform(-0.5, 0.5), 0)
            b.location = (q["x"] * MM, D / 2 + SISE["merkez"] * MM, q["y"] * MM)
            siseler.append(b)
    bpy.context.view_layer.update()
    return moduller, siseler


def sinir(objeler):
    nok = [o.matrix_world @ Vector(c) for o in objeler for c in o.bound_box if o.type == "MESH"]
    return Vector(map(min, zip(*nok))), Vector(map(max, zip(*nok)))


# ---------------------------------------------------------------- mutfak
def karo_mat():
    """Kiremit dizili sırlı duvar karosu: 15 × 7 cm, hafif ton farkı."""
    m = O.mat_duz("karo", "#e7dfd0", 0.22)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    es = nt.nodes.new("ShaderNodeMapping")
    es.inputs["Rotation"].default_value = (math.radians(90), 0, 0)
    t = nt.nodes.new("ShaderNodeTexBrick")
    t.inputs["Color1"].default_value = O.rgb("#ded3bf")
    t.inputs["Color2"].default_value = O.rgb("#d2c5ae")
    t.inputs["Mortar"].default_value = O.rgb("#b3a78f")
    t.inputs["Scale"].default_value = 1.0
    t.inputs["Mortar Size"].default_value = 0.0013
    t.inputs["Mortar Smooth"].default_value = 0.4
    t.inputs["Brick Width"].default_value = 0.15
    t.inputs["Row Height"].default_value = 0.07
    nt.links.new(tc.outputs["Object"], es.inputs["Vector"])
    nt.links.new(es.outputs["Vector"], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    g = nt.nodes.new("ShaderNodeTexNoise")
    g.inputs["Scale"].default_value = 26
    nt.links.new(tc.outputs["Object"], g.inputs["Vector"])
    b0 = nt.nodes.new("ShaderNodeBump")
    b0.inputs["Strength"].default_value = 0.12
    b0.inputs["Distance"].default_value = 0.002
    nt.links.new(g.outputs["Fac"], b0.inputs["Height"])
    b = nt.nodes.new("ShaderNodeBump")
    b.invert = True
    b.inputs["Strength"].default_value = 0.6
    b.inputs["Distance"].default_value = 0.0012
    nt.links.new(t.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b0.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def mutfak(esya=True, yari=0.12, arka=0.36):
    """Ahşap tezgâh, karo duvar, sağda bir kadeh ve ayakta bir şişe, solda kesme tahtası ve üzüm."""
    ah = O.mat_ahsap("tezgah", "#54402f", "#a08360", 0, derz=0.11, cila=0.28)
    O.kutu("tezgah", (3.2, 1.0, 0.04), Vector((0, arka - 0.5, -0.02)), 0, ah, 0.003)
    O.kutu("duvar", (5, 0.04, 2.6), Vector((0, arka + 0.02, 1.0)), 0, karo_mat(), 0)
    if not esya:
        return
    rnd = random.Random(11)
    b = sise("ayakta", "bordo", J["bordoProfil"], 300)
    b.location = (yari + 0.1, arka - 0.10, 0)
    b.rotation_euler = (0, 0, 0.25)
    kadeh("kadeh1", Vector((yari + 0.085, arka - 0.24, 0)))
    # Kesme tahtası duvara yaslı
    ceviz = O.mat_ahsap("tahta", "#3d2413", "#7d5230", math.radians(90), derz=0, cila=0.15)
    t = O.kutu("tahta", (0.2, 0.018, 0.33), Vector((-yari - 0.16, arka - 0.045, 0.165)), 0, ceviz, 0.006)
    t.rotation_euler = (math.radians(-9), 0, 0)
    # Kâse ve üzüm
    k = donel("kase", [(0, 0), (34, 0), (36, 3), (60, 22), (78, 48), (75.5, 49), (57, 25), (33, 7), (0, 6)], O.mat_duz("kase", "#e9e2d4", 0.35))
    kt = Vector((-yari - 0.13, arka - 0.2, 0))
    k.location = kt
    uz = O.mat_duz("uzum", "#3a1030", 0.3, **{"Subsurface Weight": 0.15, "Coat Weight": 0.2})
    for i in range(34):
        kat = i // 13
        a, rr = i * 2.4, (0.052 - kat * 0.015) * math.sqrt(((i % 13) + 0.5) / 13)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0105 * rnd.uniform(0.9, 1.1), segments=24, ring_count=14,
                                             location=kt + Vector((rr * math.cos(a), rr * math.sin(a), 0.036 + kat * 0.014 + rnd.uniform(0, 0.004))))
        u = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        u.data.materials.append(uz)


def isik(hedef, guc=1.0):
    """Solda sıcak pencere, sağ önde yumuşak dolgu, üstte ince ışık (camda uzun parlama)."""
    O.isik_alan("pencere", hedef + Vector((-1.15, -0.75, 0.85)), hedef, 0.9, 30 * guc, (1.0, 0.86, 0.68))
    O.isik_alan("dolgu", hedef + Vector((1.2, -1.2, 0.5)), hedef, 1.3, 9 * guc, (1.0, 0.95, 0.9))
    O.isik_alan("ust", hedef + Vector((0.1, -0.15, 1.2)), hedef, 0.6, 7 * guc, (1.0, 0.9, 0.76))
    O.dunya_isigi(0.34 * guc, 0.6)


# ---------------------------------------------------------------- kamera ve çizim
kam_v = bpy.data.cameras.new("kam")
kam_v.clip_start = 0.001
kam = bpy.data.objects.new("kam", kam_v)
sc.collection.objects.link(kam)
sc.camera = kam
hedefN = bpy.data.objects.new("hedef", None)
sc.collection.objects.link(hedefN)
iz = kam.constraints.new("TRACK_TO")
iz.target, iz.track_axis, iz.up_axis = hedefN, "TRACK_NEGATIVE_Z", "UP_Y"


def yon(yawDer, egimDer):
    """Hedeften kameraya birim yön; yaw 0 = tam karşı (−y), artı = sağdan."""
    a, e = math.radians(yawDer), math.radians(egimDer)
    return Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))


def bak(hedef, y, uzak, lens=65, f=9.0):
    hedefN.location = hedef
    kam.location = hedef + y * uzak
    kam_v.lens = lens
    kam_v.dof.use_dof = True
    kam_v.dof.focus_object = hedefN
    kam_v.dof.aperture_fstop = f


def uzaklik(objeler, hedef, y, lens, doluluk):
    """Nesnelerin köşeleri kadrajın `doluluk` oranına sığacak en yakın uzaklık."""
    nok = [o.matrix_world @ Vector(c) for o in objeler if o.type == "MESH" for c in o.bound_box]
    sag = Vector((0, 0, 1)).cross(y).normalized()
    ust = y.cross(sag)
    t = 18.0 / lens * doluluk
    return max(max(abs((q - hedef).dot(sag)), abs((q - hedef).dot(ust))) / t + (q - hedef).dot(y) for q in nok)


sc.render.engine = "CYCLES"
sc.cycles.samples = ORNEK
sc.cycles.use_denoising = True
sc.cycles.denoising_use_gpu = True
sc.cycles.max_bounces = 14
sc.cycles.transmission_bounces = 12
sc.cycles.sample_clamp_indirect = 4.0
sc.cycles.caustics_reflective = False
sc.cycles.caustics_refractive = False
try:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "OPTIX"
    pr.get_devices()
    for dv in pr.devices:
        dv.use = True
    sc.cycles.device = "GPU"
except Exception:
    pass
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = float(os.environ.get("ADJY_POZ", 0.0))
sc.render.resolution_x = sc.render.resolution_y = BOY
sc.render.image_settings.file_format = "PNG"


def cocuklar(l):
    return [c for b in l for c in b.children]


def ciz():
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
    sys.exit(0)


YAW = float(os.environ.get("ADJY_YAW", 28))
EGIM = float(os.environ.get("ADJY_EGIM", 15))

if KIP == "mutfak":
    moduller, siseler = raf_kur()
    hep = moduller + cocuklar(siseler)
    mn, mx = sinir(hep)
    mutfak(yari=(mx.x - mn.x) / 2 + (mn.x + mx.x) / 2, arka=mx.y + 0.09)
    bpy.context.view_layer.update()
    m = (mn + mx) / 2
    y = yon(YAW, EGIM)
    isik(m)
    bak(m, y, uzaklik(hep, m, y, 65, float(os.environ.get("ADJY_DOL", 0.78))), f=11.0)
    ciz()

if KIP == "yazi":
    # Alt sıra boş: şişe boyunları ön yüzdeki yazıyı kapatmasın
    moduller, siseler = raf_kur()
    for b in cocuklar(siseler[:J["satirlar"][0]["k"]]):
        b.hide_render = True
    hep = moduller + cocuklar(siseler)
    mn, mx = sinir(hep)
    mutfak(yari=mx.x, arka=mx.y + 0.09)
    isik(Vector((0, 0, 0.1)))
    m = Vector(((mn.x + mx.x) / 2, 0.0, (mx.z) * 0.47))
    y = yon(YAW, EGIM)
    bak(m, y, uzaklik(moduller, m, y, 65, 0.86), f=13.0)
    ciz()

if KIP == "kilit":
    # Üst modül kilide iniyor: dil kanalın üstünde, biraz geride
    moduller, _ = raf_kur(sadece_modul=True)
    for o in moduller[2:]:
        o.hide_render = True
    moduller[1].location += Vector((0, 0.004, 0.026))
    mutfak(esya=False, arka=0.55)
    bpy.context.view_layer.update()
    st = J["satirlar"][0]
    m = Vector((st["cx"] * MM, 0.0, (st["y"] + J["h"] - J["Ro"]) * MM + 0.006))
    isik(m, 0.9)
    y = yon(YAW, EGIM)
    bak(m, y, float(os.environ.get("ADJY_UZAK", 0.36)), lens=70, f=16.0)
    ciz()

if KIP == "parcalar":
    # Modüller tezgâhta ayrı ayrı: en alttaki arkada, ötekiler önde yan yana
    moduller, _ = raf_kur(sadece_modul=True)
    x = 0.0
    for i, o in enumerate(moduller):
        a, b = sinir([o])
        kay = Vector((x - a.x, -(D + 0.07) if i else 0, -a.z))
        o.location += kay
        if i == 0 and "yazi" in bpy.data.objects:
            bpy.data.objects["yazi"].location += kay
        x = 0.012 if i == 0 else x + b.x - a.x + 0.03
    bpy.context.view_layer.update()
    a, b = sinir(moduller)
    mutfak(esya=False, arka=0.42)
    bpy.data.objects["tezgah"].location.x = bpy.data.objects["duvar"].location.x = (a.x + b.x) / 2
    m = (a + b) / 2
    isik(m)
    y = yon(YAW, EGIM)
    bak(m, y, uzaklik(moduller, m, y, 60, 0.86), lens=60, f=14.0)
    ciz()

# ---------------------------------------------------------------- animasyon: 24 kare/sn, 6,5 sn
# Modüller sırayla biraz geriden iner, öne kayıp kilitlenir; şişeler önden kayarak girer.
moduller, siseler = raf_kur()
hep = moduller + cocuklar(siseler)
mn, mx = sinir(hep)
mutfak(yari=mx.x, arka=mx.y + 0.09)
m = (mn + mx) / 2
isik(m)
SON = 156
sc.render.fps = 24
sc.render.use_persistent_data = True
sc.frame_start, sc.frame_end = 1, SON


def kare(o, yol, f, deger, tip="BEZIER"):
    setattr(o, yol, deger)
    o.keyframe_insert(data_path=yol, frame=f)
    for fc in o.animation_data.action.fcurves:
        if fc.data_path == yol:
            fc.keyframe_points[-1].interpolation = tip


def gorun(b, f):
    for o in [b] + list(b.children):
        o.hide_render = True
        o.keyframe_insert("hide_render", frame=1)
        o.hide_render = False
        o.keyframe_insert("hide_render", frame=f)


bas = 6
for i, o in enumerate(moduller):
    if i == 0:
        continue
    yer = o.location.copy()
    ust = yer + Vector((0, S, mx.z - mn.z + 0.05))
    kare(o, "location", 1, ust)
    kare(o, "location", bas, ust)
    kare(o, "location", bas + 18, yer + Vector((0, S, 0.0006)))
    kare(o, "location", bas + 21, yer + Vector((0, S, 0.0006)))
    kare(o, "location", bas + 29, yer)
    bas += 24
bas += 10
adim = min(9, (128 - 22 - bas) / max(1, len(siseler) - 1))
for i, b in enumerate(siseler):
    yer = b.location.copy()
    f0 = int(round(bas + i * adim))
    kare(b, "location", f0, yer + Vector((0, -0.62, 0)))
    kare(b, "location", f0 + 22, yer)
    for fc in b.animation_data.action.fcurves:
        for k in fc.keyframe_points:
            k.interpolation, k.easing = "QUART", "EASE_OUT"
    gorun(b, f0)
# Kamera: yavaş yörünge
uz = uzaklik(hep, m, yon(20, 15), 65, 0.74)
for f in range(1, SON + 1, 5):
    t = (f - 1) / (SON - 1)
    kare(kam, "location", f, m + yon(34 - 24 * t, 17 - 3 * t) * uz * (1.05 - 0.05 * t), "LINEAR")
hedefN.location = m
kam_v.lens = 65
sc.render.filepath = os.path.join(CIKTI, "####")
secili = os.environ.get("ADJY_KARELER")
if secili:
    for f in map(int, secili.split(",")):
        sc.frame_set(f)
        sc.render.filepath = os.path.join(CIKTI, "%04d.png" % f)
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
