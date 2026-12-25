# -*- coding: utf-8 -*-
"""Figür araçlarının karelerinde ortak parçalar (Blender 4.x, Cycles).

figur-sahne.py'nin yazdığı paketleri okur; her parça aracın bastığı ağdır.
Kullananlar: kule_blender.py, sahneli_blender.py, tasiyici_blender.py.
Çağrı: blender -b -P <betik> -- <sahne klasörü> <kip> <çıktı>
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
from ortam import cubuk, dunya_isigi, isik_alan, kutu, mat_ahsap, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402
from yilbasi_ortam import SERIN, SICAK, bak, sc  # noqa: E402

KLASOR, KIP, CIKTI = sys.argv[sys.argv.index("--") + 1:][:3]
MM = 0.001
sc.cycles.samples = int(os.environ.get("ADJY_ORNEK", 96))
sc.cycles.denoising_use_gpu = True
sc.cycles.use_light_tree = True
sc.cycles.max_bounces = 8
sc.render.resolution_x = sc.render.resolution_y = int(os.environ.get("ADJY_BOY", 1100))


def mat_pla(ad, renk, ipek=False, iz=0.22, yon="Z"):
    """Mat ya da ipek PLA: 0,2 mm katman izi (yon: baskıda yukarı bakan eksen)"""
    m = mat_duz(ad, renk, 0.33 if ipek else 0.62)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    r = p.inputs["Base Color"].default_value[:3]
    g = 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]
    k = 0.95 if ipek else 0.88
    p.inputs["Base Color"].default_value = (*(g + (q - g) * k for q in r), 1)
    if ipek:
        p.inputs["Metallic"].default_value = 0.55
        p.inputs["Coat Weight"].default_value = 0.15
        p.inputs["Coat Roughness"].default_value = 0.25
    else:
        p.inputs["Subsurface Weight"].default_value = 0.05
        p.inputs["Subsurface Radius"].default_value = (0.003, 0.002, 0.0015)
        p.inputs["Specular IOR Level"].default_value = 0.4
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.bands_direction = yon
    w.inputs["Scale"].default_value = math.pi / (10 * 0.0002)
    nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = iz
    b.inputs["Distance"].default_value = 0.00004
    nt.links.new(w.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def ag_oku(ad, mat, kesin=34):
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


class Model:
    """Paketin parçaları tek köke bağlı; kök modelin sıfır noktası (mm → m). renk: grup → (hex, ipek)"""

    def __init__(self, ad, konum=(0, 0, 0), don=0.0, renk=None, iz=0.22, kesin=34, yon=None):
        self.b = json.load(open(os.path.join(KLASOR, ad + ".json"), encoding="utf-8"))
        self.kok = bpy.data.objects.new(ad, None)
        sc.collection.objects.link(self.kok)
        self.p, self.bilgi, mat = {}, {}, {}
        for q in self.b["parca"]:
            g = q["grup"]
            h, i = (renk or {}).get(g, (q["renk"], q["ipek"]))
            a = (yon or {}).get(g, "Z")
            if g not in mat:
                mat[g] = mat_pla(f"{ad}-{g}", h, i, iz, a)
            o = ag_oku(f"{ad}-{q['ad']}", mat[g], (kesin or {}).get(g, 34) if isinstance(kesin, dict) else kesin)
            o.parent = self.kok
            self.p[q["ad"]] = o
            self.bilgi[q["ad"]] = q
        self.kok.location = konum
        self.kok.rotation_euler.z = math.radians(don)

    def goster(self, evet):
        for o in self.p.values():
            o.hide_render = not evet


def gunes(yon, guc, renk=(1.0, 0.87, 0.70), aci=1.5):
    l = bpy.data.lights.new("gunes", "SUN")
    l.energy, l.angle, l.color = guc, math.radians(aci), renk
    o = bpy.data.objects.new("gunes", l)
    y = Vector(yon).normalized()
    o.rotation_euler = (-y).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
    return y


def oda(duvar, y=0.42, ahsap=("#4a2e1b", "#96683f"), derin=0.9):
    """Ahşap masa ve sıvalı duvar"""
    kutu("masa", (3.4, derin + y, 0.04), Vector((0, (y - derin) / 2, -0.02)), 0, mat_ahsap("ceviz", *ahsap, 0, derz=0, cila=0.3), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, y + 0.05, 1.2)), 0, mat_duvar("duvar", duvar), 0)


def isik(ana=20, dolgu=6, orta=0.1, dunya=0.28, sag=False):
    h = Vector((0, 0, orta))
    s = -1 if sag else 1
    isik_alan("ana", Vector((-1.15 * s, -0.75, 0.95)), h, 0.55, ana, (1.0, 0.94, 0.86))
    isik_alan("dolgu", Vector((1.3 * s, -1.0, 0.5)), h, 1.1, dolgu, SERIN)
    isik_alan("kontur", Vector((0.7 * s, 0.25, 0.75)), h, 0.4, ana * 0.32, SICAK)
    dunya_isigi(dunya, 0.6)


def yum(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def yay(t):
    """Hafif taşarak yerine oturur"""
    t = min(1, max(0, t)) - 1
    return 1 + 2.2 * t ** 3 + 1.2 * t ** 2


def kareler(N):
    s = os.environ.get("ADJY_KARELER")
    for f in map(int, s.split(",")) if s else range(1, N + 1):
        yol = os.path.join(CIKTI, "%04d.png" % f)
        if s or not os.path.exists(yol):
            yield f, yol


def ciz(sahneler, anim):
    if KIP == "anim":
        sc.render.use_persistent_data = True
        anim()
    else:
        sahneler[KIP]()
        sc.render.filepath = CIKTI
        bpy.ops.render.render(write_still=True)
