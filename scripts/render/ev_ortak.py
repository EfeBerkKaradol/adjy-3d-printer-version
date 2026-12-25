# -*- coding: utf-8 -*-
"""Ev sahnelerinin ortak parçaları (Blender 4.x, Cycles): ürün, kamera, ışık, oda, eşya.

Kullanan: ev_kareler.py. Ürün, ../urun-renderleri.py'nin araçtan döktüğü ağların
kendisidir (sahne.json + ag*.bin); eşyaların hepsi kodla kurulur, markasızdır.
Birim metre, Z yukarı; masa üstü z = 0; kamera −Y tarafındadır.
"""
import ast
import json
import math
import os
import random
import re
import sys
import types

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector, noise

BURASI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BURASI)
sys.dont_write_bytecode = True
import yilbasi_ortam as Y  # noqa: E402  (içe aktarınca boş sahne açar: ilk sırada kalsın)
import esya as E  # noqa: E402
import ortam as O  # noqa: E402
from esya import doner, mat_kumas, vazo_dal, yastik, yuzey  # noqa: E402
from ortam import cubuk, dunya_isigi, isik_alan, kutu, mat_duvar, mat_duz, mat_metal, rgb, silindir  # noqa: E402
from yilbasi_ortam import SERIN, SICAK, agac, dal_susu, hediye, kopya, mat_isik, yeni_dallar  # noqa: E402

sc = bpy.context.scene
MM = 0.001
V = Vector
SAHNELER = ["."]
KARE = {}


def kare(ad):
    def sar(f):
        KARE[ad] = (re.sub(r"-\d+[a-z]?$", "", ad), f)
        return f
    return sar


def _al(dosya, *adlar):
    """Başka bir render betiğinin yalnız adı verilen işlevlerini yükler (betiğin sahnesi çalışmaz)."""
    agac_ = ast.parse(open(os.path.join(BURASI, dosya + ".py"), encoding="utf-8").read())
    agac_.body = [n for n in agac_.body if isinstance(n, (ast.FunctionDef, ast.ClassDef)) and n.name in adlar]
    eksik = set(adlar) - {n.name for n in agac_.body}
    assert not eksik, (dosya, eksik)
    ad = {**globals(), "rnd": random.Random(7), "dunya": Y.dunya, "mat_ahsap": mat_ahsap}
    exec(compile(agac_, dosya, "exec"), ad)
    return types.SimpleNamespace(**{k: ad[k] for k in adlar}, ad=ad)


# ---------------------------------------------------------------- SAHNEYİ BOŞALT
def temizle(tohum=1):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for kume in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.worlds, bpy.data.collections):
        for x in list(kume):
            kume.remove(x)
    E.rnd.seed(tohum)
    Y.rnd.seed(tohum)
    for k in (SK, HK, LT, DV, AS, DS, AL, MS, KL):
        k.ad["rnd"].seed(tohum)
    sc.view_settings.exposure = 0.3


# ---------------------------------------------------------------- MALZEME
def mat_ahsap(ad, koyu, acik, aci=0.0, derz=0.0, cila=0.3, dik=False):
    """Yağlanmış masif ahşap: yıllık halkalar, ince lif, koyu gözenekler. aci: damar yönü (Z
    çevresinde); dik=True: damar düşey (kapı, dikme). derz: tahta genişliği (m)."""
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    L, N = nt.links.new, nt.nodes.new
    p = nt.nodes["Principled BSDF"]
    geo = N("ShaderNodeNewGeometry")

    def esle(olcek):
        e = N("ShaderNodeMapping")
        e.inputs["Rotation"].default_value = (0, math.radians(90) if dik else 0, -aci)
        L(geo.outputs["Position"], e.inputs["Vector"])
        k = N("ShaderNodeVectorMath")
        k.operation = "MULTIPLY"
        k.inputs[1].default_value = olcek
        L(e.outputs["Vector"], k.inputs[0])
        return k.outputs[0]

    def islem(tur, a, b=None, c=None):
        n = N("ShaderNodeMath")
        n.operation = tur
        for i, x in enumerate((a, b, c)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                L(x, n.inputs[i])
        return n.outputs[0]

    def gurultu(vek, s, d=4.0, r=0.6, dis=0.0):
        n = N("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = s, d
        n.inputs["Roughness"].default_value, n.inputs["Distortion"].default_value = r, dis
        L(vek, n.inputs["Vector"])
        return n.outputs["Fac"]

    # Yıllık halka: damara dik, uzun dalgalı bantlar
    kay = gurultu(esle((0.55, 5.0, 5.0)), 1.6, 3.0, 0.5)
    ay = N("ShaderNodeSeparateXYZ")
    L(esle((1, 1, 1)), ay.inputs[0])
    # x eğik kesilmiş kütük gibi hafif karışır: halkalar uzun V'ler çizer
    q = islem("ADD", islem("MULTIPLY", ay.outputs[1], 26.0), islem("ADD", islem("MULTIPLY", kay, 13.0), islem("MULTIPLY", ay.outputs[2], 21.0)))
    halka = islem("POWER", islem("MULTIPLY_ADD", islem("SINE", islem("MULTIPLY", q, 2.4)), 0.5, 0.5), 1.6)
    lif = gurultu(esle((3.2, 150, 150)), 1.0, 5.0, 0.62)
    iri = gurultu(esle((0.8, 9, 9)), 1.0, 3.0, 0.55)
    goz = gurultu(esle((22, 1100, 1100)), 1.0, 2.0, 0.5)
    t = islem("ADD", islem("ADD", islem("MULTIPLY", halka, 0.17), islem("MULTIPLY", lif, 0.62)), islem("MULTIPLY", iri, 0.50))
    tahta = None
    if derz > 0:
        s = islem("DIVIDE", ay.outputs[1], derz)
        tahta = islem("FLOOR", s)
        w = N("ShaderNodeTexWhiteNoise")
        w.noise_dimensions = "1D"
        L(tahta, w.inputs["W"])
        t = islem("ADD", t, islem("MULTIPLY", islem("SUBTRACT", w.outputs["Value"], 0.5), 0.34))
    r = N("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.36, rgb(koyu)
    e[1].position, e[1].color = 0.92, rgb(acik)
    L(t, r.inputs["Fac"])
    koyult = N("ShaderNodeMix")
    koyult.data_type, koyult.blend_type = "RGBA", "MULTIPLY"
    koyult.inputs[7].default_value = (0.42, 0.34, 0.28, 1)
    L(islem("MULTIPLY", islem("LESS_THAN", goz, 0.36), 0.42), koyult.inputs["Factor"])
    L(r.outputs["Color"], koyult.inputs[6])
    renk = koyult.outputs[2]
    if derz > 0:
        cz = islem("GREATER_THAN", islem("ABSOLUTE", islem("SUBTRACT", islem("FRACT", s), 0.5)), 0.5 - 0.0009 / derz)
        k = N("ShaderNodeMix")
        k.data_type = "RGBA"
        k.inputs[7].default_value = rgb("#1d130c")
        L(cz, k.inputs["Factor"])
        L(renk, k.inputs[6])
        renk = k.outputs[2]
    L(renk, p.inputs["Base Color"])
    L(islem("MULTIPLY_ADD", lif, 0.22, 0.36), p.inputs["Roughness"])
    p.inputs["Specular IOR Level"].default_value = 0.4
    if cila > 0:
        p.inputs["Coat Weight"].default_value = cila * 0.45
        p.inputs["Coat Roughness"].default_value = 0.28
    b = N("ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.22, 0.00022
    L(lif, b.inputs["Height"])
    L(b.outputs["Normal"], p.inputs["Normal"])
    return m


def mat_pla(ad, renk, ipek=False, iz=0.2, puruz=0.5, kose=False, metal=0.0, dokulu=0.0):
    """PLA: 0,2 mm katman izi (baskı ekseni nesnenin kendi Z'si), hafif ışık geçirgenliği"""
    m = mat_duz(ad, renk, max(0.36, min(0.62, puruz * 1.05)))
    nt = m.node_tree
    L = nt.links.new
    p = nt.nodes["Principled BSDF"]
    r = p.inputs["Base Color"].default_value[:3]
    g = 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]
    p.inputs["Base Color"].default_value = (*(g + (q - g) * 0.95 for q in r), 1)
    if kose:
        a = nt.nodes.new("ShaderNodeAttribute")
        a.attribute_name = "Renk"
        L(a.outputs["Color"], p.inputs["Base Color"])
    if metal > 0.4 or ipek:
        p.inputs["Metallic"].default_value = 0.55 if ipek else min(1, metal)
        p.inputs["Roughness"].default_value = 0.33
    else:
        p.inputs["Subsurface Weight"].default_value = 0.04 + 0.05 * g
        p.inputs["Subsurface Radius"].default_value = (0.0024, 0.0018, 0.0014)
        p.inputs["Subsurface Scale"].default_value = 1.0
        p.inputs["Specular IOR Level"].default_value = 0.42
    tc = nt.nodes.new("ShaderNodeTexCoord")
    w = nt.nodes.new("ShaderNodeTexWave")
    w.bands_direction = "Z"
    w.inputs["Scale"].default_value = math.pi / (10 * 0.0002)
    L(tc.outputs["Object"], w.inputs["Vector"])
    # Üst yüzde 45° dolgu çizgileri, yan yüzde katman
    w2 = nt.nodes.new("ShaderNodeTexWave")
    w2.bands_direction = "DIAGONAL"
    w2.inputs["Scale"].default_value = math.pi / (10 * 0.00042)
    es = nt.nodes.new("ShaderNodeMapping")
    es.inputs["Scale"].default_value = (0.7071, 0.7071, 0)
    L(tc.outputs["Object"], es.inputs["Vector"])
    L(es.outputs["Vector"], w2.inputs["Vector"])
    ny = nt.nodes.new("ShaderNodeSeparateXYZ")
    L(tc.outputs["Normal"], ny.inputs[0])
    mu = nt.nodes.new("ShaderNodeMath")
    mu.operation = "ABSOLUTE"
    L(ny.outputs[2], mu.inputs[0])
    es_ = nt.nodes.new("ShaderNodeMath")
    es_.operation = "GREATER_THAN"
    es_.inputs[1].default_value = 0.9
    L(mu.outputs[0], es_.inputs[0])
    k = nt.nodes.new("ShaderNodeMix")
    L(es_.outputs[0], k.inputs["Factor"])
    L(w.outputs["Fac"], k.inputs[2])
    L(w2.outputs["Fac"], k.inputs[3])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = iz
    b.inputs["Distance"].default_value = 0.00004
    L(k.outputs[0], b.inputs["Height"])
    son = b
    if dokulu > 0:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = 1500, 3
        L(tc.outputs["Object"], n.inputs["Vector"])
        son = nt.nodes.new("ShaderNodeBump")
        son.inputs["Strength"].default_value, son.inputs["Distance"].default_value = min(1.0, 0.45 * dokulu), 0.00025
        L(n.outputs["Fac"], son.inputs["Height"])
        L(b.outputs["Normal"], son.inputs["Normal"])
        p.inputs["Roughness"].default_value = 0.62
    L(son.outputs["Normal"], p.inputs["Normal"])
    return m


def mat_tas(renk="#d9d4ca", damar="#a79f92", acik="#dcd7cd", puruz=0.16, sik=3.2):
    """Damarlı mermer / kuvars"""
    m = mat_duz("mermer", renk, puruz)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeNewGeometry")
    n = SK.dugum(nt, "ShaderNodeTexNoise", Scale=sik, Detail=9.0, Roughness=0.62, Distortion=2.2)
    nt.links.new(tc.outputs["Position"], n.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.44, rgb(renk)
    e[1].position, e[1].color = 0.56, rgb(acik)
    e.new(0.5).color = rgb(damar)
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def mat_beton(renk="#8f8a82", koyu="#7a756d", puruz=0.7, guc=0.25):
    m = mat_duz("beton", renk, puruz)
    nt = m.node_tree
    g = nt.nodes.new("ShaderNodeNewGeometry")
    n = SK.dugum(nt, "ShaderNodeTexNoise", Scale=7.0, Detail=10.0, Roughness=0.65)
    nt.links.new(g.outputs["Position"], n.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.35, rgb(koyu)
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.65, rgb(renk)
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = guc, 0.001
    nt.links.new(n.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    return m


def mat_hali(renk="#c9bfae", ikinci=None, sik=900, guc=0.9):
    """Kısa tüylü halı"""
    m = mat_duz("hali", renk, 0.97)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Sheen Weight"].default_value = 0.4
    p.inputs["Specular IOR Level"].default_value = 0.1
    g = nt.nodes.new("ShaderNodeNewGeometry")
    n = SK.dugum(nt, "ShaderNodeTexNoise", Scale=float(sik), Detail=4.0, Roughness=0.7)
    v = SK.dugum(nt, "ShaderNodeTexNoise", Scale=14.0, Detail=4.0)
    for q in (n, v):
        nt.links.new(g.outputs["Position"], q.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB")
    a = rgb(renk)
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.3, tuple(c * 0.55 for c in a[:3]) + (1,)
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.62, a
    t = nt.nodes.new("ShaderNodeMath")
    t.operation = "MULTIPLY_ADD"
    t.inputs[1].default_value, t.inputs[2].default_value = 0.35, 0.33
    nt.links.new(v.outputs["Fac"], t.inputs[0])
    t2 = nt.nodes.new("ShaderNodeMath")
    t2.operation = "MULTIPLY"
    nt.links.new(n.outputs["Fac"], t2.inputs[0])
    t3 = nt.nodes.new("ShaderNodeMath")
    t3.operation = "ADD"
    t3.inputs[1].default_value = 0.5
    nt.links.new(t.outputs[0], t3.inputs[0])
    nt.links.new(t3.outputs[0], t2.inputs[1])
    nt.links.new(t2.outputs[0], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], p.inputs["Base Color"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = guc, 0.003
    nt.links.new(n.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def cam(ad="cam", renk="#ffffff", puruz=0.0):
    """Cam: gölgesi saydam (kaustik gürültüsü olmasın)"""
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = rgb(renk)
    p.inputs["Roughness"].default_value = puruz
    p.inputs["IOR"].default_value = 1.45
    p.inputs["Transmission Weight"].default_value = 1.0
    s = nt.nodes.new("ShaderNodeBsdfTransparent")
    s.inputs["Color"].default_value = tuple(0.92 * c for c in rgb(renk)[:3]) + (1,)
    lp = nt.nodes.new("ShaderNodeLightPath")
    k = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Shadow Ray"], k.inputs["Fac"])
    nt.links.new(p.outputs[0], k.inputs[1])
    nt.links.new(s.outputs[0], k.inputs[2])
    nt.links.new(k.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


SK = _al("saksi_blender", "dugum", "mat_toprak", "mat_yaprak", "Demet", "yay", "oval", "sapli_bitki", "para_bitkisi", "feslegen", "pasa_kilici", "dalli",
         "yuzey", "doner", "perde", "mat_tul", "isiyan", "bahce", "dograma", "sulama_kabi", "kesme_tahtasi")
HK = _al("heykel_blender", "gunes", "kayitlar", "mum", "tabak")
LT = _al("litofan_blender", "isiyan", "kablo", "gozluk", "komodin", "baslik", "yatak", "gece_penceresi", "dalga_ortu")
DV = _al("duvar_blender", "vida", "konsol", "kase", "sise")
AS = _al("asker_blender", "kapi")
DS = _al("desenli_blender", "tablo", "kase", "tabak", "mum", "runner", "koltuk")
AL = _al("alci_blender", "cakil", "firca", "mum", "keten")
MS = _al("masa_blender", "bos", "tablo", "klavye", "fare", "monitor", "kagit_defter")
KL = _al("kule_blender", "kalem")
KALEM = ("#d9a72e", "#2f5d62", "#b3322c", "#2c3d66", "#4f7a45", "#8a4b2f", "#6b4a9b", "#e07b2c", "#c9c3b5")


# ---------------------------------------------------------------- ÜRÜN
def _ag(ad, t, kr, mat, kesin=36):
    """Üçgen çorbası (m) → kaynaklı ağ"""
    _, ilk, ters = np.unique(np.round(t * 1e6).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    v, f = t[ilk], ters.reshape(-1, 3)
    iyi = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    f = f[iyi]
    m = bpy.data.meshes.new(ad)
    m.vertices.add(len(v))
    m.vertices.foreach_set("co", v.astype(np.float32).ravel())
    m.loops.add(f.size)
    m.loops.foreach_set("vertex_index", f.astype(np.int32).ravel())
    m.polygons.add(len(f))
    m.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32))
    m.update(calc_edges=True)
    if kr is not None:
        k = np.ones((f.size, 4), dtype=np.float32)
        k[:, :3] = kr.reshape(-1, 3, 3)[iyi].reshape(-1, 3)
        m.color_attributes.new(name="Renk", type="FLOAT_COLOR", domain="CORNER").data.foreach_set("color", k.ravel())
    m.polygons.foreach_set("use_smooth", np.ones(len(f), dtype=bool))
    m.set_sharp_from_angle(angle=math.radians(kesin))
    m.materials.append(mat)
    o = bpy.data.objects.new(ad, m)
    sc.collection.objects.link(o)
    return o


YAT = Matrix.Identity(3)
DIK = Matrix.Rotation(math.radians(90), 3, "X")


class Urun:
    """Aracın bir kurulumu. Yerel eksen: x, y ortada 0, taban z = 0 (m).
    sec / haric: ağ adına düzenli ifade; esle: {"#eski": "#yeni"} (yalnız ekranda boyanan
    parçalar ya da renk dizisi kareleri); ayakli: levhayı eğik yarıklı ayağına takar (derece)."""

    def __init__(self, sahne, sec=None, haric=None, esle=None, ayakli=None, iz=0.2, baglam=False, ipek=False, kesin=36, on=None, haricRenk=(), boyut=None):
        kl = os.path.join(SAHNELER[0], sahne)
        S = json.load(open(os.path.join(kl, "sahne.json"), encoding="utf-8"))
        C = np.array(((1, 0, 0), (0, 0, -1), (0, 1, 0)) if abs(S["up"][1]) > 0.5 else np.eye(3), dtype=np.float32)
        esle = {k.lower(): v for k, v in (esle or {}).items()}
        l = []
        for a in S["aglar"]:
            ad = a.get("ad") or ""
            if (a.get("baglam") and not baglam) or (sec and not re.search(sec, ad)) or (haric and re.search(haric, ad)) or a.get("renk", "").lower() in haricRenk:
                continue
            v = np.fromfile(os.path.join(kl, a["dosya"]), dtype=np.float32).reshape(-1, 3)
            if len(v) < 3:
                continue
            if boyut and not boyut(np.ptp(v @ C.T, axis=0), a):
                continue
            kr = np.fromfile(os.path.join(kl, a["koseRenk"]), dtype=np.float32).reshape(-1, 3) if a.get("koseRenk") else None
            l.append((a, (v @ C.T) * MM, kr))
        assert l, ("ağ yok", sahne, [a.get("ad") for a in S["aglar"]])
        if on:
            on(l)
        if ayakli:
            O.ayaga_kaldir(l, np, float(ayakli))
        tum = np.concatenate([v for _, v, _ in l])
        mn, mx = tum.min(0), tum.max(0)
        self.kay = np.array(((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2]), dtype=np.float32)
        self.boy = V((mx - mn).tolist())
        self.kok = bpy.data.objects.new(sahne, None)
        sc.collection.objects.link(self.kok)
        self.V = tum - self.kay
        self.p, self.v, mat = {}, {}, {}
        for i, (a, v, kr) in enumerate(l):
            renk = esle.get(a.get("renk", "").lower(), a.get("renk", "#d8d5cc"))
            k = (renk, a.get("puruz"), a.get("metal"), a.get("isik"), a.get("isikGuc"), a.get("dokulu"), a.get("saydam"), kr is not None)
            if k not in mat:
                saydam = float(a.get("saydam") or 0)
                if saydam > 0.4 and kr is None:
                    m = mat_duz("saydam", renk, 0.12, **{"Transmission Weight": min(0.95, saydam)})
                else:
                    m = mat_pla(f"pla{len(mat)}", renk, ipek, iz, float(a.get("puruz") or 0.5), kr is not None, float(a.get("metal") or 0), float(a.get("dokulu") or 0))
                mat[k] = m
            ad = f"{a.get('ad') or 'ag'}#{i}"
            o = _ag(ad, v - self.kay, kr, mat[k], kesin)
            o["renk"] = renk
            o.parent = self.kok
            self.p[ad] = o
            self.v[ad] = v - self.kay
        self.R = Matrix.Identity(4)

    def koy(self, x=0.0, y=0.0, z=0.0, don=0.0, poz="yat", egim=0.0, R=None, capa=None, rul=0.0):
        """poz: yat (basıldığı gibi) | dik (üstü yukarı, yüzü −Y'ye) | duvar (dik, arkası y'de, merkezi z'de).
        egim: geriye yatma (°); rul: kendi düzleminde dönme (°); don: Z çevresinde (°)."""
        T = R if R is not None else YAT if poz == "yat" else Matrix.Rotation(math.radians(90 - egim), 3, "X")
        T = Matrix.Rotation(math.radians(don), 3, "Z") @ T @ Matrix.Rotation(math.radians(rul), 3, "Z")
        q = self.V @ np.array(T, dtype=np.float32).T
        mn, mx = q.min(0), q.max(0)
        capa = capa or ("arka" if poz == "duvar" else "kok" if poz == "yat" and R is None else "alt")
        if capa == "arka":
            k = V((x - (mn[0] + mx[0]) / 2, y - mx[1] - 0.0008, z - (mn[2] + mx[2]) / 2))
        elif capa == "kok":
            k = V((x, y, z))
        else:
            k = V((x - (mn[0] + mx[0]) / 2, y - (mn[1] + mx[1]) / 2, z - mn[2]))
        self.R = Matrix.Translation(k) @ T.to_4x4()
        self.kok.matrix_world = self.R
        self.dunya = q + np.array(k, dtype=np.float32)
        self.mn, self.mx = V(self.dunya.min(0).tolist()), V(self.dunya.max(0).tolist())
        return self

    def yer(self, x, y, z):
        """Yerel (m) → dünya"""
        return self.R @ V((x, y, z))

    def ic_r(self, z, tol=0.0025):
        """z yüksekliğinde iç duvarın eksenden uzaklığı (dönel kaplar)"""
        k = np.abs(self.V[:, 2] - z) < tol
        return float(np.hypot(self.V[k, 0], self.V[k, 1]).min()) if k.any() else 0.0


# ---------------------------------------------------------------- KAMERA
def cek(U, yaw=0.0, egim=12.0, lens=85, dol=0.66, kay=(0.0, 0.0), f=None, net=None, ek=None, odak=0.35):
    """Ürünleri kadrajın `dol` oranına sığdırır. yaw > 0: kamera soldan bakar; egim: yukarıdan (°).
    kay: ürün ortasının kadrajdaki yeri (−1…1, sağ / yukarı artı). f: açıklık (None: ürün net kalacak kadar)."""
    U = U if isinstance(U, (list, tuple)) else [U]
    P = np.concatenate([u.dunya if isinstance(u, Urun) else np.array([tuple(q) for q in u], dtype=np.float32) for u in U])
    if len(P) > 60000:
        P = P[:: len(P) // 60000]
    if ek:
        P = np.concatenate([P, np.array([tuple(q) for q in ek], dtype=np.float32)])
    a, e = math.radians(yaw), math.radians(egim)
    b = V((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), -math.sin(e)))
    rot = (-b).to_track_quat("Z", "Y")
    sag, yuk = rot @ V((1, 0, 0)), rot @ V((0, 1, 0))
    tan = 18.0 / lens
    B, S_, Yk = (np.array(q, dtype=np.float64) for q in (b, sag, yuk))
    h = (P.min(0) + P.max(0)).astype(np.float64) / 2
    D = float(np.linalg.norm(P.max(0) - P.min(0))) / 2 / tan / dol
    for _ in range(40):
        q = P - (h - B * D)
        d = q @ B
        sx, sy = q @ S_ / d / tan, q @ Yk / d / tan
        cx, cy = (sx.min() + sx.max()) / 2, (sy.min() + sy.max()) / 2
        acik = max(sx.max() - sx.min(), sy.max() - sy.min())
        h = h + (S_ * (cx - kay[0]) + Yk * (cy - kay[1])) * tan * D * 0.8
        D *= (acik / (2 * dol)) ** 0.9
    kv = bpy.data.cameras.new("kam")
    kv.lens, kv.sensor_width, kv.sensor_height, kv.sensor_fit = lens, 36, 36, "HORIZONTAL"
    kv.clip_start, kv.clip_end = 0.005, 80
    o = bpy.data.objects.new("kam", kv)
    sc.collection.objects.link(o)
    o.location = V(h.tolist()) - b * D
    o.rotation_euler = rot.to_euler()
    sc.camera = o
    d = (P - np.array(o.location)) @ B
    lo, hi = np.percentile(d, 1), np.percentile(d, 99)
    nz = float(lo + (hi - lo) * odak) if net is None else (V(net) - o.location).dot(b)
    fo = lens / 1000
    N = (hi - lo) * fo * fo / (2 * 0.00004 * nz * nz)
    kv.dof.use_dof = True
    kv.dof.focus_distance = nz
    kv.dof.aperture_fstop = f or min(18, max(3.5, N))
    bpy.context.view_layer.update()
    sc["uzak"] = nz
    return o


def ekran(sx, sy, z=0.0):
    """Kadrajdaki (0…1 soldan, 0…1 üstten) noktanın z düzlemindeki yeri"""
    k = sc.camera
    t = 18.0 / k.data.lens
    y = k.matrix_world.to_3x3() @ V(((sx * 2 - 1) * t, (1 - sy * 2) * t, -1))
    if y.z > -1e-4:
        raise ValueError(f"ekran({sx},{sy}): ufkun üstünde")
    return k.location + y * ((z - k.location.z) / y.z)


def arkada(sx, y, z=0.0):
    """Kadrajda soldan sx hizasında, y uzaklığındaki nokta (z yüzeyinde)"""
    k = sc.camera
    t = 18.0 / k.data.lens
    M = k.matrix_world.to_3x3()
    a = M @ V(((sx * 2 - 1) * t, 0, -1))
    return V((k.location.x + a.x * ((y - k.location.y) / a.y), y, z))


# ---------------------------------------------------------------- IŞIK
def isik(ana=16, dolgu=5, orta=0.1, dunya=0.28, sag=False, olc=1.0, sicak=(1.0, 0.94, 0.86), kontur=0.32, merkez=(0, 0)):
    """Pencere gibi yumuşak ana ışık, serin dolgu, arkadan sıcak kontur"""
    h = V((merkez[0], merkez[1], orta))
    s, c = (-1 if sag else 1), V((merkez[0], merkez[1], 0))
    g = olc * olc
    isik_alan("ana", c + V((-1.15 * s, -0.75, 0.95)) * olc, h, 0.55 * olc, ana * g, sicak)
    isik_alan("dolgu", c + V((1.3 * s, -1.0, 0.5)) * olc, h, 1.1 * olc, dolgu * g, (0.94, 0.965, 1.0))
    isik_alan("kontur", c + V((0.7 * s, 0.25, 0.75)) * olc, h, 0.4 * olc, ana * kontur * g, SICAK)
    dunya_isigi(dunya, 0.6)


def gunes(guc=2.2, yon=(-0.75, -0.62, 0.62), kayit=True, orta=(0, 0.2, 0.2), aci=1.5, renk=(1.0, 0.87, 0.70), aralik=0.34):
    """Pencereden süzülen güneş; kayıt gölgesi duvara ve masaya düşer"""
    y = HK.gunes(yon, guc, renk, aci)
    if kayit:
        HK.kayitlar(y, V(orta), aralik)


def poz(p):
    sc.view_settings.exposure = 0.3 + p


# ---------------------------------------------------------------- ODA
DUVAR = {"krem": (0.56, 0.50, 0.42, 1), "kum": (0.50, 0.43, 0.345, 1), "adacayi": (0.36, 0.42, 0.35, 1), "gri": (0.44, 0.44, 0.43, 1), "mavi": (0.27, 0.35, 0.43, 1),
         "koyu": (0.15, 0.17, 0.18, 1), "kil": (0.50, 0.33, 0.25, 1), "gul": (0.56, 0.42, 0.37, 1), "yesil": (0.13, 0.20, 0.165, 1), "tas": (0.48, 0.465, 0.43, 1), "lacivert": (0.075, 0.105, 0.17, 1),
         "bal": (0.58, 0.44, 0.24, 1), "beyaz": (0.68, 0.655, 0.61, 1)}
AHSAP = {"ceviz": ("#2f1b10", "#855632"), "koyu": ("#1f130c", "#5a3820"), "mese": ("#8a6138", "#d0a672"), "kayin": ("#a47a4e", "#dcb98c"), "orta": ("#583619", "#ad7a48"), "gri": ("#6b6155", "#a89c8b"), "siyah": ("#0f0d0c", "#2a2420")}


def masa_mat(tur):
    if tur in AHSAP:
        return mat_ahsap("masa", *AHSAP[tur])
    if tur == "mermer":
        return mat_tas()
    if tur == "koyutas":
        return mat_tas("#2c2d2e", "#5a5853", "#262728", 0.22, 2.4)
    if tur == "beton":
        return mat_beton()
    if tur == "beyaz":
        return mat_duz("lake", "#d8d3c8", 0.34)
    if tur.startswith("#"):
        return mat_duz("boyali", tur, 0.42)
    raise KeyError(tur)


def masa(tur="ceviz", arka=0.45, on=1.0, w=3.4, x=0.0, kal=0.034):
    return kutu("masa", (w, on + arka, kal), V((x, (arka - on) / 2, -kal / 2)), 0, masa_mat(tur), 0.004)


def ortu(renk="#cfc4ae", arka=0.5, on=0.9, w=3.0, sik=2100):
    """Keten örtülü masa: hafif kırışık kumaş"""
    f = lambda u, v: V(((u - 0.5) * w, -on + (arka + on) * v, 0.0008 * noise.noise(V((u * w * 7, v * 9, 1))) + 0.00035 * noise.noise(V((u * w * 24, v * 26, 5))) - 0.0011))
    return yuzey("ortu", 300, 200, f, mat_kumas("keten", renk, sik, 0.7, 0.2))


def duvar(renk="kum", y=0.45, mat=None):
    return kutu("duvar", (9, 0.1, 6), V((0, y + 0.05, 1.2)), 0, mat or mat_duvar("duvar", DUVAR.get(renk, renk) if isinstance(renk, str) and not renk.startswith("#") else rgb(renk) if isinstance(renk, str) else renk), 0)


def lambri(renk="#7f8a78", y=0.45, aralik=0.09, z0=-0.8, z1=2.4):
    """Dikey çıtalı boyalı ahşap kaplama"""
    m = mat_duz("lambri", renk, 0.5)
    kutu("lambri", (6, 0.02, z1 - z0), V((0, y + 0.012, (z0 + z1) / 2)), 0, m, 0)
    for i in range(-22, 23):
        kutu("cita", (aralik - 0.006, 0.012, z1 - z0), V((i * aralik, y, (z0 + z1) / 2)), 0, m, 0.003)


def cita_duvar(y=0.45, aralik=0.032, tur="orta", z0=-0.8, z1=2.4):
    """Akustik ahşap çıta duvar"""
    kutu("arka", (6, 0.02, z1 - z0), V((0, y + 0.03, (z0 + z1) / 2)), 0, mat_duz("keceSiyah", "#1b1a19", 0.95), 0)
    m = mat_ahsap("cita", *AHSAP[tur], dik=True)
    for i in range(-52, 53):
        kutu("cita", (aralik * 0.66, 0.02, z1 - z0), V((i * aralik, y + 0.01, (z0 + z1) / 2)), 0, m, 0.0015)


def tugla(renk=("#8f4a34", "#a7604a"), derz="#b8aa98", y=0.45):
    m = mat_duz("tugla", renk[0], 0.85)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeNewGeometry")
    es = nt.nodes.new("ShaderNodeMapping")
    es.inputs["Rotation"].default_value = (math.radians(90), 0, 0)
    t = nt.nodes.new("ShaderNodeTexBrick")
    for k, v in (("Color1", rgb(renk[0])), ("Color2", rgb(renk[1])), ("Mortar", rgb(derz)), ("Scale", 1.0), ("Mortar Size", 0.006), ("Mortar Smooth", 0.3), ("Brick Width", 0.215), ("Row Height", 0.07)):
        t.inputs[k].default_value = v
    n = SK.dugum(nt, "ShaderNodeTexNoise", Scale=38.0, Detail=8.0)
    nt.links.new(tc.outputs["Position"], es.inputs["Vector"])
    nt.links.new(es.outputs["Vector"], t.inputs["Vector"])
    nt.links.new(tc.outputs["Position"], n.inputs["Vector"])
    k = nt.nodes.new("ShaderNodeMix")
    k.data_type, k.blend_type = "RGBA", "MULTIPLY"
    k.inputs["Factor"].default_value = 0.6
    nt.links.new(t.outputs["Color"], k.inputs[6])
    nt.links.new(n.outputs["Fac"], k.inputs[7])
    h = nt.nodes.new("ShaderNodeBrightContrast")
    h.inputs["Bright"].default_value = 0.06
    nt.links.new(k.outputs[2], h.inputs["Color"])
    nt.links.new(h.outputs[0], p.inputs["Base Color"])
    b0 = nt.nodes.new("ShaderNodeBump")
    b0.inputs["Strength"].default_value, b0.inputs["Distance"].default_value = 0.4, 0.002
    nt.links.new(n.outputs["Fac"], b0.inputs["Height"])
    b = nt.nodes.new("ShaderNodeBump")
    b.invert = True
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.9, 0.006
    nt.links.new(t.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b0.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return duvar(y=y, mat=m)


def fayans(renkler=("#b9bfae", "#b2b9a7", "#c1c6b7"), derz="#d5d1c6", w=0.0645, h=0.2, y=0.32, z1=1.2, kac=24):
    kutu("derz", (3.6, 0.01, z1 + 0.1), V((0, y + 0.009, z1 / 2)), 0, mat_duz("derz", derz, 0.9), 0)
    sir = [mat_duz(f"fayans{i}", c, 0.12, **{"Coat Weight": 0.4}) for i, c in enumerate(renkler)]
    r = random.Random(4)
    for j in range(math.ceil(z1 / h)):
        for i in range(-kac, kac + 1):
            o = kutu("fayans", (w - 0.003, 0.008, h - 0.003), V((i * w + (w / 2 if h < w and j % 2 else 0), y + r.uniform(-0.0006, 0.0006), h / 2 + j * h)), 0, r.choice(sir), 0.0022)
            o.rotation_euler = (r.uniform(-0.006, 0.006), 0, r.uniform(-0.006, 0.006))


def mutfak(tezgah="mermer", renkler=("#b9bfae", "#b2b9a7", "#c1c6b7"), y=0.36, yatay=False, tahta=True, tx=-0.42):
    """Mutfak tezgâhı ve fayanslı duvar"""
    kutu("tezgah", (3.6, y + 0.75, 0.035), V((0, (y - 0.75) / 2, -0.0175)), 0, masa_mat(tezgah), 0.004)
    fayans(renkler, y=y, w=0.15 if yatay else 0.0645, h=0.075 if yatay else 0.2, kac=11 if yatay else 24)
    if tahta:
        SK.kesme_tahtasi(tx, y - 0.055, 0.03)


def pencere_onu(on=0.6, sik=3.6, tur="orta", w=1.56, y=0.38, duvari=(0.62, 0.56, 0.47, 1), perde=True, x=0.0, kis=False):
    """Pencere önü masası: arkada pencere ve bulanık bahçe, yanlarda tül"""
    kutu("raf", (3.2, y - 0.04 + on, 0.04), V((0, (y - 0.04 - on) / 2, -0.02)), 0, masa_mat(tur), 0.005)
    dv = mat_duvar("duvar", duvari)
    kutu("duvarAlt", (6, 0.1, 1), V((0, y + 0.02, -0.5)), 0, dv, 0)
    for s in (-1, 1):
        kutu("duvar", (2, 0.1, 3), V((x + s * (w / 2 + 1.0), y + 0.02, 0.9)), 0, dv, 0)
    SK.dograma(x, y, w, 1.5, 0.0)
    b = SK.bahce(y + 2.8, 1.1, sik)
    e = sorted(next(n for n in b.data.materials[0].node_tree.nodes if n.type == "VALTORGB").color_ramp.elements, key=lambda q: q.position)
    for q, c in zip(e, ((0.10, 0.13, 0.16), (0.24, 0.29, 0.33), (0.50, 0.56, 0.61), (0.80, 0.84, 0.88)) if kis else ((0.055, 0.085, 0.045), (0.135, 0.19, 0.10), (0.36, 0.42, 0.27), (0.76, 0.78, 0.70))):
        q.color = (*c, 1)
    if perde:
        t = SK.mat_tul()
        SK.perde(x - w / 2 - 0.2, x - w / 2 + 0.26, y - 0.11, -0.6, 1.8, t, 0.075, 0.02)
        SK.perde(x + w / 2 - 0.18, x + w / 2 + 0.27, y - 0.11, -0.6, 1.8, t, 0.075, 0.02, 3.0)


def pencere_isigi(g=1.0, d=1.0, olc=1.0):
    HK.gunes((-0.85, 0.62, 0.62), 4.0 * g, (1.0, 0.86, 0.68), 1.2)
    isik_alan("gok", V((0, 0.32, 0.95)), V((0, -0.4, 0.1)), 1.1, 14 * g, (0.86, 0.92, 1.0))
    isik_alan("oda", V((-0.95, -1.35, 0.95)) * olc, V((0, 0, 0.1)), 0.9 * olc, 19 * d * olc * olc, (1.0, 0.9, 0.77))
    isik_alan("yan", V((1.5, -0.8, 0.6)) * olc, V((0, 0, 0.1)), 0.9 * olc, 5 * d * olc * olc, (0.95, 0.95, 1.0))
    Y.dunya("#d8d2c6", 0.16)


def yumusak(o, seg=10):
    o.modifiers["pah"].segments = seg
    for g in o.data.polygons:
        g.use_smooth = True
    return o


def koltuk3(x, y, z, renk="#8b8f86", w=2.0, kirlent=("#b5673f", "#d9c9a8")):
    """Üçlü kanepe (yüzü −Y); z: zemin"""
    k = mat_kumas("kanepe", renk, 1500, 0.9, 0.5)
    for b, c, p in (((w, 0.85, 0.26), (0, 0, 0.29), 0.05), ((w, 0.22, 0.5), (0, 0.36, 0.62), 0.09), ((0.2, 0.86, 0.36), (-w / 2, 0, 0.46), 0.08), ((0.2, 0.86, 0.36), (w / 2, 0, 0.46), 0.08)):
        yumusak(kutu("kanepe", b, V((x, y, z)) + V(c), 0, k, p))
    for s in (-1, 0, 1):
        yumusak(kutu("minder", ((w - 0.2) / 3 - 0.01, 0.62, 0.15), V((x + s * (w - 0.2) / 3, y - 0.06, z + 0.48)), 0, k, 0.05))
    for i, c in enumerate(kirlent):
        s = -1 if i % 2 == 0 else 1
        yastik("kirlent", V((x + s * (w / 2 - 0.34 - 0.1 * (i // 2)), y + 0.12, z + 0.72)), (0.44, 0.44, 0.16), Euler((math.radians(72), 0, s * 0.25)), mat_kumas(f"kirlent{i}", c, 1500, 0.8), i * 3.0)


def lambader(x, y, z, h=1.45, guc=14):
    m = mat_metal("pirinc", "#a98142", 0.3)
    silindir("lTaban", 0.13, 0.02, V((x, y, z)), m)
    cubuk("lDirek", V((x, y, z)), V((x, y, z + h)), 0.009, m)
    a = bpy.data.materials.new("abajur")
    a.use_nodes = True
    p = a.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = rgb("#efe0c4")
    p.inputs["Emission Color"].default_value = rgb("#ffcf94")
    p.inputs["Emission Strength"].default_value = guc * 0.16
    silindir("abajur", 0.2, 0.26, V((x, y, z + h - 0.06)), a, r2=0.15)
    l = bpy.data.lights.new("lamba", "POINT")
    l.energy, l.shadow_soft_size, l.color = guc, 0.12, (1.0, 0.76, 0.48)
    o = bpy.data.objects.new("lamba", l)
    o.location = (x, y - 0.25, z + h)
    sc.collection.objects.link(o)


def salon(y=2.3, renk="krem", zemin=-0.76, koltuk="#7d8378", lamba=True, resim=True, kirlent=("#b5673f", "#d9c9a8"), x=0.0):
    """Masanın arkasında uzakta, bulanık oturma odası"""
    duvar(renk, y)
    kutu("parke", (9, 9, 0.02), V((0, 0, zemin - 0.01)), 0, mat_ahsap("parke", *AHSAP["orta"], math.pi / 2, derz=0.13), 0)
    koltuk3(x - 0.15, y - 0.62, zemin, koltuk, kirlent=kirlent)
    if lamba:
        lambader(x + 1.25, y - 0.35, zemin)
    if resim:
        DS.tablo(x - 0.15, y - 0.002, zemin + 1.62, 0.55, 0.7, ("#c9714d", "#e3c79a", "#41584b"))


def raf_goz(tur="ceviz", ust=0.36, arka=0.2, renk="#77806f", x=0.36, sol=-0.62, derin=0.36):
    """Kitaplık gözü: alt ve üst raf, dikme, boyalı arkalık"""
    ah = masa_mat(tur)
    kutu("rafAlt", (1.9, derin, 0.028), V((0, arka - derin / 2, -0.014)), 0, ah, 0.002)
    kutu("rafUst", (1.9, derin, 0.028), V((0, arka - derin / 2, ust + 0.014)), 0, ah, 0.002)
    kutu("arka", (1.9, 0.012, 0.9), V((0, arka + 0.004, 0.17)), 0, mat_duz("arka", renk, 0.85), 0)
    for q in (x, sol):
        kutu("dikme", (0.028, derin, 0.9), V((q, arka - derin / 2, 0.17)), 0, ah, 0.002)


# ---------------------------------------------------------------- EŞYA
CILT = ("#e4dac5", "#7a3226", "#2f4f55", "#c08a3e", "#ded3bd", "#3a4458", "#5c6b52", "#8c4a34", "#b9ab92", "#34433c")


def dik_kitap(x, y, n=6, tohum=1, yon=1, z=0.0, ek=0.0, boy=(0.19, 0.245)):
    """Yan yana dik duran ciltli kitaplar; x ilk kitabın dış kenarı, yon: +1 sağa dizilir"""
    r = random.Random(tohum)
    c = list(CILT)
    r.shuffle(c)
    say = mat_duz("sayfa", "#e9e0cd", 0.9)
    for i in range(n):
        t, h, d = r.uniform(0.018, 0.036), r.uniform(*boy), r.uniform(0.13, 0.165)
        k = mat_duz(f"cilt{i}", c[i % len(c)], 0.62)
        cx = x + yon * t / 2
        x += yon * (t + 0.0008)
        kutu("cilt", (t, d, h), V((cx, y, z + h / 2)), 0, k, 0.0018)
        kutu("sayfaUst", (t - 0.006, d - 0.004, 0.001), V((cx, y + 0.002, z + h + 0.0002)), 0, say, 0)
        for q in (0.16, 0.82):
            kutu("serit", (t * 0.99, 0.0008, 0.0035), V((cx, y - d / 2, z + h * q)), 0, mat_metal("yaldiz", "#b98d45", 0.4), 0)
    return x


def kitaplar(x, y, don=0.1, tohum=3, z=0.0, n=3, k=0.9):
    """Yatık kitap yığını; döner: üst yüzeyin z'si"""
    q = random.Random(tohum)
    c = list(CILT)
    q.shuffle(c)
    say = mat_duz("sayfa", "#e9e0cd", 0.9)
    for i in range(n):
        w, d, h = (0.205 - 0.013 * i) * k * q.uniform(0.95, 1.03), (0.142 - 0.008 * i) * k, q.uniform(0.019, 0.027)
        a = don + q.uniform(-0.13, 0.13)
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, "Z")
        kp = mat_duz(f"cilt{tohum}{i}", c[i], 0.6)
        for u in (0.0011, h - 0.0011):
            kutu("cilt", (w, d, 0.0022), M @ V((0, 0, u)), a, kp, 0.0008)
        sirt = kutu("sirt", (w, 0.004, h), M @ V((0, -d / 2 + 0.001, h / 2)), a, kp, 0.0018)
        sirt.modifiers["pah"].segments = 4
        kutu("sayfa", (w - 0.007, d - 0.005, h - 0.0044), M @ V((0, 0.0005, h / 2)), a, say, 0)
        for t in (-0.36, 0.36):
            kutu("serit", (0.003, 0.0045, h * 0.98), M @ V((t * w, -d / 2 + 0.0004, h / 2)), a, mat_metal("yaldiz", "#b98d45", 0.4), 0.0008)
        z += h + 0.0002
    return z


def kupa(x, y, don=0.6, renk="#d9cfbd", z=0.0, r=0.04, h=0.088, ic="#2a160c"):
    """El yapımı seramik kupa: yuvarlak dip, ince ağız, kahve"""
    m = mat_duz("seramik", renk, 0.38)
    pr = [(0, 0), (r * 0.72, 0), (r * 0.9, 0.003), (r * 0.985, 0.01), (r, 0.02), (r, h - 0.002), (r - 0.001, h), (r - 0.003, h - 0.0005), (r - 0.0038, h - 0.004), (r - 0.004, 0.02), (0, 0.008)]
    ince = [(a[0] + (b[0] - a[0]) * t / 4, a[1] + (b[1] - a[1]) * t / 4) for a, b in zip(pr, pr[1:]) for t in range(4)] + [pr[-1]]
    doner("kupa", ince, V((x, y, z)), m)
    if ic:
        silindir("kahve", r - 0.0041, 0.001, V((x, y, z + h * 0.8)), mat_duz("kahve", ic, 0.1))
    c = bpy.data.curves.new("kulp", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u = "3D", 0.0048, 6, 16
    s = c.splines.new("NURBS")
    P = [(r - 0.004, h * 0.82), (r + 0.016, h * 0.86), (r + 0.028, h * 0.62), (r + 0.02, h * 0.3), (r - 0.004, h * 0.22)]
    s.points.add(len(P) - 1)
    for q, a in zip(s.points, P):
        q.co = (a[0], 0, a[1], 1)
    s.use_endpoint_u, s.order_u = True, 4
    c.materials.append(m)
    o = bpy.data.objects.new("kulp", c)
    o.location, o.rotation_euler.z = (x, y, z), don
    sc.collection.objects.link(o)


def defter(x, y, don=0.2, renk="#4a3527", kalem=True, z=0.0, w=0.15, d=0.21):
    """Kumaş ciltli kapalı defter, lastik bandı ve dolma kalem"""
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z")
    k = mat_duz("kapak", renk, 0.75)
    kutu("sayfa", (w - 0.005, d - 0.005, 0.011), M @ V((0, 0, 0.0072)), don, mat_duz("sayfa", "#ece3d0", 0.9), 0.0003)
    for h in (0.001, 0.0134):
        kutu("kapak", (w, d, 0.002), M @ V((0, 0, h)), don, k, 0.0009)
    kutu("sirt", (0.003, d, 0.0144), M @ V((-w / 2 + 0.001, 0, 0.0072)), don, k, 0.0012)
    kutu("lastik", (0.005, d + 0.001, 0.0148), M @ V((w * 0.36, 0, 0.0074)), don, mat_duz("lastik", "#1f1a17", 0.8), 0.0003)
    if kalem:
        dolma(M @ V((-0.03, -0.055, 0.0193)), M @ V((0.022, 0.07, 0.0193)))


def dolma(a, b, renk="#17181b"):
    y = (b - a).normalized()
    m, g = mat_duz("dolma", renk, 0.18, **{"Coat Weight": 0.5}), mat_metal("altin", "#c9a35a", 0.25)
    cubuk("govde", a, a + (b - a) * 0.52, 0.0045, m, 32)
    cubuk("kapak", a + (b - a) * 0.525, b, 0.0050, m, 32)
    cubuk("halka", a + (b - a) * 0.52, a + (b - a) * 0.54, 0.0052, g, 32)
    cubuk("klips", a + (b - a) * 0.62 + V((0, 0, 0.0053)), a + (b - a) * 0.95 + V((0, 0, 0.0053)), 0.0011, g, 10)
    return y


def tablo(x, y, z, w=0.3, h=0.38, tur=0, renkler=("#c9714d", "#e3c79a", "#41584b")):
    (DS if tur else MS).tablo(x, y, z, w, h, renkler)


def cerceve(x, y, w=0.16, h=0.21, don=0.0, renkler=("#c9714d", "#e3c79a", "#41584b"), tur="orta", z=0.0, egim=9):
    """Yüzeyde duran, geriye yaslı ahşap çerçeve; içinde soyut baskı"""
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Rotation(math.radians(-egim), 4, "X")
    ah, c = masa_mat(tur), 0.012
    for b, k in (((w, 0.016, c), (0, 0, c / 2)), ((w, 0.016, c), (0, 0, h - c / 2)), ((c, 0.016, h - 2 * c), (-w / 2 + c / 2, 0, h / 2)), ((c, 0.016, h - 2 * c), (w / 2 - c / 2, 0, h / 2))):
        kutu("cita", b, V((0, 0, 0)), 0, ah, 0.0015).matrix_world = M @ Matrix.Translation(k)
    kutu("paspartu", (w - c, 0.004, h - c), V((0, 0, 0)), 0, mat_duz("paspartu", "#e9e2d2", 0.9), 0).matrix_world = M @ Matrix.Translation((0, 0.002, h / 2))
    for i, (dx, dz, r) in enumerate(((-0.12, 0.1, 0.2), (0.12, -0.04, 0.24), (-0.08, -0.2, 0.15))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r * w, depth=0.0006)
        o = bpy.context.active_object
        o.data.materials.append(mat_duz("form", renkler[i], 0.9))
        o.matrix_world = M @ Matrix.Translation((dx * w, -0.0006 - i * 0.0005, h / 2 + dz * h)) @ Matrix.Rotation(math.pi / 2, 4, "X")


def bitki(x, y, boy=0.22, tur="sapli", saksi="#c9b9a0", z=0.0, r=0.06, tohum=3):
    """Seramik saksıda gerçekçi yapraklı bitki"""
    h = r * 1.75
    pr = [(0, 0), (r * 0.7, 0), (r * 0.76, 0.003), (r * 0.98, h * 0.7), (r, h), (r * 0.95, h + 0.001), (r * 0.91, h * 0.95), (r * 0.88, h * 0.8), (0, h * 0.78)]
    ince = [(a[0] + (b[0] - a[0]) * t / 6, a[1] + (b[1] - a[1]) * t / 6) for a, b in zip(pr, pr[1:]) for t in range(6)] + [pr[-1]]
    doner("saksi", ince, V((x, y, z)), mat_duz("saksiS", saksi, 0.6))
    toprak(x, y, z + h * 0.84, r * 0.9)
    b = yesillik(tur, boy, tohum)
    b.location = (x, y, z + h * 0.84)


def toprak(x, y, z, r, tane=True):
    silindir("toprak", r, 0.002, V((x, y, z - 0.002)), SK.mat_toprak())
    if tane:
        q = random.Random(5)
        v, f, mi = [], [], []
        for i in range(int(2000 * (r / 0.06) ** 2)):
            a, d, s = q.uniform(0, math.tau), math.sqrt(q.random()) * r * 0.98, q.uniform(0.0006, 0.0021)
            c = V((x + d * math.cos(a), y + d * math.sin(a), z + s * 0.2 + 0.0025 * (1 - (d / r) ** 2)))
            n = len(v)
            v += [tuple(c + V(e) * s * q.uniform(0.6, 1.25)) for e in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
            for t in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)):
                f.append(tuple(n + k for k in t))
                mi.append(3 if i % 41 == 0 else i % 3)
        me = bpy.data.meshes.new("tane")
        me.from_pydata(v, [], f)
        for c in ("#2a1a12", "#3d2a1e", "#1c110b", "#b9b2a4"):
            me.materials.append(mat_duz("tane", c, 0.95))
        me.polygons.foreach_set("material_index", mi)
        sc.collection.objects.link(bpy.data.objects.new("tane", me))


def yesillik(tur, boy, tohum=3):
    return {"sapli": lambda: SK.sapli_bitki(tohum, boy, 36, 0.025 * boy / 0.2, 0.02), "pilea": lambda: SK.para_bitkisi(tohum, boy, 46, 0.021 * boy / 0.17),
            "feslegen": lambda: SK.feslegen(tohum, boy, 15), "pasa": lambda: SK.pasa_kilici(tohum, boy, 16), "zamia": lambda: SK.dalli(tohum, boy, 9)}[tur]()


def dallar(agiz, boy=0.3, n=7, r=0.012, tohum=2, renk=("#5d7362", "#6f8570", "#4b6152"), acil=1.0, yap=1.0):
    """Vazoya konan okaliptüs dalları; agiz: ağız ortası, r: ağız yarıçapı"""
    q = random.Random(tohum)
    ym = [mat_duz(f"yaprak{i}", c, 0.6, **{"Subsurface Weight": 0.1}) for i, c in enumerate(renk)]
    sm = mat_duz("sap", "#5a4632", 0.8)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1, location=(0, 0, -50))
    ornek = bpy.context.active_object
    for pg in ornek.data.polygons:
        pg.use_smooth = True
    for d in range(n):
        az, eg = math.tau * (d + q.uniform(-0.3, 0.3)) / n, q.uniform(0.12, 0.5) * acil
        b = q.uniform(0.7, 1.1) * boy
        yn = V((math.cos(az), math.sin(az), 0))
        P = [agiz + yn * (r * 0.6 * (t + 0.35)) + yn * (eg * b * t * t * 1.4) + V((0, 0, -0.03 + (b + 0.03) * t * (1 - 0.18 * t * eg))) for t in (i / 14 for i in range(15))]
        for a, c in zip(P, P[1:]):
            cubuk("dal", a, c, 0.0011, sm, 8)
        for i in range(3, 15):
            for s in (-1, 1):
                rr = q.uniform(0.012, 0.018) * (1.15 - 0.5 * i / 14) * yap
                y = V((math.cos(az + s * 1.4 + q.uniform(-0.4, 0.4)), math.sin(az + s * 1.4), q.uniform(0.1, 0.7))).normalized()
                M = Matrix.Translation(P[i] + y * rr * 1.1) @ (y.to_track_quat("Y", "Z").to_matrix().to_4x4() @ Matrix.Rotation(q.uniform(-0.6, 0.6), 4, "Y")) @ Matrix.Diagonal((rr, rr * 1.12, 0.0006, 1))
                me = ornek.data if not ornek.data.materials else ornek.data
                o = bpy.data.objects.new("yaprak", me)
                sc.collection.objects.link(o)
                o.matrix_world = M
                if not me.materials:
                    me.materials.append(ym[0])
                o.material_slots[0].link = "OBJECT"
                o.material_slots[0].material = ym[(i + d) % 3]


def laleler(agiz, n=7, boy=0.3, r=0.012, renk=("#c8443c", "#d9774f", "#e8b9a5"), tohum=4, yaprak=True):
    """Vazoda laleler: yay çizen sap, altı taç yapraklı baş, uzun yapraklar"""
    q = random.Random(tohum)
    sapM = mat_duz("sapL", "#6d8f4c", 0.5, **{"Subsurface Weight": 0.1})
    for d in range(n):
        az, e = math.tau * (d + q.uniform(-0.25, 0.25)) / n, q.uniform(0.1, 0.62) if d else 0.05
        b = boy * q.uniform(0.82, 1.1)
        yn = V((math.cos(az), math.sin(az), 0))
        P = [agiz + yn * r * 0.5 + yn * (math.sin(e) * b * t ** 1.7) + V((0, 0, -0.04 + (b + 0.04) * t * (1 - 0.25 * e * t))) for t in (i / 16 for i in range(17))]
        kurdele_ip(P, 0.0024).data.materials[0] = sapM
        y = (P[-1] - P[-3]).normalized()
        M = Matrix.Translation(P[-1]) @ y.to_track_quat("Z", "Y").to_matrix().to_4x4()
        c = mat_duz(f"lale{d % 3}", renk[d % len(renk)], 0.5, **{"Subsurface Weight": 0.25, "Sheen Weight": 0.2})
        s = q.uniform(0.9, 1.1)
        for k in range(6):
            ic = 0.9 if k % 2 else 1.0

            def f(u, v, k=k, ic=ic, s=s):
                a = (u - 0.5) * 1.5 * math.sin(math.pi * min(1, 0.18 + v * 0.8)) ** 0.7 + k * math.pi / 3
                R = 0.0185 * s * ic * math.sin(math.pi * (0.06 + 0.72 * v)) ** 0.75
                return M @ V((R * math.cos(a), R * math.sin(a), 0.05 * s * v - 0.002 + 0.004 * math.cos((u - 0.5) * math.pi) * v))
            yuzey("tac", 10, 14, f, c)
        if yaprak and d % 2 == 0:
            D = SK.Demet(tohum + d)
            D.yaprak(SK.yay(agiz + yn * r * 0.4 - V((0, 0, 0.03)), az + 0.5, 0.15, 0.95, boy * 0.85, 18), (V((0, 0, 1)) - yn * 0.6).normalized(), SK.oval(0.015), 0.6, 0.06)
            D.bitir("laleY", SK.mat_yaprak("yaprakL", "#3f6b35", "#7fa45a", yan=0.01, puruz=0.42), sapM)


def pampas(agiz, n=5, boy=0.4, r=0.01, renk="#cdb48f", tohum=6):
    """Kuru pampas otu: ince sap, tüylü başak"""
    q = random.Random(tohum)
    m = mat_duz("pampas", renk, 0.95, **{"Sheen Weight": 0.5})
    sap = mat_duz("sapP", "#a88a5c", 0.8)
    v, f = [], []
    for d in range(n):
        az, e = math.tau * d / n + q.uniform(-0.3, 0.3), q.uniform(0.08, 0.4)
        yn, b = V((math.cos(az), math.sin(az), 0)), boy * q.uniform(0.8, 1.1)
        P = [agiz + yn * r * 0.5 + yn * (e * b * t * t) + V((0, 0, -0.05 + (b + 0.05) * t * (1 - 0.12 * t * e))) for t in (i / 24 for i in range(25))]
        kurdele_ip(P[:16], 0.0012, "#a88a5c")
        for i in range(1500):
            t = 0.5 + 0.5 * q.random()
            k = min(23, int(t * 24))
            a = P[k].lerp(P[k + 1], t * 24 - k) if k < 24 else P[24]
            y = (P[k + 1] - P[k]).normalized()
            g = math.sin(math.pi * min(1, (t - 0.5) * 2 * 0.86 + 0.12)) ** 0.8
            w = q.uniform(0, math.tau)
            yan = (y.orthogonal().normalized() @ Matrix.Identity(3))
            yan = Matrix.Rotation(w, 3, y) @ yan
            u = (y * 1.0 + yan * q.uniform(0.35, 0.95)).normalized()
            L = 0.034 * g * q.uniform(0.6, 1.2)
            c = u.cross(y).normalized() * 0.00035
            j = len(v)
            o1, o2 = a + u * L * 0.55, a + u * L - V((0, 0, L * 0.28))
            v += [tuple(a - c), tuple(a + c), tuple(o1 + c), tuple(o1 - c), tuple(o2)]
            f += [(j, j + 1, j + 2, j + 3), (j + 3, j + 2, j + 4)]
    me = bpy.data.meshes.new("pampas")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    sc.collection.objects.link(bpy.data.objects.new("pampas", me))


def yigin(R_z, rler, tohum=1, taban=0.0, adim=500):
    """Kaba bırakılan küreler: R_z(z) kabın iç yarıçapı. Döner: merkezler (yerçekimi + itme gevşetmesi)"""
    q = random.Random(tohum)
    P = np.array([(q.uniform(-1, 1) * 0.4 * R_z(taban + r), q.uniform(-1, 1) * 0.4 * R_z(taban + r), taban + r + 0.02 + 0.6 * r * i) for i, r in enumerate(rler)])
    r = np.array(rler)
    for k in range(adim):
        P[:, 2] -= 0.0012 if k < adim * 0.8 else 0.0002
        for _ in range(3):
            for i in range(len(P)):
                d = P[i] - P
                u = np.linalg.norm(d, axis=1)
                u[i] = 1
                g = (r[i] + r) - u
                g[i] = 0
                for j in np.nonzero(g > 0)[0]:
                    n = d[j] / max(u[j], 1e-6)
                    P[i] += n * g[j] * 0.5
                    P[j] -= n * g[j] * 0.5
            for i in range(len(P)):
                P[i, 2] = max(P[i, 2], taban + r[i])
                h = math.hypot(P[i, 0], P[i, 1])
                izin = R_z(P[i, 2]) - r[i] * 1.02
                if h > izin:
                    if izin <= 0:
                        P[i, 2] += 0.0015
                        izin = 0.001
                    P[i, :2] *= izin / h
                    P[i, 2] += (h - izin) * 0.25
    return [V(p) for p in P]


def elma(c, r=0.036, renk="#b3271e", don=0.0, yesil=False):
    m = mat_duz("elma", "#8ea63a" if yesil else renk, 0.3, **{"Coat Weight": 0.25, "Subsurface Weight": 0.08})
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    es = nt.nodes.new("ShaderNodeMapping")
    es.inputs["Scale"].default_value = (90, 90, 12)
    n = SK.dugum(nt, "ShaderNodeTexNoise", Scale=1.0, Detail=5.0)
    r_ = nt.nodes.new("ShaderNodeValToRGB")
    r_.color_ramp.elements[0].position, r_.color_ramp.elements[0].color = 0.42, rgb("#8ea63a" if yesil else renk)
    r_.color_ramp.elements[1].position, r_.color_ramp.elements[1].color = 0.8, rgb("#c3c063" if yesil else "#d98a3a")
    nt.links.new(tc.outputs["Object"], es.inputs[0])
    nt.links.new(es.outputs[0], n.inputs["Vector"])
    nt.links.new(n.outputs["Fac"], r_.inputs["Fac"])
    nt.links.new(r_.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    M = Matrix.Translation(c) @ Euler((0.35 * math.sin(don * 3), 0.35 * math.cos(don * 2), don)).to_matrix().to_4x4()

    def f(u, v):
        t = math.pi * v
        g = r * (1.04 - 0.05 * math.cos(t)) * (1 + 0.02 * math.cos(5 * math.tau * u) * (0.5 + 0.5 * math.cos(t) ** 2 * (1 if v < 0.5 else 0.6)))
        x = g * math.sin(t) ** 0.92
        z = r * 0.96 * math.cos(t) - 0.20 * r * math.exp(-(x / (0.30 * r)) ** 2) * math.copysign(1, math.cos(t))
        return V((x * math.cos(math.tau * u), x * math.sin(math.tau * u), z))
    o = yuzey("elma", 48, 36, f, m, True)
    o.matrix_world = M
    cubuk("sapE", M @ V((0, 0, r * 0.74)), M @ V((r * 0.12, 0, r * 1.2)), 0.0011, mat_duz("sapE", "#4a3220", 0.8), 8)


def limon(c, r=0.026, don=0.0, renk="#dfae22", uz=1.16, uc=0.30):
    """Turunçgil: gözenekli kabuk; uz: boy oranı, uc: limonun çıkık ucu (portakalda 0)"""
    m = mat_duz("limon", renk, 0.42, **{"Subsurface Weight": 0.1, "Coat Weight": 0.12})
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    v = SK.dugum(nt, "ShaderNodeTexVoronoi", Scale=520.0)
    nt.links.new(tc.outputs["Object"], v.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.55, 0.0007
    nt.links.new(v.outputs["Distance"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    yon = Euler((don * 1.7, 0.5 * math.sin(don * 2.3), don)).to_matrix()

    def f(u, v):
        t = math.pi * v
        g, h = math.sin(t), math.cos(t)
        k = 1 + 0.035 * noise.noise(V((g * math.cos(math.tau * u) * 1.6, g * math.sin(math.tau * u) * 1.6, h * 1.6 + don)))
        rr = r * k * g ** (1.12 if uc else 1.0)
        x = r * uz * h * (1 if uc else 0.94) + r * uc * math.copysign(max(0, abs(h) - 0.90) / 0.10, h) ** 1 * (1 if h > 0 else 0.6)
        return V((x, rr * math.cos(math.tau * u), rr * math.sin(math.tau * u)))
    o = yuzey("limon", 48, 60, f, m, True)
    o.matrix_world = Matrix.Translation(c) @ yon.to_4x4()
    e = yon @ V((-(r * uz * (1 if uc else 0.94) + r * uc * 0.6), 0, 0))
    silindir("cicek", r * 0.075, 0.0012, V((0, 0, 0)), mat_duz("cicek", "#6d7a3a", 0.8), kose=10).matrix_world = Matrix.Translation(V(c) + e * 0.995) @ e.to_track_quat("Z", "Y").to_matrix().to_4x4()


def portakal(c, r=0.034, don=0.0):
    limon(c, r, don, "#d8701a", 1.0, 0.0)


def anahtar(x, y, don=0.0, z=0.0, renk="#c3a25c", olc=1.0):
    """Düz kapı anahtarı: delikli baş, dişli gövde"""
    m = mat_metal("anahtar", renk, 0.28)
    P = [(-0.012 + 0.0115 * math.cos(a), 0.0125 * math.sin(a)) for a in (math.radians(22 + 316 * i / 32) for i in range(33))]
    dis = [(0.004, -0.0042), (0.012, -0.0042), (0.014, -0.0022), (0.0165, -0.004), (0.019, -0.0016), (0.0215, -0.0035), (0.024, -0.002), (0.0265, -0.0036), (0.029, -0.001), (0.032, 0.001), (0.030, 0.0042), (0.004, 0.0042)]
    P = P + dis
    me = bpy.data.meshes.new("anahtar")
    n = len(P)
    q = [(-0.018 + 0.0032 * math.cos(math.tau * i / 16), 0.0032 * math.sin(math.tau * i / 16)) for i in range(16)]
    import bmesh
    bm = bmesh.new()
    dis_ = [bm.verts.new((a * olc, b * olc, 0)) for a, b in P]
    ic_ = [bm.verts.new((a * olc, b * olc, 0)) for a, b in q]
    kn = [bm.edges.new((dis_[i], dis_[(i + 1) % n])) for i in range(n)] + [bm.edges.new((ic_[i], ic_[(i + 1) % 16])) for i in range(16)]
    bmesh.ops.triangle_fill(bm, use_beauty=True, edges=kn)
    yz = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bmesh.ops.translate(bm, vec=(0, 0, 0.0021 * olc), verts=[k for k in yz["geom"] if isinstance(k, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new("anahtar", me)
    sc.collection.objects.link(o)
    b = o.modifiers.new("pah", "BEVEL")
    b.width, b.segments, b.limit_method = 0.0003, 2, "ANGLE"
    o.location, o.rotation_euler.z = (x, y, z), don
    return o


def halka(x, y, z, R=0.012, r=0.0009, renk="#c9ccd1", rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=12, location=(x, y, z), rotation=rot)
    o = bpy.context.active_object
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.materials.append(mat_metal("halka", renk, 0.22))
    return o


def gozluk(x, y, don=2.6, z=0.0):
    LT.gozluk(V((x, y, z)), don)


def mum(x, y, h=0.07, r=0.028, z=0.0, yanan=True):
    AL.mum(V((x, y, z)), h, r, yanan)


def isik_zinciri(P, n=26, guc=26, r=0.0028):
    """İnce telli LED zinciri; P: yol noktaları"""
    m, t = mat_isik("led", "#ffbf73", guc), mat_metal("tel", "#b98d45", 0.35)
    for a, b in zip(P, P[1:]):
        cubuk("tel", V(a), V(b), 0.0004, t, 6)
    L = [0]
    for a, b in zip(P, P[1:]):
        L.append(L[-1] + (V(b) - V(a)).length)
    k = Y.kure_agi("led", r, m, 12)
    for i in range(n):
        s = L[-1] * (i + 0.5) / n
        j = next(j for j in range(len(P) - 1) if L[j + 1] >= s)
        kopya("led", k, Matrix.Translation(V(P[j]).lerp(V(P[j + 1]), (s - L[j]) / max(1e-6, L[j + 1] - L[j]))))


def doldur(u, n=8, tohum=1, taban=0.004, r=None, tur=(0, 0, 1, 2)):
    """Kalemler kabın içinde: dibi tabanda, gövdesi ağzın iç kenarına dayalı"""
    q = random.Random(tohum)
    H = u.boy.z
    R = (r or u.ic_r(H * 0.93)) - 0.0042
    r0 = min(R, u.ic_r(H * 0.12) or R) - 0.004
    renk = [KALEM[i % len(KALEM)] for i in range(tohum, tohum + n)]
    for i in range(n):
        a = math.tau * (i + q.uniform(-0.25, 0.25)) / n
        dip = V((-0.6 * r0 * math.cos(a) * q.uniform(0.2, 1), -0.6 * r0 * math.sin(a) * q.uniform(0.2, 1), taban))
        ag_ = V((R * math.cos(a), R * math.sin(a), H * 0.93))
        d = (ag_ - dip).normalized()
        b = max(q.uniform(0.15, 0.176), H * q.uniform(1.2, 1.34))
        KL.kalem(u.R @ dip, u.R @ (dip + d * b), renk[i], q.choice(tur), b)


def telefon(x, y, don=0.0, z=0.0, ekranR=None):
    """Masada yatan markasız telefon"""
    o = kutu("telefon", (0.0735, 0.152, 0.0082), V((x, y, z + 0.0041)), don, mat_duz("telefon", "#17181c", 0.25, Metallic=0.35), 0.0034)
    o.modifiers["pah"].segments = 6
    kutu("cam", (0.069, 0.147, 0.0004), V((x, y, z + 0.0083)), don, mat_duz("ekran", "#05070c", 0.06), 0)


def kurdele_ip(P, r=0.0009, renk="#b98d45", metal=False):
    c = bpy.data.curves.new("ip", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u = "3D", r, 4, 12
    s = c.splines.new("NURBS")
    s.points.add(len(P) - 1)
    for q, p in zip(s.points, P):
        q.co = (*p, 1)
    s.use_endpoint_u, s.order_u = True, min(4, len(P))
    c.materials.append(mat_metal("ip", renk, 0.4) if metal else mat_duz("ip", renk, 0.8))
    o = bpy.data.objects.new("ip", c)
    sc.collection.objects.link(o)
    return o


def isik_nokta(yer, guc, renk=(1.0, 0.76, 0.48), r=0.004):
    l = bpy.data.lights.new("nokta", "POINT")
    l.energy, l.shadow_soft_size, l.color = guc, r, renk
    o = bpy.data.objects.new("nokta", l)
    o.location = yer
    sc.collection.objects.link(o)
    return o


# ---------------------------------------------------------------- ÇİZİM AYARI
def ayar(boy=1100, ornek=112):
    sc.render.engine = "CYCLES"
    c = sc.cycles
    pr = bpy.context.preferences.addons["cycles"].preferences
    for t in ("OPTIX", "CUDA"):
        try:
            pr.compute_device_type = t
            pr.get_devices()
            for d in pr.devices:
                d.use = d.type == t
            if any(d.use for d in pr.devices):
                c.device = "GPU"
                break
        except Exception:
            pass
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = ornek, True, 0.02
    c.use_denoising, c.denoising_use_gpu, c.use_light_tree = True, True, True
    c.max_bounces, c.transparent_max_bounces, c.sample_clamp_indirect = 8, 12, 6
    sc.render.resolution_x = sc.render.resolution_y = boy
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 88


def katalog(dizinler, cikti):
    """Dökümlerin kendisi, düz zeminde küçük önizleme (sahne kurarken hangi dosyada ne var görmek için)"""
    for d in dizinler:
        temizle()
        u = Urun(d)
        kutu("z", (9, 9, 0.02), V((0, 0, -0.0101)), 0, mat_duz("z", "#b9b2a6", 0.9), 0)
        yat = u.boy.z < 0.45 * max(u.boy.x, u.boy.y)
        u.koy()
        if yat:
            cek(u, 0, 80, 85, 0.86, f=22)
        else:
            cek(u, 25, 18, 85, 0.8, f=22)
        isik(9, 6, 0.05, 0.5, olc=max(0.7, 3 * u.boy.length))
        ayar(256, 16)
        sc.render.filepath = os.path.join(cikti, d + ".jpg")
        bpy.ops.render.render(write_still=True)
        print("OLCU", d)
