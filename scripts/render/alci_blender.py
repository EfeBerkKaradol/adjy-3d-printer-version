# -*- coding: utf-8 -*-
"""Hazır ürünlerin (alçı döküm ve köklendirme standı) mağaza kareleri (Blender 4.x, Cycles).

    blender -b -P scripts/render/alci_blender.py -- <glb klasörü> <slug> <kare 1|2> <çıktı.png>

<glb klasörü>/<slug>.glb ürünün mağazadaki modelidir (products.modelFileUrl); ürün yalnız o
ağdan çizilir. Mum, tütsü, dal, boya kabı gibi eşyalar satılmayan aksesuardır.
ADJY_BOY kenar (piksel), ADJY_ORNEK örnek sayısı.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Euler, Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from ortam import cubuk, isik_alan, kitaplar, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402
from yilbasi_ortam import bak, dunya, sc  # noqa: E402
from esya import doner, mat_kumas, vazo_dal, yuzey  # noqa: E402

KLASOR, SLUG, KARE, CIKTI = sys.argv[sys.argv.index("--") + 1:][:4]
KARE = int(KARE)
rnd = random.Random(7)
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 224))
sc.cycles.denoising_use_gpu = True
sc.cycles.max_bounces = 12
sc.cycles.transparent_max_bounces = 48
sc.render.resolution_x = sc.render.resolution_y = int(os.environ.get("ADJY_BOY", 1100))


# ---------------------------------------------------------------- MALZEME
def mat_alci(ad="alci", renk="#ebe6dc"):
    """Mat döküm: hafif ton oynaması, ince gözenek"""
    m = mat_duz(ad, renk, 0.88)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Specular IOR Level"].default_value = 0.22
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = 55, 8
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB")
    a, b = rgb(renk), rgb(renk)
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.3, 0.72
    r.color_ramp.elements[0].color = (a[0] * 0.90, a[1] * 0.885, a[2] * 0.86, 1)
    r.color_ramp.elements[1].color = b
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], p.inputs["Base Color"])
    ince = nt.nodes.new("ShaderNodeTexNoise")
    ince.inputs["Scale"].default_value, ince.inputs["Detail"].default_value = 900, 4
    nt.links.new(tc.outputs["Object"], ince.inputs["Vector"])
    v = nt.nodes.new("ShaderNodeTexVoronoi")
    v.inputs["Scale"].default_value = 210
    nt.links.new(tc.outputs["Object"], v.inputs["Vector"])
    g = nt.nodes.new("ShaderNodeMapRange")  # seyrek gözenek
    g.inputs["From Min"].default_value, g.inputs["From Max"].default_value = 0.0, 0.11
    nt.links.new(v.outputs["Distance"], g.inputs["Value"])
    t = nt.nodes.new("ShaderNodeMath")
    t.operation = "MULTIPLY_ADD"
    t.inputs[1].default_value = 0.35
    nt.links.new(ince.outputs["Fac"], t.inputs[0])
    nt.links.new(g.outputs["Result"], t.inputs[2])
    bm = nt.nodes.new("ShaderNodeBump")
    bm.inputs["Strength"].default_value, bm.inputs["Distance"].default_value = 0.35, 0.00022
    nt.links.new(t.outputs[0], bm.inputs["Height"])
    nt.links.new(bm.outputs["Normal"], p.inputs["Normal"])
    return m


def mat_tas(ad="tas", acik="#d8cbb8", koyu="#b9a68d"):
    """Traverten tabla: yatay damarlı"""
    m = mat_duz(ad, acik, 0.45)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2.2, 15, 15)
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Distortion"].default_value = 1.6, 9, 0.6
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.32, 0.66
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = rgb(koyu), rgb(acik)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], p.inputs["Base Color"])
    return m


# ---------------------------------------------------------------- ÜRÜN
def urun(mat=None, don=0.0):
    once = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(KLASOR, SLUG + ".glb"))
    yeni = [o for o in bpy.data.objects if o not in once]
    aglar = [o for o in yeni if o.type == "MESH"]
    bpy.context.view_layer.update()
    for o in aglar:
        w = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = w
        # Dışa aktarımda köşeler yüz yüz kopyalanmış olabilir: birleştir, yumuşat
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if o.data.has_custom_normals:
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.remove_doubles(threshold=0.00002)
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32))
        if mat:
            o.data.materials.clear()
            o.data.materials.append(mat)
        o.rotation_mode = "XYZ"  # glTF dörtey getirir, o hâlde rotation_euler yok sayılır
        o.rotation_euler.z = don
    bpy.context.view_layer.update()
    return aglar


def yer(x, y, z=1.0, yon=(0, 0, -1)):
    """(x, y) noktasında ürünün üst yüzü"""
    d = bpy.context.evaluated_depsgraph_get()
    ok, p, *_ = sc.ray_cast(d, Vector((x, y, z)), Vector(yon))
    return p if ok else None


# ---------------------------------------------------------------- SAHNE
def masa(tur="ceviz", duvarY=0.42, duvarRenk="#a9a08f"):
    m = {"ceviz": lambda: mat_ahsap("masa", "#4a2f1c", "#96653d", 0.0, derz=0, cila=0.25), "mese": lambda: mat_ahsap("masa", "#a98660", "#d8b78d", 0.0, derz=0, cila=0.15), "tas": mat_tas}[tur]()
    kutu("masa", (2.6, 1.7, 0.04), Vector((0, duvarY - 0.85, -0.02)), 0, m, 0.004)
    kutu("duvar", (6, 0.04, 3), Vector((0, duvarY + 0.02, 1)), 0, mat_duvar("duvar", rgb(duvarRenk)), 0)


def isik(pencere=14, dolgu=2.5, ton="#ffe9cf", dis=0.28, yon=(-0.85, -0.35, 0.75), boy=0.28):
    p = isik_alan("pencere", Vector(yon), Vector((0, 0, 0.03)), boy, pencere, rgb(ton)[:3])
    d = isik_alan("dolgu", Vector((0.9, -1.0, 0.6)), Vector((0, 0, 0.04)), 0.9, dolgu, rgb("#dfe8f7")[:3])
    p.visible_camera = d.visible_camera = False
    dunya("#e9e4da", dis)


def keten(x0, x1, y0, y1, renk="#cfc3ad", z=0.0):
    f = lambda u, v: Vector((x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + 0.0018 + 0.0016 * noise.noise(Vector((u * 5, v * 4, 1))) + 0.0007 * noise.noise(Vector((u * 14, v * 12, 5)))))
    o = yuzey("keten", 160, 160, f, mat_kumas("keten", renk, 2600, 0.7, 0.2))
    o.modifiers.new("kal", "SOLIDIFY").thickness = 0.0014


def tutsu(dip, yon, boy=0.21, yanan=True):
    """Gerçek ölçüde çubuk tütsü: 21 cm, alt 4,5 cm çıplak bambu Ø1,5, hamuru Ø3; üst ucu kor"""
    yon = Vector(yon).normalized()
    cubuk("bambu", dip, dip + yon * 0.045, 0.00075, mat_duz("bambu", "#c49a5f", 0.7), 12)
    cubuk("tutsu", dip + yon * 0.045, dip + yon * boy, 0.00155, mat_duz("tutsu", "#4b3626", 0.95), 16)
    uc = dip + yon * boy
    if yanan:
        k = mat_duz("kor", "#3a0d04", 0.9)
        p = k.node_tree.nodes["Principled BSDF"]
        p.inputs["Emission Color"].default_value = rgb("#ff5a1c")
        p.inputs["Emission Strength"].default_value = 7
        cubuk("kor", uc, uc + yon * 0.003, 0.00165, k, 16)
        cubuk("kul", uc + yon * 0.003, uc + yon * 0.007, 0.0015, mat_duz("kul", "#b9b4ac", 1.0), 16)
    return uc + yon * 0.007


def mat_duman(guc):
    m = bpy.data.materials.new("duman")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    c = nt.nodes.new("ShaderNodeOutputMaterial")
    k = nt.nodes.new("ShaderNodeMixShader")
    s = nt.nodes.new("ShaderNodeBsdfTransparent")
    d = nt.nodes.new("ShaderNodeEmission")
    d.inputs["Color"].default_value = rgb("#f1efec")
    d.inputs["Strength"].default_value = 0.75
    a = nt.nodes.new("ShaderNodeAttribute")
    a.attribute_name = "alfa"
    q = nt.nodes.new("ShaderNodeMath")
    q.operation = "MULTIPLY"
    q.inputs[1].default_value = guc
    nt.links.new(a.outputs["Fac"], q.inputs[0])
    nt.links.new(q.outputs[0], k.inputs[0])
    nt.links.new(s.outputs[0], k.inputs[1])
    nt.links.new(d.outputs[0], k.inputs[2])
    nt.links.new(k.outputs[0], c.inputs["Surface"])
    return m


def serit(ad, yol, en, alfa, mat, nu=22, nv=180, burk=0.0):
    """Duman şeridi: yol(v) merkez, en(v) genişlik, alfa(u, v) saydamlık"""
    def f(u, v):
        a = burk * v + 0.5 * noise.noise(Vector((v * 3, 7.0, len(ad))))
        yn = Vector((math.cos(a), math.sin(a), 0))
        return yol(v) + yn * (u - 0.5) * en(v)
    o = yuzey(ad, nu, nv, f, mat)
    at = o.data.attributes.new("alfa", "FLOAT", "POINT")
    at.data.foreach_set("value", [alfa(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)])
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    return o


def duman(uc, boy=0.24, guc=0.5, tohum=1.0, egil=0.0):
    """Yükselen tütsü dumanı: ilk 7–8 cm düz ince ip, sonra kıvrılan tül"""
    m = mat_duman(guc)
    for k in range(5):
        def yol(v, k=k):
            g = max(0, v - 0.3) ** 1.5 * 1.5
            return uc + Vector((g * 0.075 * noise.noise(Vector((v * 3.4 + tohum, k * 0.22, 0))) + egil * v * v + g * 0.03 * math.sin(v * 9 + tohum), g * 0.05 * noise.noise(Vector((v * 3 + 9, k * 0.3, tohum))), v * boy))
        serit(f"duman{k}", yol, lambda v, k=k: 0.0014 + 0.06 * max(0, v - 0.24) ** 1.4 * (0.6 + 0.2 * k),
              lambda u, v, k=k: (math.sin(math.pi * u) ** 1.6) * (1 - v) ** 1.3 * min(1, 0.22 + 0.5 / (1 + 22 * max(0, v - 0.24))) * (0.6 + 0.8 * abs(noise.noise(Vector((u * 2.2 + k, v * 7, tohum))))), m, burk=1.2 + k * 0.5)


def mum(dip, boy, r, yanan=True):
    silindir("mum", r, boy, dip, mat_duz("mum", "#efe3cf", 0.45, **{"Subsurface Weight": 0.4}), r2=r * 0.86, kose=64)
    ust = dip + Vector((0, 0, boy))
    cubuk("fitil", ust - Vector((0, 0, 0.002)), ust + Vector((0.0006, 0, 0.009)), 0.0007, mat_duz("fitil", "#201814", 0.95), 10)
    if yanan:
        am = bpy.data.materials.new("alev")
        am.use_nodes = True
        e = am.node_tree.nodes["Principled BSDF"]
        e.inputs["Base Color"].default_value = (0, 0, 0, 1)
        e.inputs["Emission Color"].default_value = rgb("#ffb65c")
        e.inputs["Emission Strength"].default_value = 16
        pr = [(0, 0), (0.0022, 0.002), (0.0036, 0.006), (0.0037, 0.010), (0.0028, 0.016), (0.0014, 0.0225), (0, 0.028)]
        o = doner("alev", pr, ust + Vector((0.0004, 0, 0.005)), am, 32)
        o.visible_shadow = False
        nl = bpy.data.lights.new("mumIsik", "POINT")
        nl.energy, nl.shadow_soft_size, nl.color = 0.55, 0.006, rgb("#ffb060")[:3]
        q = bpy.data.objects.new("mumIsik", nl)
        q.location = ust + Vector((0, 0, 0.018))
        sc.collection.objects.link(q)


def cakil(x, y, r, renk):
    s = rnd.random() * 9
    f = lambda u, v: Vector((x, y, r * 0.42)) + Vector((r * math.sin(math.pi * v) * math.cos(math.tau * u), r * 0.78 * math.sin(math.pi * v) * math.sin(math.tau * u), r * 0.42 * math.cos(math.pi * v))) * (1 + 0.12 * noise.noise(Vector((math.cos(math.tau * u) + s, math.sin(math.tau * u), v * 2))))
    yuzey("cakil", 40, 24, f, mat_duz("cakil", renk, 0.6), True)


def sise(x, y, z, renk):
    """Küçük boya kabı"""
    silindir("kap", 0.0135, 0.021, Vector((x, y, z)), mat_duz("kap", "#f4f1ea", 0.25), kose=48)
    silindir("boya", 0.0115, 0.0006, Vector((x, y, z + 0.0208)), mat_duz("boya", renk, 0.2), kose=48)


def firca(a, b, renk="#c0392b"):
    a, b = Vector(a), Vector(b)
    y = (b - a).normalized()
    cubuk("sap", a, b - y * 0.032, 0.0026, mat_duz("sap", renk, 0.3), 20)
    cubuk("bilezik", b - y * 0.033, b - y * 0.017, 0.0024, mat_metal("teneke", "#d8d4cb", 0.25), 20)
    cubuk("kil", b - y * 0.017, b, 0.0021, mat_duz("kil", "#7a4a2a", 0.8), 16)


# ---------------------------------------------------------------- ÜRÜNLER
A = mat_alci()
DERIN = "#5f6b60"

if SLUG == "sandik-tutsuluk":
    urun(A, math.radians(-14))
    bpy.context.view_layer.update()
    R = Euler((0, 0, math.radians(-14))).to_matrix()
    masa("ceviz", 0.46, "#8c8576")
    isik()
    # Tümseği 22° ile delip geçen delik: ağdan okundu
    u = tutsu(R @ Vector((-0.1031, 0, 0.043)), R @ Vector((0.925, 0, 0.379)))
    duman(u, 0.26, 0.55, 2.0, -0.01)
    vazo_dal(Vector((0.21, 0.2, 0)), 0.72, "#cfc4b2")
    for i in range(5):  # yedek çubuklar
        a = Vector((-0.02 + i * 0.006, -0.105 + rnd.uniform(-0.004, 0.004), 0.0022))
        w = Vector((math.cos(-0.35 + rnd.uniform(-0.08, 0.08)), math.sin(-0.35 + rnd.uniform(-0.08, 0.08)), 0))
        cubuk("yedek", a - w * 0.05, a + w * 0.115, 0.0015, mat_duz("tutsuY", "#4b3626", 0.95), 14)
        cubuk("yedekB", a - w * 0.095, a - w * 0.05, 0.00075, mat_duz("bambuY", "#c49a5f", 0.7), 10)
    if KARE == 1:
        m = Vector((0.0, 0.0, 0.06))
        bak(m + Vector((-0.12, -0.92, 0.40)), m, 72, 5.6, (0, -0.03, 0.03))
    else:
        m = Vector((-0.055, 0.0, 0.035))
        bak(m + Vector((-0.2, -0.42, 0.25)), m, 72, 5.6, (-0.09, 0.0, 0.04))
elif SLUG == "besik-palo-santo-tablasi":
    g = urun(A, math.radians(12))
    masa("tas", 0.44, "#b7a48d")
    isik(15, 2.5)
    R = Euler((0, 0, math.radians(12))).to_matrix()
    # Palo santo: 92 × 12,5 × 11,5 mm (piyasadaki çubuk 8–10 cm). İki V beşiğe (x −9 ve +45)
    # oturur, iki ucu da tepsinin içinde kalır; yanan uç tepsinin geniş yanında, külü içine düşer.
    zb = max(yer(*(R @ Vector((x, y, 0))).xy).z for x in (-0.009, 0.045) for y in (-0.0062, 0.0062)) + 0.00575
    ag = mat_ahsap("palo", "#8f6238", "#dcb27c", math.pi / 2, derz=0, cila=0.0)
    kutu("palo", (0.086, 0.0125, 0.0115), R @ Vector((0.011, 0, zb)), math.radians(12), ag, 0.0012)
    kutu("yanik", (0.007, 0.0127, 0.0117), R @ Vector((0.0565, 0, zb)), math.radians(12), mat_duz("yanik", "#1c1614", 0.95), 0.0014)
    duman(R @ Vector((0.0585, 0, zb + 0.0085)), 0.24, 0.5, 5.0, 0.02)
    keten(-0.28, 0.02, -0.2, 0.3, "#c9bca4")
    g[0].location.z = 0.0034
    for n in ("palo", "yanik"):
        bpy.data.objects[n].location.z += 0.0034
    for x, y, r, c in ((0.16, 0.1, 0.022, "#8a8378"), (0.2, 0.06, 0.015, "#5c5750"), (0.135, 0.145, 0.013, "#cfc6b8")):
        cakil(x, y, r, c)
    if KARE == 1:
        m = Vector((0.006, 0.0, 0.05))
        bak(m + Vector((-0.1, -0.68, 0.40)), m, 78, 5.6, (0, -0.03, 0.02))
    else:
        m = Vector((0.0, 0.0, 0.012))
        bak(m + Vector((-0.1, -0.28, 0.52)), m, 84, 8)
elif SLUG == "mantar-tutsuluk":
    g = urun(A, math.radians(-6))
    masa("ceviz", 0.44, DERIN)
    isik(14, 3)
    R = Euler((0, 0, math.radians(-6))).to_matrix()
    # Ağdan okundu: büyük şapkadaki Ø18 düz çukurun tabanı, küçük şapkadaki Ø3 deliğin dibi ve ekseni
    t = R @ Vector((-0.02686, 0.00164, 0.0638))
    kt = doner("koni", [(0, 0), (0.0062, 0), (0.0065, 0.001), (0.0011, 0.027), (0, 0.028)], t, mat_duz("koni", "#5a4634", 0.95), 48)
    kr = mat_duz("korK", "#2a0d06", 0.9)
    kr.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = rgb("#ff5a1c")
    kr.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 5
    doner("korK", [(0.0014, 0.0262), (0.0009, 0.0284), (0, 0.0291)], t, kr, 24)
    duman(t + Vector((0, 0, 0.029)), 0.22, 0.55, 3.0)
    tutsu(R @ Vector((0.03315, 0.00357, 0.02805)), R @ Vector((0, -0.17, 0.985)), 0.21, False)
    vazo_dal(Vector((-0.2, 0.22, 0)), 0.7, "#d9cfbd")
    kitaplar(Vector((0.25, 0.24, 0)), 0.2, rnd)
    if KARE == 1:
        m = Vector((0.0, 0.0, 0.106))
        bak(m + Vector((0.06, -0.98, 0.32)), m, 76, 5.6, (0, -0.03, 0.04))
    else:
        m = Vector((-0.008, 0.0, 0.045))
        bak(m + Vector((0.17, -0.36, 0.22)), m, 72, 5.6, (-0.01, -0.02, 0.05))
elif SLUG == "peri-bacasi-geri-akis-tutsuluk":
    g = urun(A)
    masa("ceviz", 0.44, "#4d5149")
    isik(11, 1.6, dis=0.16)
    v = [q.co for q in g[0].data.vertices]
    # Koni yuvası (ağdan): merkez −8,7 / 26,7, taban z 125; ortasındaki Ø5 kanal ön pencereye iner
    b = Vector((-0.0087, 0.0267, 0.125))
    doner("koni", [(0, 0), (0.0062, 0), (0.0065, 0.001), (0.0011, 0.027), (0, 0.028)], b, mat_duz("koni", "#5a4634", 0.95), 48)
    kr = mat_duz("korK", "#2a0d06", 0.9)
    kr.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = rgb("#ff5a1c")
    kr.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 5
    doner("korK", [(0.0014, 0.0262), (0.0009, 0.0284), (0, 0.0291)], b, kr, 24)
    # Geri akış: duman ön oluktan iner, havuza yayılır
    dm = mat_duman(0.8)
    delik = [q for q in v if abs(q.x - b.x) < 0.004 and 0.055 < q.z < 0.075]
    ony = min((q.y for q in delik), default=b.y - 0.012)
    yolZ = [0.068 - i * 0.002 for i in range(26)]
    noktalar = []
    for z in yolZ:
        p = yer(b.x, -0.3, z, (0, 1, 0))
        noktalar.append(Vector((b.x, (p.y if p else ony) - 0.0022, z)))
    for i in range(2, len(noktalar) - 2):  # oluğun yüzünü yumuşat
        noktalar[i].y = sum(noktalar[j].y for j in range(i - 2, i + 3)) / 5

    def ak(v, k=0):
        x = v * (len(noktalar) - 1)
        i = min(len(noktalar) - 2, int(x))
        q = noktalar[i].lerp(noktalar[i + 1], x - i)
        return q + Vector((0.0012 * noise.noise(Vector((v * 6, k * 2.0, 0))), -0.0012 * k, 0))
    for k in range(4):
        serit(f"akis{k}", lambda v, k=k: ak(v, k), lambda v, k=k: 0.0055 + 0.016 * v * v + 0.002 * k, lambda u, v, k=k: math.sin(math.pi * u) ** 1.3 * min(1, v * 9) * (0.3 + 1.3 * abs(noise.noise(Vector((u * 3.5 + k * 1.7, v * 4, 2))))), dm, burk=0.0)
    hz = yer(b.x + 0.004, -0.024)
    son = Vector((b.x + 0.004, -0.024, 0))
    for k in range(9):  # havuzdaki tabaka
        zt = hz.z + 0.0015 + 0.0013 * k
        r = 0.046 - 0.003 * k
        o = yuzey(f"havuz{k}", 90, 30, lambda u, v, r=r, zt=zt, k=k: Vector((son.x, son.y, zt)) + Vector((r * 1.15 * v * math.cos(math.tau * u), r * 0.56 * v * math.sin(math.tau * u), 0.005 * noise.noise(Vector((v * 3 * math.cos(math.tau * u), v * 3 * math.sin(math.tau * u), k * 0.4))))), dm, True)
        at = o.data.attributes.new("alfa", "FLOAT", "POINT")
        at.data.foreach_set("value", [max(0, (1 - j / 30)) ** 0.8 * max(0, 0.42 + 1.0 * noise.noise(Vector((2.4 * j / 30 * math.cos(math.tau * i / 90), 2.4 * j / 30 * math.sin(math.tau * i / 90), k * 0.35)))) for j in range(31) for i in range(90)])
        o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    # Geri akış konisinde duman aşağı iner; uçtan yalnız kısa, soluk bir iz çıkar
    duman(b + Vector((0, 0, 0.029)), 0.05, 0.16, 4.0)
    vazo_dal(Vector((0.2, 0.2, 0)), 0.75, "#8c7a66", "#7c8266")
    for x, y, r, c in ((-0.15, -0.03, 0.017, "#6b645b"), (-0.175, 0.02, 0.024, "#a79c8c")):
        cakil(x, y, r, c)
    if KARE == 1:
        m = Vector((0.0, 0.0, 0.07))
        bak(m + Vector((0.08, -0.86, 0.24)), m, 82, 5.6, (0, -0.04, 0.05))
    else:
        m = Vector((0.0, 0.0, 0.042))
        bak(m + Vector((-0.2, -0.42, 0.24)), m, 78, 5.6, (0, -0.03, 0.04))
elif SLUG == "amfi-cubuk-tutsuluk":
    urun(A)
    masa("tas", 0.46, "#8f8272")
    isik(15, 3)
    # Modeldeki deliğin dibi ve ekseni (22°): ağdan okundu
    u = tutsu(Vector((-0.1122, -0.0008, 0.0114)), Vector((0.927, 0, 0.374)))
    duman(u, 0.24, 0.55, 6.0)
    kitaplar(Vector((0.2, 0.21, 0)), 0.25, rnd)
    for x, y, r, c in ((-0.14, -0.05, 0.016, "#7b746a"), (-0.17, -0.015, 0.022, "#c3b8a6"), (-0.115, -0.075, 0.010, "#4f4a44")):
        cakil(x, y, r, c)
    if KARE == 1:
        m = Vector((0.0, 0.0, 0.05))
        bak(m + Vector((-0.1, -0.94, 0.42)), m, 74, 5.6, (0, -0.03, 0.01))
    else:
        m = Vector((-0.062, 0.02, 0.016))
        bak(m + Vector((-0.12, -0.36, 0.27)), m, 74, 5.6, (-0.08, 0.0, 0.015))
elif SLUG == "heykelsi-samdan":
    urun(A)
    masa("tas", 0.46, "#7d5a48")
    isik(9, 1.6, dis=0.14)
    dip = yer(0, 0).z
    ry = yer(0, 0, 0.146, (1, 0, 0)) if dip < 0.146 else None
    r = (ry.x if ry else 0.0115) - 0.0004
    mum(Vector((0, 0, dip)), 0.15 - dip + 0.13, min(r, 0.0125))
    vazo_dal(Vector((-0.17, 0.2, 0)), 0.85, "#d9cfbd")
    kitaplar(Vector((0.2, 0.2, 0)), -0.2, rnd)
    sc.view_settings.exposure = 0.25
    if KARE == 1:
        m = Vector((0.0, 0.0, 0.142))
        bak(m + Vector((0.12, -1.12, 0.16)), m, 80, 5.6, (0, -0.03, 0.1))
    else:
        m = Vector((0.0, 0.0, 0.106))
        bak(m + Vector((-0.22, -0.5, 0.17)), m, 80, 5.6, (-0.01, -0.03, 0.1))
elif SLUG == "sarilan-cift-heykeli":
    urun(A, math.radians(10 if KARE == 1 else -24))
    masa("ceviz", 0.44, "#a9766a")
    isik(12, 2.2, dis=0.2)
    kitaplar(Vector((0.2, 0.16, 0)), 0.2, rnd)
    vazo_dal(Vector((-0.19, 0.2, 0)), 0.85, "#d9cfbd")
    if KARE == 1:
        m = Vector((0.0, 0.0, 0.1))
        bak(m + Vector((0.08, -0.98, 0.16)), m, 86, 5.6, (0, -0.03, 0.11))
    else:
        m = Vector((0.0, 0.0, 0.112))
        bak(m + Vector((0.2, -0.54, 0.1)), m, 80, 5.6, (0, -0.02, 0.13))
elif SLUG == "boyanabilir-alci-figur-seti":
    g = urun(A)
    for o, x, y, d in zip(sorted(g, key=lambda o: o.bound_box[0][0]), (0.028, 0.012, -0.012, -0.028), (0.0, -0.02, 0.012, -0.012), (0.1, 0.25, 0, -0.2)):
        c = sum((Vector(q) for q in o.bound_box), Vector()) / 8
        o.location = Vector((x, y, 0)) + Vector((c.x, c.y, 0)) - Euler((0, 0, d)).to_matrix() @ Vector((c.x, c.y, 0))
        o.rotation_euler.z = d
    masa("mese", 0.42, "#8fa39a")
    isik(14, 3.2, dis=0.32)
    for i, c in enumerate(("#d2402f", "#f0a92c", "#3f8f5a", "#2f6fb0", "#f3efe6", "#e58aa3")):
        sise(-0.078 + i * 0.0325, -0.098 + 0.006 * math.sin(i * 2.1), 0.0, c)
    firca((0.13, -0.15, 0.0045), (-0.035, -0.142, 0.0035))
    firca((0.19, -0.06, 0.0045), (0.128, -0.128, 0.0035), "#2f6fb0")
    if KARE == 1:
        m = Vector((0.0, -0.025, 0.026))
        bak(m + Vector((0.05, -0.92, 0.36)), m, 84, 7.1, (0, -0.02, 0.03))
    else:
        m = Vector((0.04, 0.0, 0.036))
        bak(m + Vector((0.14, -0.46, 0.14)), m, 66, 5.6, (0.04, -0.02, 0.04))
elif SLUG == "cam-tuplu-koklendirme-standi":
    g = urun()
    for o in g:
        if "tüp (" not in o.name:
            for ms in o.data.materials:
                ms.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.5
    # Dolu tüp ağları yerine aynı ölçüde cam, su ve çelik
    tup = next(o for o in g if "tüp (" in o.name)
    v = [q.co for q in tup.data.vertices]
    x0, x1 = min(q.x for q in v), max(q.x for q in v)
    ay = (min(q.y for q in v) + max(q.y for q in v)) / 2
    r = (max(q.y for q in v) - min(q.y for q in v)) / 2
    z0, z1 = min(q.z for q in v), max(q.z for q in v)
    tup.hide_render = True

    def ince(ad, renk, yansi):
        """İnce cidarlı cam: kırılmadan geçirir, kenarda parlar"""
        m = bpy.data.materials.new(ad)
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        c, k, s = nt.nodes.new("ShaderNodeOutputMaterial"), nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeBsdfTransparent")
        g, l = nt.nodes.new("ShaderNodeBsdfGlossy"), nt.nodes.new("ShaderNodeLayerWeight")
        s.inputs["Color"].default_value = rgb(renk)
        g.inputs["Roughness"].default_value = 0.03
        # Fresnel arka yüzde tam yansıma verip tüpü karartıyor: yalnızca ön yüz, kenara doğru
        geo, ust, carp, yok = (nt.nodes.new(t) for t in ("ShaderNodeNewGeometry", "ShaderNodeMath", "ShaderNodeMath", "ShaderNodeMath"))
        ust.operation, carp.operation, yok.operation = "POWER", "MULTIPLY", "MULTIPLY_ADD"
        nt.links.new(l.outputs["Facing"], ust.inputs[0])
        ust.inputs[1].default_value = 4
        nt.links.new(geo.outputs["Backfacing"], yok.inputs[0])
        yok.inputs[1].default_value, yok.inputs[2].default_value = -yansi, yansi
        nt.links.new(ust.outputs[0], carp.inputs[0])
        nt.links.new(yok.outputs[0], carp.inputs[1])
        nt.links.new(carp.outputs[0], k.inputs[0])
        nt.links.new(s.outputs[0], k.inputs[1])
        nt.links.new(g.outputs[0], k.inputs[2])
        nt.links.new(k.outputs[0], c.inputs["Surface"])
        return m
    cam, su = ince("cam", "#f3faf8", 0.7), ince("su", "#dcefe9", 0.15)
    yp = [mat_duz(f"yp{i}", c, 0.42, **{"Subsurface Weight": 0.1}) for i, c in enumerate(("#3f7a43", "#5a9150", "#336b3d"))]
    sp, kk = mat_duz("sp", "#5f8a49", 0.6), mat_duz("kk", "#efe9da", 0.7)
    r = min(r, 0.0125)
    for i in range(3):
        x = x0 + r + (x1 - x0 - 2 * r) * i / 2
        n = 12
        dis = [(r * math.sin(math.pi / 2 * t / n), r * (1 - math.cos(math.pi / 2 * t / n))) for t in range(n + 1)] + [(r, z1 - z0 - 0.002), (r + 0.0012, z1 - z0)]
        ri = r - 0.0011
        icp = [(ri, z1 - z0), (ri, r)] + [(ri * math.cos(math.pi / 2 * t / n), r - ri * math.sin(math.pi / 2 * t / n)) for t in range(1, n + 1)]
        doner("cam", dis + icp, Vector((x, ay, z0)), cam, 64)
        rs, hs = ri - 0.0001, (z1 - z0) * (0.62 + 0.06 * i)
        doner("su", [(rs * math.sin(math.pi / 2 * t / n), r - rs * math.cos(math.pi / 2 * t / n)) for t in range(n + 1)] + [(rs, hs), (0, hs)], Vector((x, ay, z0)), su, 64)
        dip = Vector((x + 0.002, ay, z0 + 0.05))
        for q in range(8):  # kökler
            a, e = math.tau * q / 8 + i, rnd.uniform(0.3, 0.9)
            pt = dip
            for s in range(5):
                nx = pt + Vector((0.0016 * math.cos(a + s * 0.4) * e, 0.0016 * math.sin(a + s * 0.4) * e, -rnd.uniform(0.003, 0.0055)))
                cubuk("kok", pt, nx, 0.00035, kk, 6)
                pt = nx
        boy = 0.17 + 0.03 * (i % 2)
        eg = (-0.12, 0.05, 0.16)[i]
        sap = [dip + Vector((eg * (t / 14) ** 1.6 * boy, 0.02 * (t / 14) ** 2, t / 14 * boy)) for t in range(15)]
        for a, b in zip(sap, sap[1:]):
            cubuk("sap", a, b, 0.0013, sp, 10)
        for t in range(9, 15):
            for s in (-1, 1):
                az = t * 2.4 + (0 if s > 0 else math.pi)
                yn = Vector((math.cos(az), math.sin(az) * 0.8, 0.55)).normalized()
                L_ = (0.05 - 0.0028 * (t - 9)) * rnd.uniform(0.85, 1.1)
                yan = yn.cross(Vector((0, 0, 1))).normalized()
                nrm = yan.cross(yn).normalized()

                def f(u, w, p=sap[t], yn=yn, yan=yan, nrm=nrm, L_=L_):
                    en = L_ * 0.3 * math.sin(math.pi * min(1, u * 0.98 + 0.01)) ** 0.75 * (1.15 - 0.5 * u)
                    return p + yn * (u * L_) + yan * ((w - 0.5) * 2 * en) + nrm * (0.35 * en * (abs(w - 0.5) * 2) ** 1.5 - 0.5 * L_ * u * u)
                yuzey("yaprak", 18, 8, f, yp[(t + i) % 3])
    masa("mese", 0.40, "#c9c0ae")
    isik(17, 3.2, dis=0.34)
    vazo_dal(Vector((-0.28, 0.2, 0)), 0.8, "#b5714f")
    if KARE == 1:
        m = Vector((0.0, 0.0, 0.125))
        bak(m + Vector((0.16, -1.12, 0.2)), m, 74, 5.6, (0, -0.03, 0.09))
    else:
        m = Vector((-0.03, 0.0, 0.11))
        bak(m + Vector((-0.26, -0.5, 0.14)), m, 72, 5.6, (-0.05, -0.02, 0.09))

if KARE == 1:
    kam = sc.camera.data
    kam.lens *= {"sandik-tutsuluk": 1.32, "amfi-cubuk-tutsuluk": 1.42, "besik-palo-santo-tablasi": 1.25, "boyanabilir-alci-figur-seti": 1.5, "mantar-tutsuluk": 1.38, "peri-bacasi-geri-akis-tutsuluk": 1.2, "sarilan-cift-heykeli": 1.15, "cam-tuplu-koklendirme-standi": 1.25}.get(SLUG, 1.0)
sc.render.filepath = CIKTI
bpy.ops.render.render(write_still=True)
