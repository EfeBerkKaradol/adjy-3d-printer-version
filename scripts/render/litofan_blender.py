# -*- coding: utf-8 -*-
"""Fotoğraflı litofan lamba: ürün kareleri ve videosu (Blender 4.x, Cycles).

    blender -b -P scripts/render/litofan_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../litofan-sahne.py çıktısıdır: aracın bastığı gövde ve taban ağları ile
köşe başına et kalınlığı. Işık o kalınlıktan süzülür (her mm PLA kısar, maviyi en çok),
yani görünen fotoğraf gerçekten basılan kabartmadır.

Kip: "kapak" | "acikkapali" | "altigen" | "panel" | "ay" | "yakin" | "parcalar" | "anim".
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
from mathutils import Matrix, Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from ortam import cubuk, isik_alan, kitaplar, kupa, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402
from yilbasi_ortam import SERIN, bak, dunya, sc  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
FOTO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "tasarim-araclari", "litofan-lamba", "assets", "photos")
BOY = int(os.environ.get("ADJY_BOY", 1100))
MM = 0.001
rnd = random.Random(11)
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 192))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.render.resolution_x = sc.render.resolution_y = BOY

LED = (1.0, 0.72, 0.40)  # 2700 K
SOGURMA = (0.98, 1.38, 2.05)  # 1/mm, araçtaki gölgelendiriciyle aynı


# ---------------------------------------------------------------- LAMBA
def bin_oku(ad, tur):
    return np.fromfile(os.path.join(KLASOR, ad), dtype=tur)


def ag(ad, kose, ucgen, mat, kesin=None):
    """Araç ağı (mm, Y yukarı, önü +Z) → Blender (m, Z yukarı, önü −Y)"""
    v = kose.reshape(-1, 3)
    v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * MM
    m = bpy.data.meshes.new(ad)
    m.vertices.add(len(v))
    m.vertices.foreach_set("co", v.astype(np.float32).ravel())
    n = len(ucgen)
    m.loops.add(n)
    m.loops.foreach_set("vertex_index", ucgen.astype(np.int32))
    m.polygons.add(n // 3)
    m.polygons.foreach_set("loop_start", np.arange(0, n, 3, dtype=np.int32))
    m.update()
    m.polygons.foreach_set("use_smooth", np.ones(n // 3, dtype=bool))
    if kesin:
        m.set_sharp_from_angle(angle=math.radians(kesin))
    m.materials.append(mat)
    o = bpy.data.objects.new(ad, m)
    sc.collection.objects.link(o)
    return o


def katman(nt, p, guc):
    """0,2 mm baskı katmanı kabartması (yakın planda)"""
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


def mat_govde(spec, yakin=0.0):
    """Beyaz PLA; ışıma = LED × exp(−soğurma × kalınlık). Döner: (malzeme, güç düğümü)"""
    m = bpy.data.materials.new("litofan")
    m.use_nodes = True
    m.cycles.emission_sampling = "NONE"  # odayı kabuk ışığı aydınlatır (bkz. lamba)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0.83, 0.815, 0.77, 1)
    p.inputs["Roughness"].default_value = 0.52
    p.inputs["Subsurface Weight"].default_value = 0.12
    p.inputs["Subsurface Radius"].default_value = (0.002, 0.0016, 0.0011)
    p.inputs["Subsurface Scale"].default_value = 1.0
    if yakin:
        katman(nt, p, yakin)

    def mat_(islem, a, b=None):
        d = nt.nodes.new("ShaderNodeMath")
        d.operation = islem
        for i, x in enumerate((a, b)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                d.inputs[i].default_value = x
            else:
                nt.links.new(x, d.inputs[i])
        return d.outputs[0]

    at = nt.nodes.new("ShaderNodeAttribute")
    at.attribute_name = "kalinlik"
    t = mat_("MAXIMUM", mat_("SUBTRACT", at.outputs["Fac"], spec["enAz"]), 0.0)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ay = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], ay.inputs["Vector"])
    # Ampulün hizası biraz daha parlak
    h = spec["gomleY"] * MM
    dz = mat_("DIVIDE", mat_("SUBTRACT", ay.outputs["Z"], h * 0.46), h * 0.5)
    sicak = mat_("ADD", 0.74, mat_("MULTIPLY", 0.34, mat_("EXPONENT", mat_("MULTIPLY", -1.5, mat_("MULTIPLY", dz, dz)))))
    guc = nt.nodes.new("ShaderNodeValue")
    guc.outputs[0].default_value = 0.0
    renk = nt.nodes.new("ShaderNodeCombineColor")
    for i, (k, l) in enumerate(zip(SOGURMA, (1.0, 0.70, 0.36))):
        nt.links.new(mat_("MULTIPLY", l, mat_("EXPONENT", mat_("MULTIPLY", -k, t))), renk.inputs[i])
    nt.links.new(renk.outputs[0], p.inputs["Emission Color"])
    nt.links.new(mat_("MULTIPLY", sicak, guc.outputs[0]), p.inputs["Emission Strength"])
    return m, guc.outputs[0]


def mat_pla(ad, renk, puruz=0.55, yakin=0.0):
    m = mat_duz(ad, renk, puruz)
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.4
    if yakin:
        katman(m.node_tree, m.node_tree.nodes["Principled BSDF"], yakin)
    return m


def isiyan(ad, renk, tekYuz=False):
    """Döner: (malzeme, güç girişi). tekYuz: yalnız dışa ışır, arkası saydam"""
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    cik = nt.nodes.new("ShaderNodeOutputMaterial")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*renk, 1)
    e.inputs["Strength"].default_value = 0.0
    son = e.outputs[0]
    if tekYuz:
        s = nt.nodes.new("ShaderNodeBsdfTransparent")
        g = nt.nodes.new("ShaderNodeNewGeometry")
        k = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(g.outputs["Backfacing"], k.inputs[0])
        nt.links.new(e.outputs[0], k.inputs[1])
        nt.links.new(s.outputs[0], k.inputs[2])
        son = k.outputs[0]
    nt.links.new(son, cik.inputs["Surface"])
    return m, e.inputs["Strength"]


class Lamba:
    """Bir hazır tasarım: taban, gövde, duy + ampul. isik(0..1) yakar ve söndürür."""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, yakin=0.0, parcali=False):
        with open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8") as f:
            self.spec = s = json.load(f)
        self.kok = bpy.data.objects.new(ad, None)
        sc.collection.objects.link(self.kok)
        gm, self.gGovde = mat_govde(s, yakin)
        self.govde = ag("govde", bin_oku(f"{ad}-govde-kose.bin", np.float32), bin_oku(f"{ad}-govde-ucgen.bin", np.uint32), gm)
        kal = self.govde.data.attributes.new("kalinlik", "FLOAT", "POINT")
        kal.data.foreach_set("value", bin_oku(f"{ad}-govde-kalinlik.bin", np.float32))
        self.govde.location.z = s["oturma"] * MM
        siyah = mat_pla("siyah baski", "#17181a", 0.5, yakin)
        self.taban = ag("taban", bin_oku(f"{ad}-taban-kose.bin", np.float32), bin_oku(f"{ad}-taban-ucgen.bin", np.uint32), siyah, 32)
        self.duy = []
        bak_ = mat_duz("bakalit", "#111214", 0.35)
        ampul = bpy.data.materials.new("opal ampul")
        ampul.use_nodes = True
        ap = ampul.node_tree.nodes["Principled BSDF"]
        ap.inputs["Base Color"].default_value = (0.9, 0.89, 0.86, 1)
        ap.inputs["Roughness"].default_value = 0.35
        ap.inputs["Emission Color"].default_value = (1.0, 0.80, 0.54, 1)
        ap.inputs["Emission Strength"].default_value = 0.0
        self.gAmpul = ap.inputs["Emission Strength"]
        R = s["ampulR"] * MM
        if s["duy"] == "USB":
            self.duy.append(silindir("modul", R, 0.008, Vector((0, 0, 0.0146)), bak_, kose=96))
            self.duy.append(silindir("led", R - 0.004, 0.0012, Vector((0, 0, 0.0226)), ampul, kose=96))
            self.ampulZ = 0.0232
        else:
            e27 = s["duy"] == "E27"
            r, h = (0.020, 0.040) if e27 else (0.0139, 0.036)
            z = s["buat"] * MM
            self.duy.append(silindir("duy", r, h, Vector((0, 0, z)), bak_, kose=96))
            self.duy.append(silindir("somun", s["yuvaR"] * MM - 0.0005, 0.0044, Vector((0, 0, 0.015)), bak_, kose=96))
            z += h
            vida = silindir("vida", r * 0.66, 0.012, Vector((0, 0, z)), mat_metal("piring", "#c9a25a", 0.25), kose=64)
            boyun = silindir("boyun", r * 0.7, 0.014, Vector((0, 0, z + 0.011)), ampul, r2=R * 0.86, kose=64)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=R, location=(0, 0, z + 0.022 + R * 0.62))
            cam = bpy.context.active_object
            for pg in cam.data.polygons:
                pg.use_smooth = True
            cam.data.materials.append(ampul)
            self.duy += [vida, boyun, cam]
            self.ampulZ = z + 0.022 + R * 0.62
        # Odayı aydınlatan kabuk: gövdenin dışbükey zarfı, kamerada görünmez, gölge atmaz
        bm = bmesh.new()
        n = len(self.govde.data.vertices)
        adim = max(1, n // 3000)
        for i in range(0, n, adim):
            bm.verts.new(self.govde.data.vertices[i].co)
        r = bmesh.ops.convex_hull(bm, input=bm.verts)
        bmesh.ops.delete(bm, geom=[g for g in {*r["geom_interior"], *r["geom_unused"]} if isinstance(g, bmesh.types.BMVert)], context="VERTS")
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(4), verts=bm.verts, edges=bm.edges)
        # Üst kapak ışımasın: oradan yalnız ampulün ışığı çıkar
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.z) > 0.9], context="FACES")
        me = bpy.data.meshes.new("kabuk")
        bm.to_mesh(me)
        bm.free()
        km, self.gKabuk = isiyan("kabuk", LED, tekYuz=True)
        me.materials.append(km)
        self.kabuk = bpy.data.objects.new("kabuk", me)
        sc.collection.objects.link(self.kabuk)
        self.kabuk.scale = (1.012, 1.012, 1.0)
        self.kabuk.location = self.govde.location
        self.kabuk.visible_camera = self.kabuk.visible_glossy = self.kabuk.visible_shadow = self.kabuk.visible_transmission = False
        for o in [self.govde, self.taban, self.kabuk, *self.duy]:
            o.parent = self.kok
        self.kok.location = konum
        self.kok.rotation_euler.z = don
        if parcali:
            self.kabuk.hide_render = True

    def isik(self, g):
        self.gGovde.default_value = 4.2 * g
        self.gAmpul.default_value = 22 * g
        self.gKabuk.default_value = 5.0 * g
        self.kabuk.hide_render = g <= 0

    def gizle(self, evet):
        for o in (self.govde, self.taban, self.kabuk, *self.duy):
            o.hide_render = evet


def kablo(noktalar, r=0.0029, anahtar=None, renk="#141414"):
    """Tekstil kaplı kablo; anahtar: eğri üzerindeki konumu (0..1)"""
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
    m = mat_duz("kablo", renk, 0.75)
    cv.materials.append(m)
    o = bpy.data.objects.new("kablo", cv)
    sc.collection.objects.link(o)
    if anahtar:
        a, b = Vector(anahtar[0]), anahtar[1]
        g = kutu("anahtar", (0.058, 0.022, 0.0165), a + Vector((0, 0, 0.0085)), b, mat_duz("anahtar", "#151515", 0.38), 0.0075)
        g.modifiers["pah"].segments = 8
        kutu("tus", (0.017, 0.011, 0.004), a + Vector((0, 0, 0.0175)), b, mat_duz("tus", "#2a2a2a", 0.3), 0.0015)


# ---------------------------------------------------------------- MALZEME VE EŞYA
def mat_kumas(ad, renk, sik=2600, guc=0.5, sheen=0.35):
    m = mat_duz(ad, renk, 0.92)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Sheen Weight"].default_value = sheen
    p.inputs["Specular IOR Level"].default_value = 0.15
    tc = nt.nodes.new("ShaderNodeTexCoord")
    toplam = None
    for eksen in ("X", "Z"):  # atkı ve çözgü
        w = nt.nodes.new("ShaderNodeTexWave")
        w.bands_direction = eksen
        w.inputs["Scale"].default_value = sik / 10
        w.inputs["Distortion"].default_value = 1.2
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
        if toplam:
            t = nt.nodes.new("ShaderNodeMath")
            nt.links.new(toplam, t.inputs[0])
            nt.links.new(w.outputs["Fac"], t.inputs[1])
            toplam = t.outputs[0]
        else:
            toplam = w.outputs["Fac"]
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = guc
    b.inputs["Distance"].default_value = 0.0003
    nt.links.new(toplam, b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def yuzey(ad, nu, nv, f, mat, kapali=False):
    """f(u, v) → nokta; yumuşak ızgara yüzeyi"""
    v = [tuple(f(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + (0 if kapali else 1))]
    w = nu if kapali else nu + 1
    y = [(j * w + i, j * w + (i + 1) % w, (j + 1) * w + (i + 1) % w, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new(ad)
    me.from_pydata(v, [], y)
    me.polygons.foreach_set("use_smooth", [True] * len(y))
    me.materials.append(mat)
    o = bpy.data.objects.new(ad, me)
    sc.collection.objects.link(o)
    return o


def doner(ad, profil, taban, mat, n=96):
    """(r, z) profilini Z çevresinde döndürür"""
    k = len(profil) - 1
    return yuzey(ad, n, k, lambda u, v: taban + Vector((profil[round(v * k)][0] * math.cos(math.tau * u), profil[round(v * k)][0] * math.sin(math.tau * u), profil[round(v * k)][1])), mat, True)


def yastik(ad, merkez, boyut, don, mat, tohum=0):
    """Kabarık, kenarı dikişli, kırışıklı yastık. boyut: en, boy, kalınlık; don: Euler"""
    a, b, h = boyut
    R = Matrix.Translation(merkez) @ don.to_matrix().to_4x4()

    def f(u, v):
        th, ph = math.tau * u, math.pi * v
        # Yüz yüze iki kubbe: köşeler sivrilir, kenarda birleşir
        x, y = 2 * (abs(math.cos(th)) ** 0.42) * math.copysign(1, math.cos(th)) * math.sin(ph) ** 0.6 / 2, (abs(math.sin(th)) ** 0.42) * math.copysign(1, math.sin(th)) * math.sin(ph) ** 0.6
        x, y = max(-1, min(1, x)), max(-1, min(1, y))
        t = ((1 - x ** 4) * (1 - y ** 4)) ** 0.5
        cek = 1 - 0.07 * (1 - (1 - abs(x) ** 2) * (1 - abs(y) ** 2)) + 0.05 * x * x * y * y
        z = (1 if v < 0.5 else -1) * h / 2 * t
        q = Vector((x * 2.1 + tohum, y * 2.1, 0.7 if v < 0.5 else 3.1))
        kir = noise.noise(q * 1.6) * 0.012 + abs(noise.noise(q * 3.4)) * -0.009 * (0.4 + 0.6 * (1 - t))
        return R @ Vector((x * a / 2 * cek, y * b / 2 * cek, z + kir * t))
    return yuzey(ad, 200, 120, f, mat, True)


def dalga_ortu(ad, x0, x1, y0, y1, z, mat, siddet=0.03, tohum=0.0, kenar=None):
    """Yorgan: iri kıvrımlı örtü; kenar(x, y): z düşüşü"""
    def f(u, v):
        x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * v
        q = Vector((x * 3.1 + tohum, y * 2.3 + 0.9 * x, 0))
        k = noise.noise(q) * siddet + (abs(noise.noise(q * 2.1 + Vector((4, 1, 0)))) ** 0.8) * siddet * 0.9 - noise.noise(q * 6) * siddet * 0.12
        return Vector((x, y, z + k - (kenar(x, y) if kenar else 0)))
    return yuzey(ad, 260, 220, f, mat)


def fotograf(dosya):
    m = mat_duz("foto " + dosya, "#ffffff", 0.35)
    nt = m.node_tree
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.abspath(os.path.join(FOTO, dosya)))
    nt.links.new(t.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def foto_cerceve(konum, w, h, don, dosya, renk="#7a5230"):
    """Masaya yaslı ahşap çerçeve; içinde lambaya basılan fotoğrafın aslı"""
    M = Matrix.Translation(konum) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Rotation(math.radians(-11), 4, "X")
    ah = mat_ahsap("cerceve", "#4a2f1c", renk, 0, derz=0, cila=0.2)
    c = 0.013
    for b, k in (((w, 0.016, c), (0, 0, c / 2)), ((w, 0.016, c), (0, 0, h - c / 2)), ((c, 0.016, h - 2 * c), (-w / 2 + c / 2, 0, h / 2)), ((c, 0.016, h - 2 * c), (w / 2 - c / 2, 0, h / 2))):
        o = kutu("cita", b, Vector((0, 0, 0)), 0, ah, 0.0015)
        o.matrix_world = M @ Matrix.Translation(k)
    o = kutu("paspartu", (w - c, 0.004, h - c), Vector((0, 0, 0)), 0, mat_duz("paspartu", "#efe9dc", 0.9), 0)
    o.matrix_world = M @ Matrix.Translation((0, 0.002, h / 2))
    # Görüntü: kare kırpma, paspartunun içinde
    pw, ph = w - 0.05, h - 0.05
    me = bpy.data.meshes.new("foto")
    me.from_pydata([(-pw / 2, -0.0012, h / 2 - ph / 2), (pw / 2, -0.0012, h / 2 - ph / 2), (pw / 2, -0.0012, h / 2 + ph / 2), (-pw / 2, -0.0012, h / 2 + ph / 2)], [], [(0, 1, 2, 3)])
    mat = fotograf(dosya)
    im = next(n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE").image
    oran = (pw / ph) / (im.size[0] / im.size[1])
    du, dv = (min(1, oran), min(1, 1 / oran))
    uv = me.uv_layers.new()
    for l, (a, b) in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l.uv = (0.5 + (a - 0.5) * du, 0.5 + (b - 0.5) * dv)
    me.materials.append(mat)
    o = bpy.data.objects.new("foto", me)
    sc.collection.objects.link(o)
    o.matrix_world = M


def gozluk(konum, don):
    m = mat_duz("gozluk", "#3a2114", 0.2)
    M = Matrix.Translation(konum) @ Matrix.Rotation(don, 4, "Z")
    for s in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.022, minor_radius=0.0016, major_segments=64, minor_segments=12)
        o = bpy.context.active_object
        for pg in o.data.polygons:
            pg.use_smooth = True
        o.data.materials.append(m)
        o.matrix_world = M @ Matrix.Translation((s * 0.032, 0, 0.0235)) @ Matrix.Rotation(math.radians(82), 4, "X") @ Matrix.Diagonal((1.1, 0.95, 1, 1))
        a, b = M @ Vector((s * 0.056, 0, 0.030)), M @ Vector((s * 0.05, 0.115, 0.018))
        cubuk("sap", a, b, 0.0014, m)
        cubuk("sap", b, M @ Vector((s * 0.049, 0.14, 0.003)), 0.0014, m)
    cubuk("kopru", M @ Vector((-0.009, 0, 0.030)), M @ Vector((0.009, 0, 0.030)), 0.0013, m)


def vazo_dal(taban, olcek=1.0, renk="#c9b79c", yaprak="#5d7362"):
    """Mat seramik vazo ve okaliptüs dalları"""
    pr = [(0.0, 0.0), (0.03, 0.0), (0.036, 0.004), (0.047, 0.03), (0.05, 0.055), (0.044, 0.085), (0.027, 0.108), (0.019, 0.122), (0.019, 0.137), (0.0225, 0.145), (0.019, 0.145), (0.016, 0.137), (0.016, 0.11)]
    # Profil ara noktalarla yumuşatılır
    ince = []
    for a, b in zip(pr, pr[1:]):
        ince += [(a[0] + (b[0] - a[0]) * t / 6, a[1] + (b[1] - a[1]) * t / 6) for t in range(6)]
    for _ in range(3):
        ince = [ince[0]] + [tuple((ince[i - 1][k] + 2 * ince[i][k] + ince[i + 1][k]) / 4 for k in (0, 1)) for i in range(1, len(ince) - 1)] + [ince[-1]]
    doner("vazo", [(r * olcek, z * olcek) for r, z in ince], taban, mat_duz("seramik", renk, 0.62))
    ym = [mat_duz(f"yaprak{i}", c, 0.6, **{"Subsurface Weight": 0.1}) for i, c in enumerate((yaprak, "#6f8570", "#4b6152"))]
    sm = mat_duz("sap", "#5a4632", 0.8)
    agiz = taban + Vector((0, 0, 0.135 * olcek))
    for d in range(7):
        az, eg = rnd.uniform(0, math.tau), rnd.uniform(0.12, 0.5)
        boy = rnd.uniform(0.2, 0.33) * olcek
        P = [agiz + Vector((math.cos(az), math.sin(az), 0)) * (eg * boy * t * t * 1.4) + Vector((0, 0, boy * t * (1 - 0.18 * t * eg))) for t in (i / 14 for i in range(15))]
        for a, b in zip(P, P[1:]):
            cubuk("dal", a, b, 0.0011 * olcek, sm, 8)
        for i in range(2, 15):
            for s in (-1, 1):
                r = rnd.uniform(0.011, 0.017) * olcek * (1.15 - 0.5 * i / 14)
                yon = Vector((math.cos(az + s * 1.4 + rnd.uniform(-0.4, 0.4)), math.sin(az + s * 1.4), rnd.uniform(0.1, 0.7))).normalized()
                bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1)
                o = bpy.context.active_object
                o.scale = (r, r * 1.12, 0.0006)
                o.rotation_euler = (yon.to_track_quat("Y", "Z") @ Matrix.Rotation(rnd.uniform(-0.6, 0.6), 4, "Y").to_quaternion()).to_euler()
                o.location = P[i] + yon * r * 1.1
                for pg in o.data.polygons:
                    pg.use_smooth = True
                o.data.materials.append(ym[(i + d) % 3])


def komodin(w=0.50, d=0.40, x=-0.03):
    """Ceviz komodin: üstü z = 0; çekmece ve pirinç kulp"""
    ah = mat_ahsap("ceviz", "#2c1a10", "#7a4d2e", 0, derz=0, cila=0.35)
    kutu("tabla", (w, d, 0.022), Vector((x, 0, -0.011)), 0, ah, 0.004)
    kutu("govde", (w - 0.03, d - 0.03, 0.42), Vector((x, 0.005, -0.232)), 0, ah, 0.003)
    kutu("cekmece", (w - 0.06, 0.018, 0.165), Vector((x, -d / 2 + 0.012, -0.12)), 0, ah, 0.003)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.012, location=(x, -d / 2 - 0.016, -0.12))
    o = bpy.context.active_object
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.materials.append(mat_metal("piring2", "#b98d45", 0.28))


def baslik(x0, x1, y, z1, mat, seritG=0.095):
    """Dikey kanallı kumaş yatak başlığı"""
    n = max(1, round((x1 - x0) / seritG))
    g = (x1 - x0) / n
    for i in range(n):
        o = kutu("kanal", (g * 0.995, 0.075, z1 + 0.6), Vector((x0 + g * (i + 0.5), y, (z1 - 0.6) / 2)), 0, mat, 0.034)
        o.modifiers["pah"].segments = 10
        for pg in o.data.polygons:
            pg.use_smooth = True


def yatak(x0, ortu="#d9d2c6", yas="#eee9df", kir="#8b5a45"):
    """x0'dan sağa: şilte, yorgan ve üç yastık; şilte üstü komodinle bir hizada"""
    c = mat_kumas("carsaf", "#e9e4da")
    kutu("silte", (1.6, 2.0, 0.25), Vector((x0 + 0.8, -0.83, -0.15)), 0, c, 0.05).modifiers["pah"].segments = 8
    y_ = mat_kumas("yorgan", ortu, 2200)
    dalga_ortu("yorgan", x0 - 0.05, x0 + 1.5, -1.9, -0.42, 0.035, y_, 0.05, 2.0, lambda x, y: 0.3 * max(0, (x0 + 0.05 - x) / 0.1) ** 1.6)
    from mathutils import Euler
    p1 = mat_kumas("kilif", yas, 2400)
    yastik("yastik", Vector((x0 + 0.42, -0.02, 0.17)), (0.66, 0.46, 0.17), Euler((math.radians(64), 0, math.radians(-3))), p1, 1.0)
    yastik("yastik2", Vector((x0 + 0.40, -0.2, 0.13)), (0.60, 0.42, 0.15), Euler((math.radians(52), math.radians(2), math.radians(6))), mat_kumas("kilif2", ortu, 2400), 5.0)
    yastik("kirlent", Vector((x0 + 0.36, -0.36, 0.115)), (0.40, 0.30, 0.13), Euler((math.radians(48), 0, math.radians(-8))), mat_kumas("kirlent", kir, 1500, 0.8), 9.0)


def gece_penceresi(x, y, w, h, z0):
    """Duvarda pencere: camın ardında lacivert gök ve şehir ışıkları"""
    beyaz = mat_duz("dograma", "#d8d2c6", 0.45)
    gm = bpy.data.materials.new("gok")
    gm.use_nodes = True
    p = gm.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0, 0, 0, 1)
    p.inputs["Emission Color"].default_value = rgb("#16233f")
    p.inputs["Emission Strength"].default_value = 0.55
    kutu("gok", (w * 6, 0.01, h * 5), Vector((x, y + 3.2, z0 + h / 2)), 0, gm, 0)
    for dx, dz, bw, bh in ((0, 0, w + 0.1, 0.05), (0, h, w + 0.1, 0.05), (-w / 2, h / 2, 0.05, h), (w / 2, h / 2, 0.05, h), (0, h / 2, 0.032, h)):
        kutu("dograma", (bw, 0.06, bh), Vector((x + dx, y, z0 + dz)), 0, beyaz, 0.004)
    renkler = ("#ffb35c", "#ffd9a0", "#ff8a4a", "#cfe0ff", "#ffcf7a")
    ml = []
    for c in renkler:
        m, g = isiyan("sehir", rgb(c)[:3])
        g.default_value = 14
        ml.append(m)
    for i in range(170):
        r = rnd.uniform(0.004, 0.011)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=r, location=(x + rnd.uniform(-1, 1) * w * 1.6, y + rnd.uniform(1.8, 3.0), z0 - 0.35 + (rnd.random() ** 1.7) * h * 0.85))
        bpy.context.active_object.data.materials.append(ml[i % 5])


# ---------------------------------------------------------------- SAHNELER
def duvar_kur(renk=(0.20, 0.215, 0.19, 1), y=0.27):
    kutu("duvar", (7, 0.1, 4), Vector((0, y + 0.05, 1.0)), 0, mat_duvar("duvar", renk), 0)


def basucu():
    """Gece, yatak başucu. Lamba (0, 0)'da durur."""
    komodin()
    duvar_kur()
    baslik(0.235, 1.95, 0.215, 0.44, mat_kumas("dosek", "#77705f", 1900))
    yatak(0.25)
    vazo_dal(Vector((-0.185, 0.10, 0)), 1.0)
    kitap = random.Random(5)
    kitaplar(Vector((0.115, 0.095, 0)), 0.1, kitap)
    gozluk(Vector((0.125, -0.09, 0)), math.radians(155))
    kablo([(0, 0.05, 0.004), (0, 0.075, 0.003), (-0.03, 0.12, 0.003), (-0.12, 0.165, 0.003), (-0.262, 0.17, 0.003), (-0.284, 0.17, -0.01), (-0.286, 0.17, -0.3)])


def gece_isigi(ay=1.0, dolgu=1.0):
    isik_alan("mehtap", Vector((-1.7, -0.7, 1.5)), Vector((0.1, 0, 0.05)), 0.8, 7.0 * ay, (0.45, 0.62, 1.0))
    isik_alan("dolgu", Vector((0.7, -1.9, 1.1)), Vector((0, 0, 0.05)), 1.4, 3.2 * dolgu, (1.0, 0.70, 0.42))
    dunya("#33425f", 0.03)
    haric("mehtap", *[o for o in sc.objects if o.type == "MESH" and "kalinlik" in o.data.attributes])


def haric(isik, *nesneler, durum="EXCLUDE"):
    """Işık bu nesnelere vurmaz (soğuk ışık yanan fotoğrafı morartmasın); INCLUDE: yalnız bunlara vurur"""
    k = bpy.data.collections.new("haric " + isik)
    for o in nesneler:
        k.objects.link(o)
    for c in k.collection_objects:
        c.light_linking.link_state = durum
    bpy.data.objects[isik].light_linking.receiver_collection = k


def sahne_kapak():
    l = Lamba("portre", don=math.radians(4))
    l.isik(1)
    basucu()
    foto_cerceve(Vector((-0.135, -0.075, 0)), 0.105, 0.135, math.radians(20), "rembrandt_portrait.jpg")
    gece_isigi(2.6, 2.0)
    sc.view_settings.exposure = 0.15
    m = Vector((0.042, 0, 0.098))
    bak(m + Vector((-0.15, -0.98, 0.36)), m, 70, 4.0, (0, -0.06, 0.1))


def sahne_acikkapali():
    a = Lamba("portre", (-0.095, 0.0, 0), math.radians(10))
    a.isik(0)
    b = Lamba("portre", (0.095, 0.0, 0), math.radians(-6))
    b.isik(1)
    ah = mat_ahsap("ceviz", "#3a2416", "#8a5a36", 0, derz=0, cila=0.35)
    kutu("masa", (2.4, 1.6, 0.03), Vector((0, -0.35, -0.015)), 0, ah, 0.004)
    duvar_kur((0.33, 0.31, 0.27, 1), 0.42)
    isik_alan("gun", Vector((-1.3, -0.55, 0.9)), Vector((-0.09, 0, 0.08)), 0.45, 11, (0.93, 0.96, 1.0))
    isik_alan("dolgu", Vector((0.5, -1.9, 1.0)), Vector((0, 0, 0.05)), 1.2, 3.5, (1.0, 0.86, 0.7))
    dunya("#8d96a8", 0.05)
    for i in ("gun", "dolgu"):
        haric(i, b.govde)
    sc.view_settings.exposure = 0.1
    m = Vector((0, 0, 0.085))
    bak(m + Vector((0, -1.05, 0.2)), m, 82, 8, (0, -0.06, 0.09))


def sahne_altigen():
    l = Lamba("altigen", don=math.radians(-14))
    l.isik(1)
    beyaz = mat_ahsap("pervaz", "#3b2618", "#7d5030", 0, derz=0, cila=0.4)
    kutu("denizlik", (2.6, 1.3, 0.035), Vector((0, -0.35, -0.0175)), 0, beyaz, 0.005)
    y = 0.33
    dm = mat_duvar("duvar", (0.24, 0.22, 0.2, 1))
    for x in (-1.2, 1.2):
        kutu("duvar", (1.4, 0.12, 3), Vector((x * 0.98, y, 0.8)), 0, dm, 0)
    kutu("duvarAlt", (3, 0.12, 0.6), Vector((0, y, -0.31)), 0, dm, 0)
    gece_penceresi(0, y, 1.0, 1.25, 0.02)
    vazo_dal(Vector((-0.215, 0.09, 0)), 1.05, "#8c6a55")
    kupa(Vector((0.15, -0.045, 0)), math.radians(-20))
    kitaplar(Vector((0.23, 0.14, 0)), -0.15, random.Random(3))
    kablo([(0, 0.05, 0.004), (0.0, 0.085, 0.003), (0.05, 0.15, 0.003), (0.2, 0.19, 0.003), (0.6, 0.2, 0.003)])
    gece_isigi(0.8, 0.9)
    sc.view_settings.exposure = 0.1
    m = Vector((0.01, 0, 0.098))
    bak(m + Vector((-0.08, -1.02, 0.17)), m, 84, 3.2, (0, -0.07, 0.1))


def sahne_panel():
    l = Lamba("panel", don=math.radians(8))
    l.isik(1)
    ah = mat_ahsap("mese", "#4a3220", "#a37748", 0, derz=0, cila=0.25)
    kutu("masa", (2.4, 1.6, 0.03), Vector((0, -0.4, -0.015)), 0, ah, 0.004)
    duvar_kur((0.17, 0.2, 0.235, 1), 0.36)
    kitaplar(Vector((-0.175, 0.09, 0)), 0.2, random.Random(8))
    foto_cerceve(Vector((0.175, 0.095, 0)), 0.17, 0.13, math.radians(-16), "kackar_alpine.jpg")
    kablo([(0, 0.05, 0.004), (0, 0.09, 0.003), (0.05, 0.17, 0.003), (0.3, 0.22, 0.003), (0.8, 0.2, 0.003)], 0.0019)
    gece_isigi(1.0, 1.0)
    sc.view_settings.exposure = 0.1
    m = Vector((0.0, 0, 0.075))
    bak(m + Vector((0.05, -1.0, 0.22)), m, 86, 4.0, (0, -0.07, 0.08))


def sahne_ay():
    l = Lamba("ay", don=math.radians(-42))
    l.isik(0.8)
    basucu()
    gece_isigi(2.8, 1.8)
    haric("dolgu", l.govde)
    dunya("#4a4038", 0.03)
    sc.view_settings.exposure = 0.1
    m = Vector((0.045, 0, 0.075))
    bak(m + Vector((-0.16, -0.9, 0.34)), m, 78, 3.6, (0, -0.06, 0.07))


def sahne_yakin():
    l = Lamba("portre", don=math.radians(-6), yakin=0.35)
    l.isik(0.9)
    basucu()
    gece_isigi(1.4, 0.35)
    isik_alan("yalayan", Vector((-0.42, -0.2, 0.2)), Vector((0, -0.05, 0.05)), 0.12, 0.35, (1.0, 0.74, 0.46))
    sc.view_settings.exposure = -0.1
    m = Vector((0.0, -0.055, 0.052))
    bak(m + Vector((-0.12, -0.42, 0.13)), m, 92, 7.1, (0.0, -0.066, 0.045))


def sahne_parcalar():
    """Kutudan çıkanlar: gövde, çevirmeli taban, duy + ampul, kablo"""
    a = Lamba("portre", parcali=True)
    a.isik(0)
    a.govde.location = Vector((-0.098, 0.03, 0))
    a.govde.rotation_euler.z = math.radians(18)
    a.taban.location = Vector((0.085, 0.045, 0))
    a.taban.rotation_euler.z = math.radians(150)
    # Duy ve ampul: masada yan yana, dik
    duy, somun, vida, boyun, cam = a.duy
    for o in (duy, somun):
        o.location += Vector((0.05, -0.095, -0.0072))
    for o in (vida, boyun, cam):
        o.location += Vector((0.115, -0.085, -0.0432))
    zemin = mat_duvar("zemin", (0.5, 0.45, 0.38, 1))
    kutu("zemin", (8, 8, 0.02), Vector((0, 0, -0.01)), 0, zemin, 0)
    kutu("fon", (8, 0.02, 6), Vector((0, 2.2, 2.5)), 0, zemin, 0)
    kablo([(0.05, -0.095, 0.003), (0.03, -0.105, 0.003), (-0.03, -0.13, 0.003), (-0.12, -0.12, 0.003), (-0.17, -0.085, 0.003), (-0.235, -0.1, 0.003), (-0.5, -0.02, 0.003)],
          anahtar=((-0.1125, -0.1165, 0), math.radians(-12)))
    isik_alan("ana", Vector((-0.95, -0.75, 1.0)), Vector((0, 0, 0.04)), 0.45, 24, (1.0, 0.95, 0.87))
    isik_alan("kenar", Vector((0.8, 0.7, 0.8)), Vector((0, 0, 0.05)), 0.5, 9, (1.0, 0.84, 0.64))
    isik_alan("dolgu", Vector((0.9, -1.1, 0.6)), Vector((0, 0, 0.04)), 1.0, 6, SERIN)
    dunya("#ffffff", 0.18)
    sc.view_settings.exposure = 0.1
    m = Vector((-0.005, -0.01, 0.055))
    bak(m + Vector((0.02, -0.95, 0.62)), m, 104, 11)


# ---------------------------------------------------------------- HAREKET
def yumusak(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def anim():
    """Yatak başucunda dört lamba sırayla yanar ve söner; kamera ağır ağır yay çizer (8 sn)."""
    N, ADIM = 192, 48
    lambalar = [Lamba(a, don=math.radians(d)) for a, d in (("portre", 4), ("altigen", -12), ("panel", 6), ("ay", -42))]
    basucu()
    gece_isigi(2.4, 1.8)
    # Sönük gövdeyi ay ışığı gösterir; lamba yandıkça çekilir
    isik_alan("sonuk", Vector((-1.7, -0.7, 1.5)), Vector((0, 0, 0.05)), 0.5, 1, (0.62, 0.74, 1.0))
    haric("sonuk", *[l.govde for l in lambalar], durum="INCLUDE")
    haric("dolgu", *[l.govde for l in lambalar])
    sc.view_settings.exposure = 0.1
    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        i, k = divmod(f - 1, ADIM)
        for j, l in enumerate(lambalar):
            l.gizle(j != i)
        # Sönükken görünür, yanar, bekler, söner
        g = yumusak((k - 5) / 11) * (1 - yumusak((k - 40) / 7))
        lambalar[i].isik(g)
        bpy.data.objects["sonuk"].data.energy = 26 * (1 - g) ** 2
        if g > 0:
            lambalar[i].kabuk.hide_render = False
        a = math.radians(-9 + 20 * yumusak((f - 1) / (N - 1)))
        m = Vector((0.02, 0, 0.086))
        bak(m + Vector((math.sin(a) * 0.98, -math.cos(a) * 0.98, 0.33)), m, 72, 4.5, (0, -0.06, 0.09))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if KIP == "anim":
    sc.render.use_persistent_data = True
    anim()
else:
    {"kapak": sahne_kapak, "acikkapali": sahne_acikkapali, "altigen": sahne_altigen, "panel": sahne_panel, "ay": sahne_ay,
     "yakin": sahne_yakin, "parcalar": sahne_parcalar}[KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
