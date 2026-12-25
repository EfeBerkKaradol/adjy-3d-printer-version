# -*- coding: utf-8 -*-
"""Taş kule kalemlik: ürün kareleri ve videosu. Bkz. figur_ortak.py.

    blender -b -P scripts/render/kule_blender.py -- <sahne klasörü> <kip> <çıktı>
Kip: "masa" | "orman" | "yakin" | "dizi" | "kale" | "parcalar" | "anim".
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figur_ortak import *  # noqa: E402,F403
from esya import vazo_dal  # noqa: E402
from ortam import bitki, defter, kitaplar, kupa  # noqa: E402

KURSUN = ("#d9a72e", "#2f5d62", "#b3322c", "#2c3d66", "#4f7a45", "#8a4b2f", "#6b4a9b", "#e07b2c", "#c9c3b5")


def kalem(alt, ust, renk, tur=0, boy=0.176):
    """Kurşun (0), renkli boya (1) ya da tükenmez (2) kalem; ucu yukarıda ya da aşağıda. Ø 7,4 mm"""
    y = (ust - alt).normalized()
    b = mat_duz("boya", renk, 0.35, **{"Coat Weight": 0.4})
    ah, metal = mat_duz("kalemAhsap", "#d8b48a", 0.7), mat_metal("bilezik", "#c4b07a", 0.35)
    P = lambda d: alt + y * d
    if tur == 2:
        r = [cubuk("tukenmez", P(0.004), P(0.142), 0.0047, b), cubuk("dugme", P(0.142), P(0.150), 0.0024, metal), cubuk("halka", P(0.066), P(0.069), 0.0049, metal)]
        k = (Vector((0, 0, 1)).cross(y) if abs(y.z) < 0.99 else Vector((1, 0, 0))).normalized() * 0.0058
        return r + [cubuk("klips", P(0.095) + k, P(0.139) + k, 0.0011, metal, 10)]
    r = [cubuk("govde", P(0), P(boy - 0.018), 0.0037, b, 6)]
    if tur == 1:
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.0037, radius2=0.0012, depth=0.014, location=P(boy - 0.011))
        o = bpy.context.active_object
        o.rotation_euler = y.to_track_quat("Z", "Y").to_euler()
        o.data.materials.append(ah)
        bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.0013, radius2=0.0003, depth=0.004, location=P(boy - 0.002))
        u = bpy.context.active_object
        u.rotation_euler = o.rotation_euler
        u.data.materials.append(b)
        return r + [o, u]
    return r + [cubuk("bilezik", P(boy - 0.018), P(boy - 0.008), 0.0039, metal), cubuk("silgi", P(boy - 0.008), P(boy), 0.0036, mat_duz("silgi", "#d98a86", 0.8))]


def doldur(M, n=8, tohum=1, turler=(0, 0, 1, 2), tepe=None):
    """Kalemler kulenin içinde: dibi tabanda, gövdesi ağzın iç kenarına dayalı, yelpaze gibi"""
    rnd = random.Random(tohum)
    ic, z0, H = M.b["icCap"] / 2 * MM, 0.0074, (tepe or M.b["boy"]) * MM
    R = Matrix.Rotation(M.kok.rotation_euler.z, 3, "Z")
    ob = []
    for i in range(n):
        a = math.tau * (i + 0.5 + rnd.uniform(-0.12, 0.12)) / n
        rb, ru = ic * 0.46, ic - 0.0062
        alt, ust = Vector((rb * math.cos(a), rb * math.sin(a), z0)), Vector((ru * math.cos(a), ru * math.sin(a), H - 0.006))
        # Eğik silindirin dip kenarı tabana değsin
        e = math.atan2(ru - rb, H - z0)
        alt.z += 0.0037 * math.sin(e)
        ob.append(kalem(M.kok.location + R @ alt, M.kok.location + R @ ust, KURSUN[(i * 4 + tohum) % 9], turler[i % len(turler)], rnd.uniform(0.150, 0.178)))
    return ob


def sahne_masa():
    M = Model("bilge", (0, 0, 0), 20)
    doldur(M, 9, 1)
    oda((0.46, 0.40, 0.33, 1), 0.36, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.25, 0.2, 0)), 0.12, random.Random(4))
    bitki(Vector((0.27, 0.22, 0)), 0.95, random.Random(3), "#c9b9a0")
    defter(Vector((0.21, -0.03, 0)), 0.55, random.Random(2))
    gunes((-0.75, -0.62, 0.62), 2.2)
    isik(14, 5)
    m = Vector((0.006, 0, 0.076))
    bak(m + Vector((0.02, -0.80, 0.30)), m, 98, 5.6, (0, -0.05, 0.05))


def sahne_orman():
    M = Model("orman", (0, 0, 0), 8)
    doldur(M, 7, 5, (1,), 100)
    kutu("masa", (3.2, 1.4, 0.03), Vector((0, -0.2, -0.015)), 0, mat_ahsap("kayin", "#b08a5e", "#d8b98c", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 0.5, 1.2)), 0, mat_duvar("duvar", (0.36, 0.43, 0.38, 1)), 0)
    kag = mat_duz("kagit", "#ece6d8", 0.9)
    kutu("kagit", (0.148, 0.21, 0.0006), Vector((0.19, -0.02, 0.0003)), -0.3, kag, 0)
    for i, c in enumerate(("#3f7d4d", "#c98b3a")):
        y = Vector((math.cos(0.9 + i * 0.5), math.sin(0.9 + i * 0.5), 0))
        a = Vector((0.13 + 0.05 * i, -0.09 + 0.02 * i, 0.0043))
        kalem(a, a + y, c, 1)
    vazo_dal(Vector((-0.26, 0.24, 0)), 0.95, "#d8cbb3")
    gunes((-0.7, -0.7, 0.6), 2.2)
    isik(14, 6)
    m = Vector((0.004, 0, 0.074))
    bak(m + Vector((0.10, -0.78, 0.26)), m, 96, 5.6, (0, -0.05, 0.05))


def sahne_yakin():
    M = Model("bilge", (0, 0, 0), 22, iz=0.4)
    doldur(M, 9, 1)
    oda((0.32, 0.29, 0.25, 1), 0.5, ("#4a2e1b", "#8a5c37"))
    gunes((-0.8, -0.5, 0.55), 2.4)
    isik(11, 4, 0.05)
    m = Vector((0.012, -0.045, 0.036))
    bak(m + Vector((0.06, -0.46, 0.13)), m, 86, 7.1, (0.01, -0.062, 0.03))


def sahne_dizi():
    for ad, x, y, d, n in (("simya", -0.165, 0.075, 16, 7), ("kedili", -0.062, -0.075, 14, 6), ("yalin", 0.030, 0.095, 12, 5), ("orman", 0.108, -0.045, 4, 0)):
        M = Model(ad, (x, y, 0), d)
        if n and ad == "yalin":
            doldur(M, n, 3)
    oda((0.50, 0.44, 0.36, 1), 0.6, ("#6b4526", "#b9864f"))
    gunes((-0.7, -0.7, 0.6), 2.2)
    isik(17, 7)
    m = Vector((-0.02, 0, 0.062))
    bak(m + Vector((0.0, -1.20, 0.52)), m, 90, 11, (-0.02, -0.03, 0.05))


def sahne_kale():
    M = Model("kale", (0, 0, 0), 24)
    doldur(M, 8, 7, (0, 2, 0))
    oda((0.17, 0.21, 0.24, 1), 0.4, ("#3a2416", "#7a4e30"))
    kitaplar(Vector((0.26, 0.2, 0)), -0.2, random.Random(9))
    kupa(Vector((-0.2, 0.12, 0)), 2.6)
    isik(17, 6)
    isik_alan("lamba", Vector((-0.35, 0.12, 0.42)), Vector((0, 0, 0.05)), 0.12, 2.2, (1.0, 0.72, 0.42))
    m = Vector((0, 0, 0.078))
    bak(m + Vector((-0.05, -0.82, 0.30)), m, 92, 5.6, (0, -0.05, 0.05))


def sahne_parcalar():
    """Kutudan çıkanlar: kule, zemin ve renk renk eşyalar; hepsi masada"""
    M = Model("bilge", (0, 0, 0), 0, iz=0.3)
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    bpy.context.view_layer.update()
    yat = Matrix.Rotation(math.radians(-90), 4, "X")
    E = Matrix.Identity(4)
    yer = {  # parça: (x, y, z çevresi, taban dönüşü)
        "kule": (-0.075, 0.06, -8, E), "arazi": (0.10, 0.05, 14, E), "kapi": (-0.105, -0.085, 8, yat), "levha": (-0.045, -0.085, -6, yat),
        "kitap-1-1": (0.03, -0.10, 14, E), "kitap-1-3": (0.066, -0.095, -10, E), "kitap-1-5": (0.096, -0.105, 20, E),
        "kitap-1-2": (0.034, -0.142, -6, E), "kitap-1-4": (0.068, -0.135, 12, E), "kitap-1-6": (0.096, -0.143, 0, E),
        "fener-2-1": (-0.115, -0.145, 60, yat), "fener-2-2": (-0.062, -0.135, 20, E), "fener-2-3": (-0.040, -0.142, 0, E),
        "iksir-3-1": (0.135, -0.075, 0, E), "iksir-3-3": (0.158, -0.092, 0, E), "iksir-3-5": (0.136, -0.107, 0, E),
        "iksir-3-2": (0.135, -0.135, 0, E), "iksir-3-4": (0.150, -0.128, 0, E), "iksir-3-6": (0.160, -0.142, 0, E),
        "sarmasik-4-1": (-0.005, -0.055, 0, Matrix.Rotation(math.radians(90), 4, "Y") @ Matrix.Rotation(math.radians(-4), 4, "Z")),
    }
    for ad, o in M.p.items():
        if ad == "harf":
            continue
        x, y, z, T = yer[ad]
        v = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
        o.data.vertices.foreach_get("co", v)
        q = v.reshape(-1, 3) @ np.array((Matrix.Rotation(math.radians(z), 4, "Z") @ T).to_3x3()).T
        mn, mx = q.min(0), q.max(0)
        D = Matrix.Translation((x - (mn[0] + mx[0]) / 2, y - (mn[1] + mx[1]) / 2, -mn[2] + 0.0001)) @ Matrix.Rotation(math.radians(z), 4, "Z") @ T
        o.matrix_world = D
        if ad == "levha":
            M.p["harf"].matrix_world = D
    isik(13, 8, 0.03, 0.35)
    sc.view_settings.exposure = 0.05
    m = Vector((0.018, -0.022, 0.03))
    bak(m + Vector((0.0, -0.70, 0.60)), m, 88, 11)


N = 168


def anim():
    """7 sn: zemin, kule iner · kapı ve tabela · eşyalar yerine · kalemler girer · başka kuleler"""
    M = Model("bilge", (0, 0, 0), 14)
    diger = [Model("simya", (0, 0, 0), 14), Model("kale", (0, 0, 0), 14)]
    kal = doldur(M, 8, 1)
    ilk = [[o.location.copy() for o in l] for l in kal]
    oda((0.46, 0.40, 0.33, 1), 0.42, ("#5a3820", "#a5733f"))
    kitaplar(Vector((-0.30, 0.25, 0)), 0.1, random.Random(4))
    bitki(Vector((0.32, 0.28, 0)), 0.95, random.Random(3), "#c9b9a0")
    gunes((-0.75, -0.62, 0.62), 2.1)
    isik(14, 5)
    sira = [a for a in M.p if a not in ("kule", "arazi", "kapi", "levha", "harf")]
    grup = list(dict.fromkeys(a.rsplit("-", 1)[0] for a in sira))
    for f, yol in kareler(N):
        a = 0 if f < 126 else 1 if f < 147 else 2
        M.goster(a == 0)
        for i, d in enumerate(diger):
            d.goster(a == i + 1)
        for l in kal:
            for o in l:
                o.hide_render = a != 0
        # kule 6–26 · kapı, tabela 26–40 · eşyalar 38–82 · kalemler 82–112
        M.p["kule"].location.z = 0.10 * (1 - yum((f - 6) / 20))
        for ad, t0 in (("kapi", 26), ("levha", 32), ("harf", 32)):
            t = yum((f - t0) / 9)
            M.p[ad].location = (0, -0.07 * (1 - t), 0)
            M.p[ad].hide_render = a != 0 or f < t0
        for ad in sira:
            g = grup.index(ad.rsplit("-", 1)[0])
            i = int(ad.rsplit("-", 1)[1]) - 1
            t = yay((f - 38 - g * 9 - i * 1.6) / 9)
            q = M.bilgi[ad]["ac"]
            M.p[ad].location = Vector((q[0] * 1.3, q[1] * 1.3, 45)) * MM * (1 - t)
            M.p[ad].hide_render = a != 0 or f < 38 + g * 9 + i * 1.6
        for i, l in enumerate(kal):
            t = yum((f - 82 - i * 3) / 9)
            for o, p0 in zip(l, ilk[i]):
                o.location = p0 + Vector((0, 0, 0.16 * (1 - t)))
                o.hide_render = a != 0 or f < 82 + i * 3
        if a:
            k = min(1, (f - (126 if a == 1 else 147)) / 9)
            s = 1 + 0.05 * math.sin(math.pi * k) * (1 - k)
            diger[a - 1].kok.scale = (s, s, s)
        w = math.radians(-10 + 20 * (f - 1) / (N - 1))
        m = Vector((0, 0, 0.076))
        bak(m + Vector((math.sin(w) * 0.92, -math.cos(w) * 0.92, 0.36)), m, 92, 6.3, (0, -0.04, 0.05))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


ciz({"masa": sahne_masa, "orman": sahne_orman, "yakin": sahne_yakin, "dizi": sahne_dizi, "kale": sahne_kale, "parcalar": sahne_parcalar}, anim)
