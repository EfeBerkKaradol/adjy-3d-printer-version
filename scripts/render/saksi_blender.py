# -*- coding: utf-8 -*-
"""Kendinden sulamalı saksı: ürün kareleri ve videosu (Blender 4.x, Cycles).

    blender -b -P scripts/render/saksi_blender.py -- <sahne klasörü> <kip> <çıktı>

<sahne klasörü> ../saksi-sahne.py çıktısıdır: aracın bastığı parçalar (dis, ic, fitil,
tabla, bacak) ile su ve toprak gövdeleri. Bitki, mobilya ve oda burada kurulur.

Kip: "pencere" | "ayakli" | "mutfak" | "yakin" | "kesit" | "parcalar" | "anim".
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
from ortam import cubuk, dunya_isigi, isik_alan, kitaplar, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402
from yilbasi_ortam import SERIN, SICAK, bak, dunya, sc  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
BOY = int(os.environ.get("ADJY_BOY", 1100))
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 128))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.cycles.max_bounces = 10
sc.cycles.transparent_max_bounces = 12
sc.render.resolution_x = sc.render.resolution_y = BOY


# ---------------------------------------------------------------- MALZEME
def dugum(nt, tur, **g):
    n = nt.nodes.new(tur)
    for k, v in g.items():
        n.inputs[k.replace("_", " ")].default_value = v
    return n


def mat_plastik(ad, renk, puruz=0.55, yakin=0.25):
    """Baskı plastiği: 0,2 mm katman izi, çok hafif ton oynaması"""
    m = mat_duz(ad, renk, puruz)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    r = p.inputs["Base Color"].default_value[:3]
    g = 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]
    p.inputs["Base Color"].default_value = (*(g + (q - g) * 0.84 for q in r), 1)  # AgX doygunluğu artırır
    p.inputs["Subsurface Weight"].default_value = 0.06
    p.inputs["Subsurface Radius"].default_value = (0.004, 0.003, 0.002)
    p.inputs["Specular IOR Level"].default_value = 0.42
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.bands_direction = "Z"
    w.inputs["Scale"].default_value = math.pi / (10 * 0.0002)
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = yakin
    b.inputs["Distance"].default_value = 0.00004
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def mat_toprak():
    m = mat_duz("toprak", "#33221a", 0.97)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Specular IOR Level"].default_value = 0.15
    tc = nt.nodes.new("ShaderNodeTexCoord")
    a = dugum(nt, "ShaderNodeTexNoise", Scale=260.0, Detail=8.0, Roughness=0.75)
    v = dugum(nt, "ShaderNodeTexVoronoi", Scale=420.0)
    nt.links.new(tc.outputs["Object"], a.inputs["Vector"])
    nt.links.new(tc.outputs["Object"], v.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.33, rgb("#1d120c")
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.7, rgb("#5a4030")
    nt.links.new(a.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], p.inputs["Base Color"])
    t = nt.nodes.new("ShaderNodeMath")
    nt.links.new(a.outputs["Fac"], t.inputs[0])
    nt.links.new(v.outputs["Distance"], t.inputs[1])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.9
    b.inputs["Distance"].default_value = 0.0022
    nt.links.new(t.outputs[0], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def mat_su():
    """Hazne suyu: renkli, saydam; ışığı keser gibi durmasın diye gölgesi yarı saydam"""
    m = bpy.data.materials.new("su")
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = rgb("#9fd4ee")
    p.inputs["Roughness"].default_value = 0.03
    p.inputs["IOR"].default_value = 1.2
    p.inputs["Transmission Weight"].default_value = 0.72
    s = nt.nodes.new("ShaderNodeBsdfTransparent")
    s.inputs["Color"].default_value = (0.62, 0.84, 0.95, 1)
    lp = nt.nodes.new("ShaderNodeLightPath")
    k = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Shadow Ray"], k.inputs["Fac"])
    nt.links.new(p.outputs[0], k.inputs[1])
    nt.links.new(s.outputs[0], k.inputs[2])
    nt.links.new(k.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


def mat_yaprak(ad, koyu, acik, damar="#b9cf96", yan=9.0, puruz=0.36, bant=None):
    """Yaprak: UV'de u enine (0,5 orta damar), v boyuna. Yan damarlar, ton oynaması, ışık geçirgenliği."""
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    L = nt.links.new
    p = nt.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = puruz
    p.inputs["Specular IOR Level"].default_value = 0.45
    uv = nt.nodes.new("ShaderNodeUVMap")
    ay = nt.nodes.new("ShaderNodeSeparateXYZ")
    L(uv.outputs["UV"], ay.inputs[0])

    def mat(islem, a, b=None, c=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = islem
        for i, x in enumerate((a, b, c)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                L(x, n.inputs[i])
        return n.outputs[0]

    uz = mat("MULTIPLY", mat("ABSOLUTE", mat("SUBTRACT", ay.outputs[0], 0.5)), 2.0)  # ortadan uzaklık
    # Ton: yaprak başına rastgele + bulanık leke
    bilgi = nt.nodes.new("ShaderNodeAttribute")
    bilgi.attribute_name = "ton"
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = dugum(nt, "ShaderNodeTexNoise", Scale=28.0, Detail=4.0)
    L(tc.outputs["Object"], n.inputs["Vector"])
    f = mat("ADD", mat("MULTIPLY", bilgi.outputs["Fac"], 0.75), mat("MULTIPLY", n.outputs["Fac"], 0.35))
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.1, rgb(koyu)
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.95, rgb(acik)
    L(f, r.inputs["Fac"])
    renk = r.outputs["Color"]

    def karis(fak, a, b):
        k = nt.nodes.new("ShaderNodeMix")
        k.data_type = "RGBA"
        L(fak, k.inputs["Factor"])
        L(a, k.inputs[6])
        if isinstance(b, str):
            k.inputs[7].default_value = rgb(b)
        else:
            L(b, k.inputs[7])
        return k.outputs[2]

    if bant:  # paşa kılıcı: enine koyu bantlar, sarı kenar
        q = dugum(nt, "ShaderNodeTexNoise", Scale=5.0, Detail=5.0)
        es = nt.nodes.new("ShaderNodeCombineXYZ")
        L(mat("MULTIPLY", ay.outputs[0], 1.2), es.inputs[0])
        L(mat("MULTIPLY", ay.outputs[1], 9.0), es.inputs[1])
        L(mat("MULTIPLY", bilgi.outputs["Fac"], 7.0), es.inputs[2])
        L(es.outputs[0], q.inputs["Vector"])
        renk = karis(mat("GREATER_THAN", q.outputs["Fac"], 0.52), renk, bant[0])
        renk = karis(mat("GREATER_THAN", uz, 0.80), renk, bant[1])
        yuk = mat("MULTIPLY", q.outputs["Fac"], 0.1)
    else:
        ana = mat("SUBTRACT", 1.0, mat("SMOOTH_MIN", mat("MULTIPLY", uz, 16.0), 1.0, 0.2))
        dal = mat("SUBTRACT", mat("MULTIPLY", ay.outputs[1], yan), mat("MULTIPLY", uz, 1.7))
        dal = mat("ABSOLUTE", mat("SUBTRACT", mat("FRACT", dal), 0.5))
        dal = mat("MAXIMUM", mat("SUBTRACT", 1.0, mat("MULTIPLY", dal, 13.0)), 0.0)
        dal = mat("MULTIPLY", dal, mat("SUBTRACT", 1.0, mat("MULTIPLY", uz, 0.75)))
        cizgi = mat("MAXIMUM", mat("MAXIMUM", ana, 0.0), mat("MULTIPLY", dal, 0.42))
        renk = karis(mat("MULTIPLY", cizgi, 0.62), renk, damar)
        yuk = mat("SUBTRACT", mat("MULTIPLY", n.outputs["Fac"], 0.35), cizgi)
    L(renk, p.inputs["Base Color"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.5
    b.inputs["Distance"].default_value = 0.0007
    L(yuk, b.inputs["Height"])
    L(b.outputs["Normal"], p.inputs["Normal"])
    # Arkadan gelen ışık yaprağı aydınlatır
    t = nt.nodes.new("ShaderNodeBsdfTranslucent")
    par = nt.nodes.new("ShaderNodeHueSaturation")
    par.inputs["Value"].default_value = 2.1
    par.inputs["Saturation"].default_value = 1.15
    L(renk, par.inputs["Color"])
    L(par.outputs["Color"], t.inputs["Color"])
    k = nt.nodes.new("ShaderNodeMixShader")
    k.inputs["Fac"].default_value = 0.24
    L(p.outputs[0], k.inputs[1])
    L(t.outputs[0], k.inputs[2])
    L(k.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


# ---------------------------------------------------------------- SAKSI (aracın ağları)
def ag_oku(ad, mat, kesin=38):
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


def yari(o, ad):
    """x < 0 yarısı, kesit yüzü kapalı (malzemesi aynı)"""
    me = o.data.copy()
    bm = bmesh.new()
    bm.from_mesh(me)
    r = bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_outer=True, dist=1e-7)
    kenar = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
    y = bmesh.ops.triangle_fill(bm, edges=kenar, use_beauty=True, use_dissolve=False, normal=(1, 0, 0))
    for f in y["geom"]:
        if isinstance(f, bmesh.types.BMFace):
            f.smooth = False
            for e in f.edges:
                e.smooth = False
    bm.to_mesh(me)
    bm.free()
    k = bpy.data.objects.new(ad, me)
    sc.collection.objects.link(k)
    return k


class Saksi:
    """Paketin parçaları tek köke bağlı; kök saksının (ya da ayakların) yere değdiği nokta."""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, renk=None, yakin=0.25, ayak=True):
        self.b = json.load(open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8"))
        r = {**self.b["renk"], **(renk or {})}
        self.kok = bpy.data.objects.new(ad, None)
        sc.collection.objects.link(self.kok)
        self.m = {k: mat_plastik(f"{ad}-{k}", v, yakin=yakin) for k, v in r.items()}
        self.ayakli = ayak and self.b["legH"] > 0
        zS = self.b["zSaksi"] * MM if self.ayakli else 0
        self.zS = zS
        self.p = {}
        for k, mt in (("dis", self.m["dis"]), ("ic", self.m["ic"]), ("fitil", self.m["ic"]), ("toprak", mat_toprak()), ("su", mat_su())):
            o = ag_oku(f"{ad}-{k}", mt, 70 if k == "dis" and "berberi" in ad else 38)
            o.location.z = zS
            self.p[k] = o
        if self.ayakli:
            t = ag_oku(f"{ad}-tabla", self.m["ayak"])
            t.location.z = self.b["legH"] * MM
            self.p["tabla"] = t
            b0 = ag_oku(f"{ad}-bacak", self.m["ayak"])
            for i, a in enumerate(self.b["acilar"]):
                b = b0 if i == 0 else bpy.data.objects.new(f"{ad}-bacak{i}", b0.data)
                if i:
                    sc.collection.objects.link(b)
                b.rotation_euler.z = math.radians(a)
                self.p[f"bacak{i}"] = b
        for o in self.p.values():
            o.parent = self.kok
        self.kok.location = konum
        self.kok.rotation_euler.z = don
        self.toprakUst = zS + (self.b["toprakZ"] + 2.5) * MM
        self.taneler()

    def taneler(self):
        """Toprak yüzeyinde topaklar, perlit ve kabuk parçaları"""
        rnd = random.Random(5)
        R = (self.b["Rt"] - 7.5) * MM
        v, f, mi = [], [], []
        for i in range(int(2400 * (R / 0.065) ** 2)):
            a, q = rnd.uniform(0, math.tau), math.sqrt(rnd.random()) * R
            s = rnd.uniform(0.0006, 0.0021) * (1.5 if rnd.random() < 0.08 else 1)
            c = Vector((q * math.cos(a), q * math.sin(a), (self.b["toprakZ"] + 3.0 * (1 - (q / R) ** 2)) * MM + s * 0.2))
            n = len(v)
            for e in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)):
                v.append(tuple(c + Vector(e) * s * rnd.uniform(0.6, 1.25)))
            for t in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)):
                f.append(tuple(n + k for k in t))
                mi.append(3 if i % 41 == 0 else i % 3)
        me = bpy.data.meshes.new("tane")
        me.from_pydata(v, [], f)
        for c in ("#2a1a12", "#3d2a1e", "#1c110b", "#b9b2a4"):
            me.materials.append(mat_duz("tane", c, 0.95))
        me.polygons.foreach_set("material_index", mi)
        o = bpy.data.objects.new("tane", me)
        sc.collection.objects.link(o)
        o.location.z = self.zS
        o.parent = self.kok
        self.p["tane"] = o

    def bitki(self, o):
        o.parent = self.kok
        o.location.z += self.toprakUst
        self.p["bitki"] = o
        return o

    def gizle(self, evet, *adlar):
        for k, o in self.p.items():
            if not adlar or k in adlar:
                o.hide_render = evet


# ---------------------------------------------------------------- BİTKİLER
class Demet:
    """Yaprak ve sapları tek ağda toplar (malzeme 0: yaprak, 1: sap)"""

    def __init__(self, tohum):
        self.r = random.Random(tohum)
        self.v, self.f, self.uv, self.ton, self.mi = [], [], [], [], []

    def yaprak(self, P, yuk, w, kat=0.3, dalga=0.0, ton=None, nu=8, don=0.0):
        """P: orta damar noktaları; yuk: yaprağın bakacağı yön; w(t): yarı en; kat: V katlanması; don: uç burulması"""
        ton = self.r.random() if ton is None else ton
        n0, nv, faz = len(self.v), len(P) - 1, self.r.uniform(0, 6)
        for j, p in enumerate(P):
            t = j / nv
            y = (P[min(j + 1, nv)] - P[max(j - 1, 0)]).normalized()
            yan = y.cross(yuk)
            yan = yan.normalized() if yan.length > 1e-5 else Vector((1, 0, 0))
            u_ = yan.cross(y).normalized()
            if don:
                q = Matrix.Rotation(don * t, 3, y)
                yan, u_ = q @ yan, q @ u_
            W = w(t)
            for i in range(nu + 1):
                s = i / nu * 2 - 1
                kab = kat * abs(s) ** 1.25 * W + dalga * W * math.sin(t * 15 + faz + (0 if s > 0 else 1.3)) * abs(s) ** 2.2
                self.v.append(tuple(p + yan * (s * W * (1 - 0.10 * kat * abs(s))) + u_ * kab))
        for j in range(nv):
            for i in range(nu):
                a = n0 + j * (nu + 1) + i
                self.f.append((a, a + 1, a + nu + 2, a + nu + 1))
                self.uv.append([(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)])
                self.ton.append(ton)
                self.mi.append(0)

    def sap(self, P, r0, r1, kose=7):
        n0, n = len(self.v), len(P)
        for j, p in enumerate(P):
            y = (P[min(j + 1, n - 1)] - P[max(j - 1, 0)]).normalized()
            q = Vector((0, 0, 1)).rotation_difference(y)
            r = r0 + (r1 - r0) * j / (n - 1)
            for i in range(kose):
                a = math.tau * i / kose
                self.v.append(tuple(p + q @ Vector((r * math.cos(a), r * math.sin(a), 0))))
        for j in range(n - 1):
            for i in range(kose):
                k = (i + 1) % kose
                a, b = n0 + j * kose, n0 + (j + 1) * kose
                self.f.append((a + i, a + k, b + k, b + i))
                self.uv.append([(0.5, 0)] * 4)
                self.ton.append(0.5)
                self.mi.append(1)

    def bitir(self, ad, yaprak, sap):
        me = bpy.data.meshes.new(ad)
        me.from_pydata(self.v, [], self.f)
        u = me.uv_layers.new(name="UVMap")
        u.data.foreach_set("uv", [c for q in self.uv for p in q for c in p])
        t = me.attributes.new("ton", "FLOAT", "FACE")
        t.data.foreach_set("value", self.ton)
        me.polygons.foreach_set("material_index", self.mi)
        me.polygons.foreach_set("use_smooth", [True] * len(self.f))
        me.materials.append(yaprak)
        me.materials.append(sap)
        o = bpy.data.objects.new(ad, me)
        sc.collection.objects.link(o)
        return o


def yay(kok, az, egim0, egim1, boy, n=14, us=1.6):
    """Kökten çıkıp dışa devrilen eğri: düşeyden egim0 → egim1 (radyan)"""
    P, p = [Vector(kok)], Vector(kok)
    yat = Vector((math.cos(az), math.sin(az), 0))
    for i in range(n):
        e = egim0 + (egim1 - egim0) * ((i + 0.5) / n) ** us
        p = p + (yat * math.sin(e) + Vector((0, 0, math.cos(e)))) * (boy / n)
        P.append(p.copy())
    return P


def oval(gen, us=0.72, kuyruk=0.03):
    return lambda t: gen * max(0.0, math.sin(math.pi * min(1.0, kuyruk + (1 - kuyruk) * t ** us))) ** 0.82 + 0.0002


def sapli_bitki(tohum, boy, n=34, gen=0.026, yay_r=0.02, renk=("#1f4a2b", "#4f8a45"), dik=1.0):
    """Barış çiçeği / kalatya gibi: dipten çıkan ince sapların ucunda iri, damarlı, sarkan yapraklar"""
    d = Demet(tohum)
    for i in range(n):
        u = (i + 0.5) / n  # 0 dış … 1 iç
        az = i * 2.39996 + d.r.uniform(-0.25, 0.25)
        q = yay_r * (1 - u) ** 0.6
        kok = Vector((q * math.cos(az), q * math.sin(az), -0.004))
        e0 = (0.78 * (1 - u) + 0.05) / dik + d.r.uniform(-0.06, 0.06)
        L = boy * (0.66 + 0.42 * u) * d.r.uniform(0.86, 1.1)
        S = yay(kok, az, e0 * 0.5, e0, L * 0.52, 9)
        d.sap(S, 0.0017, 0.0011)
        Y = yay(S[-1], az + d.r.uniform(-0.3, 0.3), e0 + 0.04, e0 + d.r.uniform(0.75, 1.35) * (1 - 0.35 * u), L * 0.62, 20, 1.25)
        yat = Vector((math.cos(az), math.sin(az), 0))
        d.yaprak(Y, (Vector((0, 0, 1)) - yat * 0.25).normalized(), oval(gen * d.r.uniform(0.85, 1.12)), 0.34, 0.10, don=d.r.uniform(-0.5, 0.5))
    for i in range(3):  # açılmamış genç yapraklar
        az = i * 2.1 + 0.6
        S = yay(Vector((0.004 * math.cos(az), 0.004 * math.sin(az), 0)), az, 0.05, 0.28, boy * 0.85, 16)
        d.sap(S[:9], 0.0015, 0.001)
        d.yaprak(S[8:], Vector((math.cos(az), math.sin(az), 0.2)), oval(gen * 0.28), 1.6, 0.0, 0.95)
    return d.bitir("sapli", mat_yaprak("yaprakA", *renk), mat_duz("sapA", "#5d8a45", 0.5))


def para_bitkisi(tohum, boy, n=46, r=0.021):
    """Pilea: uzun sapların ucunda yuvarlak, parlak, hafif çukur yapraklar"""
    d = Demet(tohum)
    govde = [Vector((0.002 * math.sin(i), 0.002 * math.cos(i * 1.3), i / 8 * boy * 0.45 - 0.004)) for i in range(9)]
    d.sap(govde, 0.0032, 0.0022, 9)
    for i in range(n):
        u = (i + 0.5) / n
        az = i * 2.39996 + d.r.uniform(-0.2, 0.2)
        kok = Vector((0, 0, boy * 0.45 * u ** 0.8 * 0.95))
        e0 = 1.5 - 1.28 * u + d.r.uniform(-0.12, 0.12)
        L = boy * (0.62 - 0.14 * u) * d.r.uniform(0.85, 1.12)
        S = yay(kok, az, e0 * 0.55, e0, L, 9)
        d.sap(S, 0.0010, 0.0007, 6)
        rr = r * (1.12 - 0.42 * u) * d.r.uniform(0.85, 1.12)
        yat = Vector((math.cos(az), math.sin(az), 0))
        nor = (yat * (0.75 - 0.35 * u) + Vector((0, 0, 0.75 + 0.3 * u)) + Vector((d.r.uniform(-0.2, 0.2), d.r.uniform(-0.2, 0.2), 0))).normalized()
        y = (yat - nor * yat.dot(nor)).normalized()
        c = S[-1] + y * rr * 0.35
        N = 14
        P = [c + y * rr * (-1 + 2 * j / N) + nor * (rr * 0.16 * (-1 + 2 * j / N) ** 2) for j in range(N + 1)]
        d.yaprak(P, nor, lambda t, q=rr: q * math.sqrt(max(0, 1 - (2 * t - 1) ** 2)) + 0.0002, 0.16, 0.03, nu=12)
    return d.bitir("pilea", mat_yaprak("yaprakP", "#2c6338", "#6da557", yan=2.0, puruz=0.26), mat_duz("sapP", "#7c8f4e", 0.5))


def feslegen(tohum, boy, dal=11):
    """Fesleğen: karşılıklı çıkan kabarık, oval, parlak yapraklar; sık tepeler"""
    d = Demet(tohum)
    for k in range(dal):
        az = k * 2.39996
        q = 0.015 * math.sqrt(k / dal)
        S = yay(Vector((q * math.cos(az), q * math.sin(az), -0.003)), az, 0.05 + 0.25 * (k / dal), 0.12 + 0.75 * (k / dal), boy * d.r.uniform(0.75, 1.0) * (1.05 - 0.25 * k / dal), 14, 1.0)
        d.sap(S, 0.0013, 0.0008, 6)
        cift = 6
        for c in range(cift):
            j = min(14, round(3 + 11 * c / (cift - 1)))
            u = c / (cift - 1)
            L = (0.030 - 0.013 * u) * d.r.uniform(0.85, 1.1)
            for s in (0, 1):
                a = az + c * math.pi / 2 + s * math.pi + d.r.uniform(-0.2, 0.2)
                e = 1.25 - 0.75 * u + d.r.uniform(-0.12, 0.12)
                Y = yay(S[j], a, e * 0.8, e + 0.55, L, 10, 1.0)
                d.yaprak(Y, Vector((0, 0, 1)), oval(L * 0.36, 0.7, 0.05), -0.42, 0.06, 0.25 + 0.6 * u + d.r.uniform(-0.15, 0.15), nu=8)
    return d.bitir("feslegen", mat_yaprak("yaprakF", "#2f7a32", "#86bb4a", "#a9cf78", 6.0, 0.3), mat_duz("sapF", "#7fa452", 0.5))


def pasa_kilici(tohum, boy, n=17):
    """Paşa kılıcı: dik, kalın, burulan kılıç yapraklar; bantlı, sarı kenarlı"""
    d = Demet(tohum)
    for i in range(n):
        u = (i + 0.5) / n
        az = i * 2.39996 + d.r.uniform(-0.3, 0.3)
        q = 0.05 * math.sqrt(1 - u)
        L = boy * (0.5 + 0.5 * u) * d.r.uniform(0.78, 1.1)
        e = (1 - u) * d.r.uniform(0.10, 0.34) + 0.03
        P = yay(Vector((q * math.cos(az), q * math.sin(az), -0.006)), az, e * 0.7, e * 1.5, L, 24, 0.9)
        g = 0.0185 * d.r.uniform(0.8, 1.15)
        yuz = az + d.r.uniform(-1.0, 1.0)
        d.yaprak(P, -Vector((math.cos(yuz), math.sin(yuz), 0.001)), lambda t, g=g: g * min(1, 0.45 + 1.7 * t) * (1 - max(0, (t - 0.5) / 0.5) ** 1.8) + 0.0003, 0.55, 0.05, nu=8, don=d.r.uniform(-1.2, 1.2))
    return d.bitir("pasa", mat_yaprak("yaprakK", "#53724a", "#7b9a63", puruz=0.38, bant=("#25462f", "#c8c069")), mat_duz("sapK", "#5d8a45", 0.5))


def dalli(tohum, boy, n=9):
    """Zamia: dik saplarda karşılıklı, parlak, sivri yaprakçıklar"""
    d = Demet(tohum)
    for k in range(n):
        u = (k + 0.5) / n
        az = k * 2.39996
        q = 0.016 * math.sqrt(1 - u)
        L = boy * (0.72 + 0.33 * u) * d.r.uniform(0.9, 1.05)
        S = yay(Vector((q * math.cos(az), q * math.sin(az), -0.004)), az, 0.06 + 0.2 * (1 - u), 0.35 + 0.65 * (1 - u), L, 28, 1.2)
        d.sap(S, 0.0034, 0.0011, 8)
        for j in range(5, 28):
            t = (j - 5) / 22
            y = (S[j + 1] - S[j - 1]).normalized() if j < 28 else (S[28] - S[27]).normalized()
            yan = y.cross(Vector((0, 0, 1)))
            yan = yan.normalized() if yan.length > 1e-4 else Vector((-math.sin(az), math.cos(az), 0))
            ust = yan.cross(y).normalized()
            LL = L * 0.19 * math.sin(math.pi * (0.18 + 0.72 * t)) ** 0.8 * d.r.uniform(0.9, 1.1)
            for s in (-1, 1):
                yon = (yan * s * 0.86 + y * 0.55 + ust * 0.28).normalized()
                P = [S[j] + yon * LL * i / 10 + (y * 0.25 - ust * 0.18) * LL * (i / 10) ** 2 for i in range(11)]
                d.yaprak(P, ust, oval(LL * 0.21, 0.8), 0.25, 0.0, 0.2 + 0.6 * t + d.r.uniform(-0.12, 0.12), nu=6)
    return d.bitir("zamia", mat_yaprak("yaprakZ", "#1d4a26", "#5b9140", "#8fb56a", 0.01, 0.2), mat_duz("sapZ", "#4f7a3a", 0.4))


# ---------------------------------------------------------------- EŞYA VE ODA
def yuzey(ad, nu, nv, f, mat, kapali=False):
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
    k = len(profil) - 1
    return yuzey(ad, n, k, lambda u, v: Vector(taban) + Vector((profil[round(v * k)][0] * math.cos(math.tau * u), profil[round(v * k)][0] * math.sin(math.tau * u), profil[round(v * k)][1])), mat, True)


def perde(x0, x1, y, z0, z1, mat, kat=0.07, der=0.022, tohum=0.0):
    """Dökümlü kumaş: pilelerin genliği aşağıya doğru açılır"""
    def f(u, v):
        x = x0 + (x1 - x0) * u
        g = der * (0.65 + 0.5 * (1 - v))
        q = noise.noise(Vector((x * 6 + tohum, v * 1.5, 0)))
        return Vector((x + 0.012 * q, y + g * math.sin(math.tau * x / kat + 1.6 * q) + 0.012 * noise.noise(Vector((x * 3, v * 3, 4))), z0 + (z1 - z0) * v))
    return yuzey("perde", 420, 40, f, mat)


def mat_tul(renk="#f1ede4"):
    m = mat_duz("tul", renk, 0.95)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeBsdfTranslucent")
    t.inputs["Color"].default_value = rgb(renk)
    k = nt.nodes.new("ShaderNodeMixShader")
    k.inputs["Fac"].default_value = 0.55
    nt.links.new(p.outputs[0], k.inputs[1])
    nt.links.new(t.outputs[0], k.inputs[2])
    nt.links.new(k.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


def isiyan(ad, renk, guc):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = renk if len(renk) == 4 else (*renk, 1)
    e.inputs["Strength"].default_value = guc
    nt.links.new(e.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


def gunes(yon, guc, renk=(1.0, 0.86, 0.68), aci=1.2):
    """yon: güneşe doğru vektör"""
    l = bpy.data.lights.new("gunes", "SUN")
    l.energy, l.angle, l.color = guc, math.radians(aci), renk
    o = bpy.data.objects.new("gunes", l)
    o.rotation_euler = (-Vector(yon).normalized()).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
    return o


def bahce(y, z0, sik=3.6):
    """Pencerenin dışı: bulanık ağaçlar ve gökyüzü"""
    m = bpy.data.materials.new("bahce")
    m.use_nodes = True
    nt = m.node_tree
    L = nt.links.new
    tc = nt.nodes.new("ShaderNodeTexCoord")
    a = dugum(nt, "ShaderNodeTexNoise", Scale=sik, Detail=1.2, Roughness=0.4)
    L(tc.outputs["Object"], a.inputs["Vector"])
    ay = nt.nodes.new("ShaderNodeSeparateXYZ")
    L(tc.outputs["Object"], ay.inputs[0])
    t = nt.nodes.new("ShaderNodeMath")
    t.operation = "MULTIPLY_ADD"
    t.inputs[1].default_value = 0.16
    L(ay.outputs[2], t.inputs[0])
    L(a.outputs["Fac"], t.inputs[2])
    r = nt.nodes.new("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.24, (0.05, 0.105, 0.035, 1)
    e[1].position, e[1].color = 0.56, (0.74, 0.79, 0.68, 1)
    for pz, c in ((0.36, (0.13, 0.22, 0.08, 1)), (0.46, (0.36, 0.45, 0.22, 1))):
        k = e.new(pz)
        k.color = c
    L(t.outputs[0], r.inputs["Fac"])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.35
    L(r.outputs["Color"], em.inputs["Color"])
    L(em.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    o = kutu("bahce", (9, 0.02, 6), Vector((0, y, z0)), 0, m, 0)
    o.visible_shadow = o.visible_diffuse = False
    return o


def dograma(x, y, w, h, z0, renk="#ece8df"):
    """Pencere kasası ve kayıtları"""
    b = mat_duz("dograma", renk, 0.4)
    for dx, dz, bw, bh in ((0, 0.02, w + 0.12, 0.05), (0, h, w + 0.12, 0.06), (-w / 2, h / 2, 0.06, h), (w / 2, h / 2, 0.06, h), (0.0, h / 2, 0.045, h), (0, h * 0.62, w, 0.03)):
        kutu("dograma", (bw, 0.06, bh), Vector((x + dx, y, z0 + dz)), 0, b, 0.004)


def sulama_kabi(taban, don, renk="#b98d45", olcek=1.0):
    """Pirinç sulama kabı: gövde, uzun eğri ağız, halka kulp"""
    m = mat_metal("pirinc", renk, 0.24)
    pr = [(0, 0), (0.044, 0), (0.047, 0.003), (0.047, 0.07), (0.044, 0.082), (0.03, 0.094), (0.026, 0.10), (0.026, 0.106), (0.0235, 0.106), (0.0235, 0.09)]
    o = [doner("kap", [(r * olcek, z * olcek) for r, z in pr], (0, 0, 0), m)]
    kok = bpy.data.objects.new("sulama", None)
    sc.collection.objects.link(kok)

    def boru(P, r):
        c = bpy.data.curves.new("boru", "CURVE")
        c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u, c.use_fill_caps = "3D", r * olcek, 6, 16, False
        s = c.splines.new("NURBS")
        s.points.add(len(P) - 1)
        for q, p in zip(s.points, P):
            q.co = (p[0] * olcek, 0, p[1] * olcek, 1)
        s.use_endpoint_u, s.order_u = True, 4
        c.materials.append(m)
        b = bpy.data.objects.new("boru", c)
        sc.collection.objects.link(b)
        o.append(b)
    boru([(0.044, 0.018), (0.075, 0.02), (0.09, 0.06), (0.105, 0.12), (0.15, 0.145), (0.165, 0.138)], 0.0046)
    boru([(-0.024, 0.098), (-0.03, 0.135), (-0.085, 0.14), (-0.095, 0.08), (-0.06, 0.03), (-0.046, 0.026)], 0.0036)
    for q in o:
        q.parent = kok
    kok.location, kok.rotation_euler.z = taban, don
    return kok


def duvar_kur(y, renk, supur=True):
    kutu("duvar", (9, 0.1, 5), Vector((0, y + 0.05, 1.2)), 0, mat_duvar("duvar", renk), 0)


def tezgah_mutfak():
    """Mermer tezgâh, dikey fayanslı duvar, kesme tahtası, kavanoz"""
    m = mat_duz("mermer", "#d9d4ca", 0.16)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = dugum(nt, "ShaderNodeTexNoise", Scale=3.2, Detail=9.0, Roughness=0.62, Distortion=2.2)
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.44, rgb("#d6d0c5")
    e[1].position, e[1].color = 0.56, rgb("#dcd7cd")
    k = e.new(0.5)
    k.color = rgb("#a79f92")
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    kutu("tezgah", (3.4, 0.68, 0.035), Vector((0, -0.02, -0.0175)), 0, m, 0.004)
    kutu("dolap", (3.4, 0.62, 0.8), Vector((0, 0.0, -0.44)), 0, mat_duz("dolap", "#6d7a66", 0.5), 0.002)
    sir = [mat_duz(f"fayans{i}", c, 0.12, **{"Coat Weight": 0.4}) for i, c in enumerate(("#b9bfae", "#b2b9a7", "#c1c6b7"))]
    kutu("derz", (3.4, 0.01, 1.4), Vector((0, 0.318, 0.7)), 0, mat_duz("derz", "#d5d1c6", 0.9), 0)
    rnd = random.Random(4)
    for j in range(5):
        for i in range(-22, 23):
            o = kutu("fayans", (0.0615, 0.008, 0.196), Vector((i * 0.0645, 0.309 + rnd.uniform(-0.0006, 0.0006), 0.1 + j * 0.2)), 0, rnd.choice(sir), 0.0022)
            o.rotation_euler = (rnd.uniform(-0.006, 0.006), 0, rnd.uniform(-0.006, 0.006))


def kesme_tahtasi(x, y, don, h=0.34, w=0.2):
    m = mat_ahsap("kesme", "#7c5230", "#bd8c57", math.pi / 2, derz=0, cila=0.15)
    o = kutu("kesme", (w, 0.018, h), Vector((x, y, h / 2 * 0.985)), don, m, 0.008)
    o.modifiers["pah"].segments = 6
    o.rotation_euler = (math.radians(-9), 0, don)
    return o


# ---------------------------------------------------------------- SAHNELER
def pencere_onu(on=0.28, sik=3.6):
    """Pencere önü rafı: arkada pencere ve bahçe, yanlarda keten perde"""
    ah = mat_ahsap("mese", "#5b3a22", "#a8774a", 0, derz=0, cila=0.3)
    kutu("raf", (3.2, 0.34 + on, 0.04), Vector((0, (0.34 - on) / 2, -0.02)), 0, ah, 0.005)
    dv = mat_duvar("duvar", (0.62, 0.56, 0.47, 1))
    kutu("duvarAlt", (6, 0.1, 1), Vector((0, 0.40, -0.5)), 0, dv, 0)
    for s in (-1, 1):
        kutu("duvar", (2, 0.1, 3), Vector((s * 1.78, 0.40, 0.9)), 0, dv, 0)
    dograma(0, 0.38, 1.56, 1.5, 0.0)
    bahce(3.2, 1.1, sik)


def gun_isigi(g=1.0, d=1.0):
    """Pencereden yan ışık + oda dolgusu; kare içindeki güneş izi sıcak"""
    gunes((-0.85, 0.62, 0.62), 4.4 * g)
    isik_alan("gok", Vector((0, 0.32, 0.95)), Vector((0, -0.4, 0.1)), 1.1, 15 * g, (0.86, 0.92, 1.0))
    isik_alan("oda", Vector((-0.95, -1.35, 0.95)), Vector((0, 0, 0.1)), 0.9, 19 * d, (1.0, 0.9, 0.77))
    isik_alan("yan", Vector((1.5, -0.8, 0.6)), Vector((0, 0, 0.1)), 0.9, 5 * d, (0.95, 0.95, 1.0))
    dunya("#d8d2c6", 0.16)


def sahne_pencere():
    s = Saksi("adacayi", don=math.radians(26))
    s.bitki(sapli_bitki(3, 0.205, 40, 0.0255, 0.026))
    pencere_onu()
    perde(-0.98, -0.52, 0.27, -0.6, 1.8, mat_tul(), 0.075, 0.02)
    perde(0.60, 1.05, 0.27, -0.6, 1.8, mat_tul(), 0.075, 0.02, 3.0)
    sulama_kabi((0.215, 0.075, 0), math.radians(200))
    kitaplar(Vector((-0.215, 0.10, 0)), 0.115, random.Random(8))
    gun_isigi()
    sc.view_settings.exposure = 0.05
    m = Vector((0.0, 0, 0.157))
    bak(m + Vector((0.1, -1.05, 0.24)), m, 84, 4.5, (0, -0.07, 0.1))


def sahne_ayakli():
    """Oturma odası: ayaklı büyük saksı yerde, arkada ceviz konsol"""
    s = Saksi("ayakli", don=math.radians(28))
    s.bitki(pasa_kilici(4, 0.335, 20))
    kutu("parke", (6, 6, 0.02), Vector((0, 0, -0.01)), 0, mat_ahsap("parke", "#6f4a2c", "#b88555", 0.0, derz=0.12, cila=0.3), 0)
    duvar_kur(0.62, (0.50, 0.475, 0.41, 1))
    kutu("supurgelik", (9, 0.016, 0.09), Vector((0, 0.612, 0.045)), 0, mat_duz("supurgelik", "#ded9cd", 0.45), 0.003)
    # Hasır halı
    h = mat_duz("hali", "#b9a27c", 0.95)
    nt = h.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = dugum(nt, "ShaderNodeTexWave", Scale=24.0, Distortion=1.2)
    w.wave_type = "RINGS"
    w.rings_direction = "Z"
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Distance"].default_value = 0.0016
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    silindir("hali", 0.62, 0.008, Vector((0.12, -0.12, 0)), h, kose=128)
    # Ceviz konsol: sağda
    cv = mat_ahsap("ceviz", "#3a2416", "#7f5233", 0, derz=0, cila=0.35)
    kutu("konsol", (0.95, 0.36, 0.44), Vector((0.64, 0.41, 0.40)), 0, cv, 0.006)
    kutu("kapak", (0.44, 0.012, 0.38), Vector((0.40, 0.226, 0.40)), 0, cv, 0.003)
    kutu("kapak", (0.44, 0.012, 0.38), Vector((0.85, 0.226, 0.40)), 0, cv, 0.003)
    for x in (0.22, 1.06):
        cubuk("ayak", Vector((x, 0.28, 0.0)), Vector((x + 0.02, 0.3, 0.19)), 0.011, cv)
    kitaplar(Vector((0.36, 0.41, 0.62)), 0.1, random.Random(3))
    kr = mat_duz("krem", "#cfc4ae", 0.7)
    doner("vazo", [(0, 0), (0.04, 0), (0.062, 0.03), (0.07, 0.07), (0.055, 0.115), (0.03, 0.14), (0.027, 0.16), (0.033, 0.17), (0.028, 0.17), (0.02, 0.15)], (0.62, 0.42, 0.62), kr)
    gunes((-0.95, -0.42, 0.62), 4.0)
    isik_alan("pencere", Vector((-1.5, -0.7, 1.2)), Vector((0, 0, 0.25)), 1.0, 38, (1.0, 0.94, 0.85))
    isik_alan("dolgu", Vector((1.3, -1.5, 0.9)), Vector((0, 0, 0.25)), 1.3, 14, (0.92, 0.95, 1.0))
    dunya("#d8d2c6", 0.2)
    sc.view_settings.exposure = 0.0
    m = Vector((0.03, 0, 0.292))
    bak(m + Vector((0.12, -1.95, 0.42)), m, 108, 5.6, (0, -0.08, 0.2))


def sahne_mutfak():
    """Mutfak tezgâhında üçlü: İskandinav (pilea), mini (fesleğen), elmas (zamia)"""
    a = Saksi("iskandinav", (-0.178, 0.02, 0), math.radians(24))
    a.bitki(para_bitkisi(6, 0.17, 52, 0.0225))
    b = Saksi("feslegen", (0.0, -0.135, 0), math.radians(18))
    b.bitki(feslegen(2, 0.135, 17))
    c = Saksi("elmas", (0.178, 0.03, 0), math.radians(-20))
    c.bitki(dalli(5, 0.235, 10))
    tezgah_mutfak()
    kesme_tahtasi(-0.42, 0.25, 0.05)
    kesme_tahtasi(-0.36, 0.215, 0.1, 0.26, 0.17)
    gunes((-0.8, -0.35, 0.65), 2.7)
    isik_alan("pencere", Vector((-1.3, -0.6, 0.9)), Vector((0, 0, 0.1)), 0.8, 17, (1.0, 0.95, 0.88))
    isik_alan("dolgu", Vector((1.0, -1.3, 0.7)), Vector((0, 0, 0.1)), 1.0, 7, (0.93, 0.96, 1.0))
    dunya("#d8d6cc", 0.18)
    sc.view_settings.exposure = 0.0
    m = Vector((0.0, 0, 0.142))
    bak(m + Vector((0.02, -1.25, 0.33)), m, 79, 7, (0, -0.05, 0.1))


def sahne_yakin():
    """Berberi kabartma yakından: yalayan ışık, su ağzı kadrajda"""
    s = Saksi("berberi", don=math.radians(38), yakin=0.55)
    s.bitki(sapli_bitki(9, 0.22, 34, 0.026, 0.024))
    pencere_onu()
    perde(-1.1, -0.45, 0.27, -0.6, 1.8, mat_tul(), 0.075, 0.02)
    gun_isigi(0.8, 0.45)
    isik_alan("yalayan", Vector((-0.62, -0.22, 0.24)), Vector((0, -0.05, 0.07)), 0.16, 4.2, (1.0, 0.86, 0.68))
    sc.view_settings.exposure = 0.0
    m = Vector((0.006, -0.06, 0.082))
    bak(m + Vector((0.05, -0.56, 0.16)), m, 88, 8, (0.0, -0.082, 0.075))


def kesit_kur(ad, don, bitki, **k):
    """Saksının x < 0 yarısı: kesit yüzü +X'e bakar"""
    s = Saksi(ad, don=don, **k)
    s.y = {}
    for q in ("dis", "ic", "fitil", "toprak", "su"):
        o = yari(s.p[q], q + "-yari")
        o.parent, o.location = s.kok, s.p[q].location
        if q == "su":
            o.location.x -= 0.00008
        s.y[q] = o
        s.p[q].hide_render = True
    s.bitki(bitki)
    return s


def sahne_kesit():
    s = kesit_kur("adacayi", math.radians(-68), sapli_bitki(3, 0.19, 40, 0.0245, 0.024), yakin=0.35)
    s.p["tane"].hide_render = True
    ah = mat_ahsap("mese", "#5b3a22", "#a8774a", 0, derz=0, cila=0.3)
    kutu("masa", (3.2, 1.7, 0.04), Vector((0, -0.2, -0.02)), 0, ah, 0.005)
    duvar_kur(0.55, (0.46, 0.49, 0.42, 1))
    sulama_kabi((-0.2, 0.13, 0), math.radians(-14))
    gunes((-0.7, -0.75, 0.75), 2.2)
    isik_alan("ana", Vector((-0.9, -1.1, 0.9)), Vector((0, 0, 0.08)), 0.6, 15, (1.0, 0.94, 0.85))
    isik_alan("on", Vector((0.6, -1.4, 0.35)), Vector((0, 0, 0.06)), 0.8, 8, (0.95, 0.97, 1.0))
    dunya("#d8d6cc", 0.2)
    sc.view_settings.exposure = 0.0
    m = Vector((-0.005, 0, 0.138))
    bak(m + Vector((0.05, -1.05, 0.19)), m, 87, 8, (0, -0.02, 0.07))


def sahne_parcalar():
    """Kutudan çıkanlar: hazneli dış saksı, iç saksı, toprak kabı, tabla ve üç ayak"""
    s = Saksi("iskandinav", renk={"dis": "#2a6fd6"})
    s.gizle(True, "su", "toprak", "tane")
    p = s.p
    zS = s.zS

    def koy(o, x, y, z=0.0, don=0.0, ek=0.0):
        o.location = (x, y, z + ek)
        o.rotation_euler = (0, 0, math.radians(don))
    koy(p["dis"], -0.135, 0.075, 0, 25)
    koy(p["ic"], 0.045, 0.085, -s.b["zIc"] * MM, 0)
    koy(p["fitil"], -0.022, -0.055, -(s.b["taban"] + 2.2) * MM)
    koy(p["tabla"], 0.115, -0.075, 0, 200)
    # Ayaklar ayakta, yan yana (basıldığı duruş)
    for i in range(3):
        b = p[f"bacak{i}"]
        b.rotation_euler = (0, 0, math.radians(90 + 20 * i))
        r = (s.b["Rb"] - 10.5) * MM + 0.012
        a = math.radians(90 + 20 * i)
        b.location = (-0.17 + i * 0.045 - r * math.cos(a), -0.085 - 0.012 * (i % 2) - r * math.sin(a), 0)
    kutu("masa", (3.2, 2.2, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.25), 0.005)
    duvar_kur(1.5, (0.55, 0.50, 0.42, 1))
    # Pencere kayıtlarının gölgesi
    yon = Vector((-0.72, 0.45, 0.78)).normalized()
    c = mat_duz("kayit", "#ffffff", 0.9)
    for i in range(-2, 3):
        k = cubuk("kayit", yon * 1.6 + Vector((i * 0.2 - 0.1, -1, 0)), yon * 1.6 + Vector((i * 0.2 - 0.1, 1, 0)), 0.011, c)
        k.visible_camera = False
    gunes(yon, 4.6)
    isik_alan("ana", Vector((-1.1, -0.7, 1.05)), Vector((0, 0, 0.03)), 0.6, 13, (1.0, 0.95, 0.87))
    isik_alan("dolgu", Vector((0.9, -1.2, 0.6)), Vector((0, 0, 0.04)), 1.0, 8, SERIN)
    dunya("#e6e0d4", 0.2)
    sc.view_settings.exposure = 0.0
    m = Vector((-0.012, 0.03, 0.045))
    bak(m + Vector((0.03, -1.0, 0.68)), m, 97, 11)


# ---------------------------------------------------------------- HAREKET
def yumusak(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


N = 192


def anim():
    """8 sn: iç saksı iner · yarısı açılır, su dolar · desen ve renk değişir · ayak takılır."""
    adlar = ("v-fitil", "v-berberi", "v-elmas", "v-dalga")
    don0 = math.radians(30)
    S = {}
    bit = None
    for a in adlar:
        s = Saksi(a, don=don0, yakin=0.2, renk={"ic": "#f3f1ea", "dis": {"v-fitil": "#c4c7cb", "v-berberi": "#c8242b", "v-elmas": "#1f1f23", "v-dalga": "#efc02a"}[a]})
        if bit is None:
            bit = s.bitki(sapli_bitki(3, 0.18, 38, 0.0235, 0.025))
        else:
            q = bpy.data.objects.new("bitki", bit.data)
            sc.collection.objects.link(q)
            s.bitki(q)
        S[a] = s
    f0 = S["v-fitil"]
    Y = {}
    for q in ("dis", "ic", "fitil", "toprak"):
        o = yari(f0.p[q], q + "-yari")
        o.parent = f0.kok
        Y[q] = o
    # Yükselen su: tam boy su gövdesinin yarısı, z düzleminde kesilerek kurulur
    su0 = yari(f0.p["su"], "su-yari")
    su0.parent = f0.kok
    zAlt, zUst = f0.b["taban"] * MM, f0.b["zSu"] * MM
    suHam = su0.data
    pencere_onu(1.2, 1.5)
    perde(-1.05, -0.55, 0.27, -0.6, 1.8, mat_tul(), 0.075, 0.02)
    perde(0.62, 1.05, 0.27, -0.6, 1.8, mat_tul(), 0.075, 0.02, 3.0)
    gun_isigi()
    isik_alan("on", Vector((0.5, -1.5, 0.35)), Vector((0, 0, 0.08)), 0.8, 7, (1.0, 0.96, 0.9))
    sc.view_settings.exposure = 0.05

    def su_yap(u):
        """Suyun üstü u (0–1) oranında: gövde o yükseklikte kesilir"""
        me = suHam.copy()
        bm = bmesh.new()
        bm.from_mesh(me)
        z = zAlt + (zUst - zAlt) * max(0.02, min(0.999, u))
        r = bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=True, dist=1e-7)
        k = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
        if k:
            bmesh.ops.triangle_fill(bm, edges=k, use_beauty=True, normal=(0, 0, 1))
        bm.to_mesh(me)
        bm.free()
        eski = su0.data
        su0.data = me
        if eski is not suHam:
            bpy.data.meshes.remove(eski)

    secili = os.environ.get("ADJY_KARELER")
    for f in map(int, secili.split(",")) if secili else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if not secili and os.path.exists(yol):
            continue  # yarıda kalan iş kaldığı yerden sürer
        # Zaman çizelgesi (kare): iniş 6–34 · açılma 42–54 · su 54–88 · kapanma 94–104 · desenler 106–148 · ayak 150–176
        inis = yumusak((f - 6) / 28)
        ac = yumusak((f - 42) / 12) * (1 - yumusak((f - 94) / 10))
        su = yumusak((f - 54) / 34)
        kesitte = 42 <= f <= 103
        i = 0 if f < 106 else 1 if f < 120 else 2 if f < 134 else 3 if f < 148 else 0
        ayak = yumusak((f - 150) / 16)
        ad = adlar[i]
        kalk = f0.zS * ayak if i == 0 else 0
        # Desen değişince küçük bir yaylanma ve dönüş
        k = (f - (106, 120, 134, 148)[max(0, min(3, (f - 106) // 14))]) / 14 if 106 <= f < 160 else 1
        yay_ = 1 + 0.035 * math.sin(math.pi * min(1, max(0, k) * 2.4)) if 106 <= f < 154 else 1
        # Kesit yüzü (+X) açılırken kameraya döner
        donme = don0 - math.radians(92) * ac + (math.radians(16) * (1 - yumusak(k)) if 106 <= f < 160 else 0)
        for a, s in S.items():
            acik = a == ad
            for q, o in s.p.items():
                o.hide_render = not acik
            if not acik:
                continue
            s.kok.rotation_euler.z = donme
            s.kok.scale = (yay_, yay_, 1 + (yay_ - 1) * 0.6)
            dz = 0.17 * (1 - inis) if i == 0 and f < 40 else 0
            for q in ("dis", "ic", "fitil", "toprak", "tane", "su"):
                s.p[q].location.z = kalk + (dz if q in ("ic", "fitil", "toprak", "tane") else 0)
            s.p["bitki"].location.z = s.toprakUst - s.zS + kalk + dz
            s.p["su"].hide_render = i == 0 and f < 88
            s.p["tane"].hide_render = kesitte
            # Ayak: tabla alttan gelir, ayaklar yanlardan zıvanasına girer
            gor = i == 0 and f >= 151
            for q in ("tabla", "bacak0", "bacak1", "bacak2"):
                s.p[q].hide_render = not gor
            if gor:
                tk = yumusak((f - 160) / 18)
                s.p["tabla"].location.z = s.b["legH"] * MM * ayak
                s.p["tabla"].hide_render = ayak < 0.02
                for j, ac_ in enumerate(s.b["acilar"]):
                    a_ = math.radians(ac_)
                    o = s.p[f"bacak{j}"]
                    o.location = (math.cos(a_) * 0.36 * (1 - tk), math.sin(a_) * 0.36 * (1 - tk), 0)
                    o.hide_render = tk <= 0.0
        # Kesit: +X yarısı küçülmeden yana kayıp kaybolur; −X yarısı kapalı yüzüyle kalır
        for q, o in Y.items():
            o.hide_render = not kesitte
        su0.hide_render = not (kesitte and su > 0.01)
        if kesitte:
            for q in ("dis", "ic", "fitil", "toprak", "su"):
                f0.p[q].hide_render = True
            if su > 0.01:
                su_yap(su)
        a = math.radians(-7 + 15 * yumusak((f - 1) / (N - 1)))
        yuk = 0.045 * ayak if i == 0 else 0
        m = Vector((0.0, 0, 0.132 + yuk))
        u = 1.02 + 0.28 * (ayak if i == 0 else 0)
        bak(m + Vector((math.sin(a) * u, -math.cos(a) * u, 0.24)), m, 74, 5.6, (0, -0.06, 0.09))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


if KIP == "anim":
    sc.render.use_persistent_data = True
    anim()
else:
    {"pencere": sahne_pencere, "ayakli": sahne_ayakli, "mutfak": sahne_mutfak, "yakin": sahne_yakin, "kesit": sahne_kesit, "parcalar": sahne_parcalar}[KIP]()
    sc.render.filepath = CIKTI
    bpy.ops.render.render(write_still=True)
