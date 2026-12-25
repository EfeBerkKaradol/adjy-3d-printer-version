# -*- coding: utf-8 -*-
"""Sahneli yılbaşı topu: ürün kareleri ve videosu. Bkz. figur_ortak.py.

    blender -b -P scripts/render/sahneli_blender.py -- <sahne klasörü> <kip> <çıktı>
Kip: "agac" | "masa" | "yakin" | "ilk" | "dizi" | "parcalar" | "anim".
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figur_ortak import *  # noqa: E402,F403
from yilbasi_ortam import agac, dal_susu, dunya, hediye, kopya, yeni_dallar  # noqa: E402

# Sırtüstü basılan parçalarda katmanlar derinlik boyunca
YON = {g: "Y" for g in ("top", "cerceve", "panel", "gok", "siluet")}
ONIZ = 0.2


def topu(ad, konum, don=0.0, **k):
    return Model(ad, konum, don, iz=ONIZ, yon=YON, **k)


def halka_z(M):
    return M.b["boy"] * MM - 0.0046  # askı halkasının ortası


def ip(M, ust):
    """Askı halkasından geçen çift kat altın ip, ucu dala bağlı"""
    m = mat_metal("ip", "#d8b266", 0.4)
    h = M.kok.location + Vector((0, 0, halka_z(M) + 0.0022))
    for s in (-1, 1):
        a = h + Vector((s * 0.0004, s * 0.0016, 0))
        o = Vector((ust.x + s * 0.0022, ust.y, h.z + (ust.z - h.z) * 0.55))
        for p, q in ((h, a), (a, o), (o, ust)):
            cubuk("ip", p, q, 0.00045, m, 8)


def dal(uc, don, olcek=1.0, egim=6):
    d = yeni_dallar()
    kopya("dal", d[0], Matrix.Translation(uc) @ Matrix.Rotation(math.radians(don), 4, "Z") @ Matrix.Rotation(math.radians(egim), 4, "Y") @ Matrix.Scale(olcek, 4))
    kopya("dal", d[1], Matrix.Translation(uc + Vector((0, 0.03, 0.02))) @ Matrix.Rotation(math.radians(don + 24), 4, "Z") @ Matrix.Rotation(math.radians(egim + 4), 4, "Y") @ Matrix.Scale(olcek * 0.9, 4))
    kopya("dal", d[1], Matrix.Translation(uc + Vector((0, 0.02, -0.004))) @ Matrix.Rotation(math.radians(don - 22), 4, "Z") @ Matrix.Rotation(math.radians(egim - 5), 4, "Y") @ Matrix.Scale(olcek * 0.85, 4))


def ev(duvar=(0.36, 0.27, 0.2, 1), y=2.4):
    kutu("duvar", (9, 0.1, 6), Vector((0, y, 0.6)), 0, mat_duvar("duvar", duvar), 0)
    dunya("#2b2f3b", 0.35)


def isiklar(m, ana=5.5, on=1.5):
    isik_alan("ana", m + Vector((-0.55, -0.62, 0.5)), m, 0.4, ana, (1.0, 0.93, 0.84))
    isik_alan("on", m + Vector((0.12, -0.8, 0.12)), m, 0.35, on, (1.0, 0.95, 0.9))
    isik_alan("kontur", m + Vector((0.5, 0.35, 0.35)), m, 0.3, ana * 0.55, SICAK)


def sahne_agac():
    M = topu("dagevi", (0, 0, 0), 10)
    m = Vector((0, 0, 0.05))
    ev()
    agac(Vector((-0.12, 0.92, -0.75)), 1.9, 0.68, isik=22)
    dal(Vector((-0.17, 0.02, 0.147)), 2, 1.55)
    ip(M, Vector((0, 0, 0.141)))
    isiklar(m)
    bak(m + Vector((0.05, -0.62, 0.07)), m + Vector((0, 0, 0.008)), 128, 4.0, (0, -0.03, 0.05))


def sahne_masa():
    M = topu("koy", (0, 0, 0), 14)
    kutu("masa", (3.0, 1.2, 0.04), Vector((0, 0.1, -0.02)), 0, mat_ahsap("ceviz", "#4a2e1b", "#96683f", 0, derz=0, cila=0.35), 0.004)
    ev((0.42, 0.34, 0.26, 1))
    agac(Vector((0.42, 1.25, -0.8)), 2.0, 0.72, isik=20)
    hediye(Vector((-0.17, 0.16, 0)), (0.13, 0.1, 0.075), 0.3, "#7d1f26", "#d2ab55")
    hediye(Vector((0.18, 0.2, 0)), (0.09, 0.09, 0.06), -0.35, "#e4dccb", "#7d1f26")
    dal_susu(Vector((0.15, 0.02, 0)), 5, 0.06, 0.03, yeni_dallar())
    m = Vector((0, 0, 0.056))
    isiklar(m, 6)
    bak(m + Vector((-0.02, -0.66, 0.15)), m + Vector((0.004, 0, 0)), 116, 4.5, (0, -0.03, 0.05))


def sahne_yakin():
    M = topu("dagevi", (0, 0, 0), 0)
    m = Vector((0.0, -0.01, 0.052))
    ev()
    agac(Vector((0.1, 0.95, -0.75)), 1.9, 0.68, isik=20)
    isiklar(m, 4.0, 1.2)
    isik_alan("ic", m + Vector((-0.10, -0.20, 0.12)), m, 0.05, 0.16, (1.0, 0.86, 0.66))
    bak(m + Vector((0.055, -0.36, 0.045)), m + Vector((0.001, 0, -0.001)), 105, 8, (0.0, -0.01, 0.05))


def sahne_ilk():
    M = topu("ilk", (0, 0, 0), -12)
    m = Vector((0, 0, 0.05))
    kutu("duvar", (5, 0.1, 5), Vector((0, 0.5, 0.6)), 0, mat_duvar("duvar", (0.72, 0.66, 0.62, 1)), 0)
    dunya("#c9ccd6", 0.45)
    dal(Vector((0.17, 0.02, 0.150)), 178, 1.55)
    ip(M, Vector((0, 0, 0.142)))
    isiklar(m, 5.0, 1.2)
    bak(m + Vector((-0.05, -0.62, 0.05)), m + Vector((0, 0, 0.012)), 116, 5.6, (0, -0.03, 0.05))


def sahne_dizi():
    ev((0.30, 0.26, 0.24, 1))
    agac(Vector((0.05, 1.05, -0.8)), 2.0, 0.74, isik=20)
    for ad, x, z, d in (("orman", -0.118, 0.012, 14), ("dostlar", 0.004, -0.014, 0), ("sade", 0.118, 0.022, -12)):
        M = topu(ad, (x, 0, z), d)
        ip(M, Vector((x, 0.004, 0.158)))
    dal(Vector((-0.24, 0.01, 0.170)), 0, 1.6, 4)
    dal(Vector((0.26, 0.015, 0.170)), 180, 1.6, 4)
    m = Vector((0, 0, 0.066))
    isiklar(m, 8.5, 2.6)
    bak(m + Vector((0, -0.98, 0.07)), m, 95, 5.6, (0, -0.03, 0.05))


def sahne_parcalar():
    M = topu("dagevi", (0, 0, 0))
    kutu("masa", (3.2, 2.4, 0.04), Vector((0, 0.3, -0.02)), 0, mat_ahsap("mese", "#86603c", "#c9a377", 0, derz=0, cila=0.2), 0.004)
    kutu("duvar", (9, 0.1, 5), Vector((0, 1.5, 1.2)), 0, mat_duvar("duvar", (0.55, 0.5, 0.42, 1)), 0)
    bpy.context.view_layer.update()
    S = Matrix.Rotation(math.radians(-90), 4, "X")  # sırtüstü
    E = Matrix.Identity(4)
    T = Matrix.Rotation(math.radians(180), 4, "X")
    yer = {
        "arka": (-0.112, 0.062, 0, S), "cerceve": (0.0, 0.062, 0, S), "gok": (0.098, 0.082, 8, S), "fon": (0.108, 0.012, -6, S), "karortu": (-0.098, -0.034, 6, E),
        "panel": (-0.008, -0.022, 0, S), "baslik": (0.052, -0.012, 0, E),
        "ev-orta-1": (-0.052, -0.074, 14, E), "ev-orta-2": (-0.028, -0.078, 14, E), "ev-orta-3": (0.002, -0.072, 14, E),
        "cam-sol-1": (0.034, -0.066, 0, E), "cam-sol-2": (0.055, -0.070, 10, S),
        "kardanadam-sag-1": (0.078, -0.046, 10, E), "kardanadam-sag-3": (0.098, -0.052, 0, E), "kardanadam-sag-2": (0.120, -0.040, 0, T), "kardanadam-sag-5": (0.082, -0.074, 0, E),
        "kardanadam-sag-4": (0.100, -0.072, 0, S), "kardanadam-sag-6": (0.116, -0.066, 20, S), "kardanadam-sag-7": (0.132, -0.058, -20, S),
    }
    cift = {"gok": "isiklar", "panel": "yazi"}
    for ad, (x, y, z, D0) in yer.items():
        o = M.p[ad]
        v = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
        o.data.vertices.foreach_get("co", v)
        q = v.reshape(-1, 3) @ np.array((Matrix.Rotation(math.radians(z), 4, "Z") @ D0).to_3x3()).T
        mn, mx = q.min(0), q.max(0)
        D = Matrix.Translation((x - (mn[0] + mx[0]) / 2, y - (mn[1] + mx[1]) / 2, -mn[2] + 0.0001)) @ Matrix.Rotation(math.radians(z), 4, "Z") @ D0
        o.matrix_world = D
        if ad in cift:
            M.p[cift[ad]].matrix_world = D
    isik(13, 8, 0.03, 0.35)
    m = Vector((0.006, 0.006, 0.01))
    bak(m + Vector((0.0, -0.56, 0.62)), m, 90, 11)


N = 168


def anim():
    """7 sn: arka, gök, sahne, fon · öğeler tek tek · panelli çerçeve kapanır, askı · başka toplar"""
    M = topu("dagevi", (0, 0, 0), 8)
    diger = [topu("koy", (0, 0, 0), 8), topu("ilk", (0, 0, 0), 8), topu("orman", (0, 0, 0), 8)]
    ev()
    agac(Vector((-0.12, 0.95, -0.75)), 1.9, 0.68, isik=22)
    m = Vector((0, 0, 0.05))
    isiklar(m, 5.5, 1.6)
    # parça: (başlangıç karesi, geliş yönü mm)
    og = [a for a in M.p if a.split("-")[0] in ("ev", "cam", "kardanadam")]
    t0 = {"gok": (6, (0, -120, 0)), "isiklar": (6, (0, -120, 0)), "karortu": (16, (0, -130, 0)), "fon": (26, (0, 0, 90))}
    for i, a in enumerate(og):
        t0[a] = (34 + i * 4, (0, -50, 60))
    son = 34 + len(og) * 4 + 4
    for a in ("cerceve", "panel", "yazi"):
        t0[a] = (son, (0, -150, 0))
    t0["baslik"] = (son + 14, (0, 0, 60))
    gec = son + 34
    sure = (N - gec) / 3
    for f, yol in kareler(N):
        a = 0 if f < gec else 1 + min(2, int((f - gec) / sure))
        M.goster(a == 0)
        for i, d in enumerate(diger):
            d.goster(a == i + 1)
        for ad, (b, y) in t0.items():
            t = yum((f - b) / 12)
            M.p[ad].location = Vector(y) * MM * (1 - t)
            M.p[ad].hide_render = a != 0 or f < b
        if a:
            k = min(1, (f - gec - (a - 1) * sure) / 9)
            s = 1 + 0.04 * math.sin(math.pi * k) * (1 - k)
            diger[a - 1].kok.scale = (s, s, s)
        w = math.radians(-16 + 30 * (f - 1) / (N - 1))
        bak(m + Vector((math.sin(w) * 0.62, -math.cos(w) * 0.62, 0.075)), m + Vector((0, 0, 0.004)), 122, 4.5, (0, -0.02, 0.05))
        sc.render.filepath = yol
        bpy.ops.render.render(write_still=True)


ciz({"agac": sahne_agac, "masa": sahne_masa, "yakin": sahne_yakin, "ilk": sahne_ilk, "dizi": sahne_dizi, "parcalar": sahne_parcalar}, anim)
