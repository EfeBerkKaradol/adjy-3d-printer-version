# -*- coding: utf-8 -*-
"""Taşıyıcı heykel: ürün kareleri ve videosu. Bkz. figur_ortak.py.

    blender -b -P scripts/render/tasiyici_blender.py -- <sahne klasörü> <kip> <çıktı>
Kip: "hasat" | "bahce" | "nobetci" | "yakin" | "dizi" | "parcalar" | "anim".
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figur_ortak import *  # noqa: E402,F403
from esya import vazo_dal  # noqa: E402
from ortam import bitki, defter, kitaplar, kupa  # noqa: E402

FASETLI = {"nobetci", "tas", "tunc"}


def heykel(ad, konum=(0, 0, 0), don=0.0, iz=0.16):
    return Model(ad, konum, don, iz=iz, kesin={"figur": 1 if ad in FASETLI else 50, "yuk": 24 if ad in FASETLI else 50, "kaide": 30})


def eksen(M):
    """Yükün ekseni ve üst kotu (dünya, m)"""
    b = [Vector(k) for k in M.p["yuk"].bound_box]
    o = sum(b, Vector()) / 8
    bpy.context.view_layer.update()
    return M.kok.matrix_world @ Vector((o.x, o.y, max(k.z for k in b)))


def limon(yer, don, olcek=1.0, ana=None):
    """Limon: iğ biçimli gövde, bir ucunda çıkıntı"""
    n, m = 40, 24
    v, y = [], []
    for i in range(m + 1):
        t = math.pi * i / m
        z, r = -math.cos(t) * 0.0285, math.sin(t) ** 0.86 * 0.0215
        z += 0.0055 * max(0, (t - 2.6) / 0.54) ** 2 - 0.003 * max(0, (0.5 - t) / 0.5) ** 2
        for j in range(n):
            a = math.tau * j / n
            v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(m):
        for j in range(n):
            y.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    me = bpy.data.meshes.new("limon")
    me.from_pydata(v, [], y)
    for p in me.polygons:
        p.use_smooth = True
    mt = mat_duz("limon", "#efc220", 0.42, **{"Subsurface Weight": 0.12, "Coat Weight": 0.15})
    nt = mt.node_tree
    g, b = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeBump")
    g.inputs["Scale"].default_value = 700
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.25, 0.0004
    nt.links.new(g.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    me.materials.append(mt)
    o = bpy.data.objects.new("limon", me)
    sc.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale = yer, don, (olcek,) * 3
    o.parent = ana
    return o


LIMON = [((0.017, -0.010, -0.007), (1.2, 0.2, 0.6)), ((-0.018, -0.009, -0.006), (1.4, -0.3, 2.3)), ((0.002, 0.019, -0.007), (1.3, 0.1, 1.5)), ((0.001, -0.004, 0.019), (1.45, 0.25, 0.9))]


def limonlar(M):
    e = eksen(M)
    return [limon(e + Vector(y), d, 0.78) for y, d in LIMON]


def cicek(M, olcek=0.5, tohum=3):
    """Kabın ağzında toprak ve bitki"""
    e = eksen(M)
    bitki(e - Vector((0, 0, 0.105 * olcek + 0.006)), olcek, random.Random(tohum), "#8a5a3c")
    bpy.data.objects.remove(bpy.data.objects["saksi"])  # görünmez; kabın konik altına değiyor


def telefon(M, saat="09:41"):
    """Rafta duran telefon: basamakla sırtlık arasında, sırtlığa yaslı"""
    bpy.context.view_layer.update()
    w, h, t, r = 0.0735, 0.152, 0.0084, 0.010
    cok = lambda k, z: [(sx * (w / 2 - k - r) + r * math.cos(a), sy * (h / 2 - k - r) + h / 2 + r * math.sin(a), z) for sx, sy, b in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (math.radians(b + i * 9) for i in range(11))]
    P, n = cok(0, 0), 44
    me = bpy.data.meshes.new("telefon")
    me.from_pydata(P + [(x, y, t) for x, y, _ in P], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    me.materials.append(mat_duz("telefon", "#17181c", 0.28, Metallic=0.35))
    em = bpy.data.meshes.new("ekran")
    em.from_pydata(cok(0.0032, t + 0.0001), [], [tuple(range(n))])
    s = mat_duz("ekran", "#05070c", 0.09)
    nt = s.node_tree
    g, c, p = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeValToRGB"), nt.nodes["Principled BSDF"]
    x = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(g.outputs["Generated"], x.inputs["Vector"])
    nt.links.new(x.outputs["Y"], c.inputs["Fac"])
    c.color_ramp.elements[0].color, c.color_ramp.elements[1].color = (*rgb("#c9772f")[:3], 1), (*rgb("#16213f")[:3], 1)
    nt.links.new(c.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 0.85
    em.materials.append(s)
    cu = bpy.data.curves.new("saat", "FONT")
    cu.body, cu.size, cu.align_x = saat, 0.017, "CENTER"
    cu.materials.append(mat_duz("saat", "#ffffff", 0.4, **{"Emission Color": (1, 1, 1, 1), "Emission Strength": 1.6}))
    b = [Vector(k) for k in M.p["yuk"].bound_box]
    # Raf düzlemi: sırtlığın boyundan geriye; ağdaki en üst kot − 78·cos18
    zr, yo = max(k.z for k in b) - 78 * math.cos(math.radians(18)) * MM, sum(k.x for k in b) / 8
    a = math.radians(18)
    kok = bpy.data.objects.new("telefon kok", None)
    sc.collection.objects.link(kok)
    # Yerel: x en, y boy, z ekran yönü → sırtlığa yaslı; arka yüz sırtlığın önünde
    yOn = min(k.y for k in b) + 31 * MM + 5 * MM
    D = Matrix(((1, 0, 0, 0), (0, math.sin(a), -math.cos(a), 0), (0, math.cos(a), math.sin(a), 0), (0, 0, 0, 1)))
    kok.matrix_world = M.kok.matrix_world @ Matrix.Translation((yo, yOn - 0.0006, zr + 0.0003)) @ D
    for ad, veri, k in (("telefon", me, (0, 0, 0)), ("ekran", em, (0, 0, 0)), ("saat", cu, (0, 0.108, t + 0.0004))):
        o = bpy.data.objects.new(ad, veri)
        sc.collection.objects.link(o)
        o.parent, o.location = kok, k
        if ad == "telefon":
            q = o.modifiers.new("pah", "BEVEL")
            q.width, q.segments, q.limit_method, q.angle_limit = 0.0012, 3, "ANGLE", 1.0
    return kok


def sahne_hasat():
    M = heykel("hasat", (0, 0, 0), 16)
    limonlar(M)
    oda((0.50, 0.42, 0.33, 1), 0.42, ("#5a3820", "#a5733f"))
    vazo_dal(Vector((-0.30, 0.26, 0)), 1.15, "#e4dccb")
    kitaplar(Vector((0.29, 0.22, 0)), -0.15, random.Random(6))
    limon(Vector((0.125, -0.05, 0.0195)), (1.5, 0, 0.7), 0.9)
    gunes((-0.75, -0.62, 0.62), 2.0)
    isik(11, 2.4, 0.14, 0.2)
    m = Vector((0, 0, 0.130))
    bak(m + Vector((0.02, -1.02, 0.18)), m, 118, 5.0, (0, -0.04, 0.15))


def sahne_bahce():
    M = heykel("bahce", (0, 0, 0), 14)
    cicek(M, 0.54)
    kutu("masa", (3.2, 1.4, 0.03), Vector((0, -0.2, -0.015)), 0, mat_ahsap("kayin", "#b08a5e", "#d8b98c", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 0.5, 1.2)), 0, mat_duvar("duvar", (0.62, 0.60, 0.53, 1)), 0)
    kitaplar(Vector((-0.27, 0.24, 0)), 0.12, random.Random(4))
    kupa(Vector((0.22, 0.10, 0)), 0.6)
    gunes((-0.8, -0.5, 0.5), 1.8)
    isik(7, 1.6, 0.14, 0.13)
    m = Vector((0.004, 0, 0.166))
    bak(m + Vector((0.06, -1.12, 0.20)), m, 90, 5.6, (0, -0.05, 0.15))


def sahne_nobetci():
    M = heykel("nobetci", (0, 0, 0), 22)
    telefon(M, "22:47")
    oda((0.16, 0.19, 0.23, 1), 0.44, ("#3a2416", "#7a4e30"))
    kitaplar(Vector((0.30, 0.24, 0)), -0.2, random.Random(9))
    defter(Vector((-0.24, 0.02, 0)), 0.35, random.Random(2))
    isik(21, 5, 0.14, 0.2)
    isik_alan("lamba", Vector((-0.42, 0.10, 0.52)), Vector((0, 0, 0.12)), 0.14, 3.4, (1.0, 0.72, 0.42))
    m = Vector((0, 0, 0.158))
    bak(m + Vector((0.02, -1.15, 0.24)), m, 96, 5.0, (0, -0.04, 0.17))


def sahne_yakin():
    M = heykel("hasat", (0, 0, 0), 20, iz=0.26)
    limonlar(M)
    oda((0.33, 0.28, 0.23, 1), 0.6, ("#4a2e1b", "#8a5c37"))
    gunes((-0.8, -0.55, 0.5), 2.2, aci=1.2)
    isik(8.5, 1.6, 0.15, 0.16)
    m = Vector((0.0, 0, 0.176))
    bak(m + Vector((0.05, -0.62, 0.03)), m, 104, 7.1, (0.0, -0.02, 0.155))


def sahne_dizi():
    for ad, x, y, d in (("nilufer", -0.165, 0.0, 18), ("tas", 0.0, 0.09, 12), ("tunc", 0.155, 0.0, 6)):
        M = heykel(ad, (x, y, 0), d)
        if ad == "tas":
            cicek(M, 0.52, 8)
    oda((0.47, 0.41, 0.35, 1), 0.6, ("#6b4526", "#b9864f"))
    gunes((-0.7, -0.7, 0.6), 2.0)
    isik(17, 4, 0.14, 0.2)
    m = Vector((-0.004, 0, 0.150))
    bak(m + Vector((0.0, -1.55, 0.24)), m, 104, 9, (0, -0.02, 0.12))


def sahne_parcalar():
    M = heykel("hasat")
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    bpy.context.view_layer.update()
    S, E = Matrix.Rotation(math.radians(-90), 4, "X"), Matrix.Identity(4)
    yer = {"figur": (-0.085, 0.03, 8, E), "yuk": (0.075, 0.055, 0, E), "kaide": (0.055, -0.075, 14, E), "plaket": (-0.055, -0.085, 10, S)}
    for ad, (x, y, z, D0) in yer.items():
        o = M.p[ad]
        v = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
        o.data.vertices.foreach_get("co", v)
        q = v.reshape(-1, 3) @ np.array((Matrix.Rotation(math.radians(z), 4, "Z") @ D0).to_3x3()).T
        mn, mx = q.min(0), q.max(0)
        D = Matrix.Translation((x - (mn[0] + mx[0]) / 2, y - (mn[1] + mx[1]) / 2, -mn[2] + 0.0001)) @ Matrix.Rotation(math.radians(z), 4, "Z") @ D0
        o.matrix_world = D
        if ad == "plaket":
            M.p["yazi"].matrix_world = D
    isik(9, 3, 0.06, 0.2)
    gunes((-0.7, -0.6, 0.8), 1.4)
    m = Vector((0.0, 0.0, 0.066))
    bak(m + Vector((0.02, -0.86, 0.50)), m, 118, 11)


N = 168


def anim():
    """7 sn: kaide, figür, levha, kase, limonlar · sonra öteki hazır heykeller"""
    M = heykel("hasat", (0, 0, 0), 12)
    diger = [heykel(a, (0, 0, 0), 12) for a in ("nobetci", "bahce", "tunc")]
    lim = [limon(eksen(M) + Vector(y), d, 0.78) for y, d in LIMON]
    lz = [o.location.copy() for o in lim]
    oda((0.42, 0.36, 0.30, 1), 0.5, ("#5a3820", "#a5733f"))
    gunes((-0.75, -0.62, 0.62), 2.0)
    isik(12, 2.6, 0.14, 0.2)
    m = Vector((0, 0, 0.142))
    t0 = {"kaide": (1, (0, -60, 0)), "figur": (14, (0, 0, 130)), "plaket": (30, (0, -90, 0)), "yazi": (30, (0, -90, 0)), "yuk": (42, (0, 0, 120))}
    gec = 98
    sure = (N - gec) / 3
    for f, yol in kareler(N):
        a = 0 if f < gec else 1 + min(2, int((f - gec) / sure))
        for i, d in enumerate(diger):
            d.goster(a == i + 1)
        for ad, (b, y) in t0.items():
            t = yum((f - b) / 14)
            M.p[ad].location = Vector(y) * MM * (1 - t)
            M.p[ad].hide_render = a != 0 or f < b
        for i, o in enumerate(lim):
            b = 58 + i * 5
            t = min(1, max(0, (f - b) / 9))
            o.location = lz[i] + Vector((0, 0, 0.16 * (1 - t * t)))
            o.hide_render = a != 0 or f < b
        if a:
            k = min(1, (f - gec - (a - 1) * sure) / 9)
            s = 1 + 0.03 * math.sin(math.pi * k) * (1 - k)
            diger[a - 1].kok.scale = (s, s, s)
        w = math.radians(-20 + 38 * (f - 1) / (N - 1))
        bak(m + Vector((math.sin(w) * 1.06, -math.cos(w) * 1.06, 0.2)), m, 94, 5.0, (0, -0.03, 0.13))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


ciz({"hasat": sahne_hasat, "bahce": sahne_bahce, "nobetci": sahne_nobetci, "yakin": sahne_yakin, "dizi": sahne_dizi, "parcalar": sahne_parcalar}, anim)
