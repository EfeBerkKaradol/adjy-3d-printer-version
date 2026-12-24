# -*- coding: utf-8 -*-
"""Ürün karelerinde ortak ev eşyaları: kumaş, döner yüzey, yastık, vazoda dal."""
import math
import random

import bpy
from mathutils import Matrix, Vector, noise

from ortam import cubuk, mat_duz

sc = bpy.context.scene
rnd = random.Random(11)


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
