# -*- coding: utf-8 -*-
"""Yılbaşı ürünlerinin ev sahneleri (bkz. ev_kareler.py)"""
from ev_ortak import *  # noqa: F401,F403
from ev_ortak import AL, LT, SK

ALTIN, KIRMIZI, YESIL, BEYAZ = "#c39a4a", "#a3161c", "#1f5230", "#efe9dc"
SUS = {"sicak": ("#a3161c", "#c89a3c", "#e9e2d2"), "kis": ("#e9e2d2", "#9fb4c8", "#c9ccd1"), "bakir": ("#8a4b2f", "#c89a3c", "#e9e2d2")}


def ip(u, z=0.06, renk="#c9b48a", r=0.0005, geri=0.0, dx=0.0):
    """Askı deliğinden geçen ip; tepede z kadar yukarıda birleşir. Döner: birleşme noktası"""
    ust = u.dunya[u.dunya[:, 2] > u.mx.z - 0.0012]
    x, y = float(ust[:, 0].mean()), float((ust[:, 1].min() + ust[:, 1].max()) / 2)
    d, t = V((x, y, u.mx.z - 0.0042)), V((x + dx, y + geri, u.mx.z + z))
    for s in (-1, 1):
        kurdele_ip([d, d + V((s * 0.0006, -0.0045 * s, 0.002)), d + V((s * 0.0014, -0.003 * s, 0.012)), d.lerp(t, 0.6) + V((s * 0.0012, 0, 0)), t], r, renk)
    return t


def dal_uzat(uc, n=7, tohum=1, yon=(0, -1, 0), boy=1.0, yay=0.35):
    """Ağaçtan kameraya uzanan dal öbeği; ucu `uc` noktasında, ağırlıkla sarkar"""
    q = random.Random(tohum)
    d = yeni_dallar()
    y = V(yon).normalized()
    R0 = y.to_track_quat("X", "Z").to_matrix().to_4x4()
    for i in range(n):
        k = 0 if i == 0 else 1
        M = Matrix.Translation(V(uc) - y * (0.12 * boy + 0.05 * k * q.random()) + V((q.uniform(-0.05, 0.05) * k, 0, q.uniform(-0.004, 0.03) * k))) @ R0 @ Matrix.Rotation(q.uniform(-yay, yay) * k, 4, "Z") @ Matrix.Rotation(q.uniform(-0.12, 0.1) * k, 4, "Y") @ Matrix.Rotation(q.uniform(-1, 1), 4, "X") @ Matrix.Scale(boy * q.uniform(0.85, 1.1), 4)
        kopya("dal", d[i % 2], M)


def agacta(u, sus="sicak", yaw=8, egim=3, dol=0.6, tohum=1, don=6, kay=(0.0, -0.12), lens=85, f=4.0, isikR=0.0036):
    """Süs, ışıklı çamın dalında asılı"""
    u.koy(0, 0, 0, don, "dik", capa="alt")
    t = ip(u, 0.045)
    agac(V((0.05, 0.60, u.mx.z - 0.98)), 2.05, 0.72, 42, isikR * 1.15, SUS[sus])
    for i in range(10):  # yakın dallardaki ampuller
        a = V((0.055 * (i - 4.5) + 0.02 * math.sin(i * 7), 0.10 + 0.05 * abs(math.sin(i * 3)), u.mn.z + 0.13 * math.sin(i * 2.4) + 0.04))
        kure_yap(isikR, mat_isik("ampul2", "#ffb765", 42)).location = a
    dal_uzat(t + V((0.0, -0.035, 0.004)), 8, tohum)
    dal_uzat(t + V((0.10, 0.03, 0.02)), 5, tohum + 1, (0.5, -1, 0.05))
    dal_uzat(t + V((-0.12, 0.06, 0.0)), 5, tohum + 2, (-0.6, -1, -0.1))
    dal_uzat(t + V((-0.07, 0.10, -0.12)), 5, tohum + 3, (-0.4, -1, -0.1))
    dal_uzat(t + V((0.10, 0.10, -0.13)), 5, tohum + 4, (0.3, -1, -0.1))
    cek(u, yaw, egim, lens, dol, kay, f)
    isik_alan("ana", V((-0.8, -0.95, 0.6)), V((0, 0, 0.05)), 0.5, 12, (1.0, 0.9, 0.76))
    isik_alan("agacIsik", V((-0.5, -0.3, 0.9)), V((0.1, 0.4, 0)), 0.5, 13, (1.0, 0.86, 0.66))
    isik_alan("dolgu", V((0.9, -0.8, 0.2)), V((0, 0, 0.05)), 0.8, 2.6, SERIN)
    isik_alan("kontur", V((0.45, 0.2, 0.55)), V((0, 0, 0.05)), 0.2, 3.0, SICAK)
    dunya_isigi(0.26, 0.6)


def yb_oda(renk=(0.20, 0.165, 0.135, 1), x=0.55, y=1.75, sus="sicak", hed=True):
    """Arkada uzakta ışıklı çam ve hediyeler"""
    duvar(renk, y + 0.7)
    agac(V((x, y, -0.62)), 1.9, 0.62, 30, 0.0052, SUS[sus])
    if hed:
        for i, (dx, b, c) in enumerate(((-0.62, (0.26, 0.22, 0.2), ("#a3161c", "#d8b56a")), (-0.95, (0.2, 0.2, 0.3), ("#e6ddc9", "#1f5230")))):
            hediye(V((x + dx, y - 0.25, -0.62)), b, 0.3 * (1 if i else -1), *c)
    kutu("zemin", (8, 6, 0.02), V((0, 1.5, -0.63)), 0, mat_ahsap("zemin", *AHSAP["orta"], 0.0, derz=0.12), 0)


def yb_isik(ana=13, dolgu=3.2, orta=0.05, olc=0.8, dunya=0.14, sag=False):
    isik(ana, dolgu, orta, dunya, sag, olc, (1.0, 0.89, 0.74), 0.4)


def kozalak(x, y, z=0.0, h=0.055, don=0.0, egim=1.2, uc="#c9b79c"):
    """Çam kozalağı: altın açıyla dizilen pullar"""
    m, m2 = mat_duz("kozalak", "#5a3a24", 0.75), mat_duz("kozalakUc", uc, 0.8)
    v, f, mi = [], [], []
    for i in range(72):
        t = i / 72
        a, r = i * 2.39996, h * 0.40 * math.sin(math.pi * min(1, 0.16 + t * 0.80)) ** 0.75
        c = V((0, 0, h * (0.06 + 0.9 * t)))
        yn, s = V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0))
        yu = 0.05 + 0.75 * t
        P = lambda d, k, w: c + yn * r * d + V((0, 0, r * d * yu + h * k)) + s * w * h * (0.115 - 0.05 * t)
        n = len(v)
        v += [tuple(q) for q in (P(0.15, 0, -0.35), P(0.15, 0, 0.35), P(0.8, -0.012, -1), P(0.8, -0.012, 1), P(1.02, 0.012, -0.55), P(1.02, 0.012, 0.55), P(0.8, 0.035, -0.75), P(0.8, 0.035, 0.75), P(0.15, 0.03, 0), P(1.1, 0.03, 0))]
        f += [(n, n + 2, n + 3, n + 1), (n + 2, n + 4, n + 5, n + 3), (n + 4, n + 9, n + 5), (n + 6, n + 7, n + 5, n + 4), (n + 4, n + 5, n + 9), (n + 2, n + 6, n + 4), (n + 3, n + 5, n + 7), (n + 6, n + 8, n + 7), (n, n + 8, n + 6, n + 2), (n + 1, n + 3, n + 7, n + 8)]
        mi += [0, 0, 1, 1, 1, 0, 0, 0, 0, 0]
    me = bpy.data.meshes.new("kozalak")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    me.materials.append(m2)
    me.polygons.foreach_set("material_index", mi)
    o = bpy.data.objects.new("kozalak", me)
    sc.collection.objects.link(o)
    o.matrix_world = Matrix.Translation((x, y, z + h * 0.34)) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Rotation(egim, 4, "Y") @ Matrix.Translation((0, 0, -h / 2))


def cam_top(x, y, r=0.03, renk="#a3161c", z=0.0, mat_=False):
    m = mat_duz(f"cam{renk}", renk, 0.42 if mat_ else 0.12, Metallic=0.5)
    m.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.2 if mat_ else 0.7
    k = kure_yap(r, m)
    k.location = (x, y, z + r)
    silindir("kapakcik", r * 0.2, r * 0.22, V((0, 0, 0)), mat_metal("altin", "#c9a35a", 0.3)).matrix_world = Matrix.Translation((x, y, z + r)) @ Matrix.Rotation(1.1, 4, "X") @ Matrix.Rotation(0.5, 4, "Y") @ Matrix.Translation((0, 0, r * 1.05))


def kure_yap(r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r)
    o = bpy.context.active_object
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.materials.append(m)
    return o


def paket(x, y, boyut=(0.16, 0.12, 0.07), don=0.2, renk="#b48a5f", ip_="#e9dfc8", z=0.0, kurdele=None):
    """Kraft kâğıtlı paket, pamuk ip ya da kumaş kurdele"""
    w, d, h = boyut
    kg = mat_kumas("kraft", renk, 900, 0.12, 0.0)
    kutu("paket", (w, d, h), V((x, y, z + h / 2)), don, kg, 0.0015)
    R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z")
    e = 0.0007
    if kurdele:
        k = mat_duz("kurdele", kurdele, 0.35, **{"Sheen Weight": 0.6})
        g = 0.016
        kutu("kur", (g, d + 0.0012, h + 0.0012), V((x, y, z + h / 2)), don, k, 0.0003)
        kutu("kur", (w + 0.0012, g, h + 0.0012), V((x, y, z + h / 2)), don, k, 0.0003)
        fiyonk(R @ V((0, 0, h + 0.0008)), don, k, g)
        return
    for s in (-0.0016, 0.0016):
        kurdele_ip([R @ V(p) for p in ((s, -d / 2 - e, 0), (s, -d / 2 - e, h), (s, -d / 2 - e, h + e), (s, 0, h + e), (s, d / 2 + e, h + e), (s, d / 2 + e, h), (s, d / 2 + e, 0))], 0.0011, ip_)
        kurdele_ip([R @ V(p) for p in ((-w / 2 - e, s, 0), (-w / 2 - e, s, h), (-w / 2 - e, s, h + e), (0, s, h + e), (w / 2 + e, s, h + e), (w / 2 + e, s, h), (w / 2 + e, s, 0))], 0.0011, ip_)


def fiyonk(c, don, m, g=0.016, olc=1.0):
    """Kumaş fiyonk: iki halka, iki uç, düğüm"""
    R = Matrix.Translation(c) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Scale(olc, 4)
    for s in (-1, 1):
        def halka_(u, v, s=s):
            a = math.tau * v
            r = 0.026
            w, k = (u - 0.5) * g * (0.45 + 0.75 * math.sin(a / 2)), 0.012 * math.sin(a) + 0.006 * math.sin(a / 2)
            return R @ V((s * (0.004 + r * (1 - math.cos(a)) * 0.95), w * 0.72 - k * 0.7 + 0.002 * s, 0.006 + k * 0.72 + w * 0.7 * math.sin(a / 2)))
        yuzey("fiyonk", 8, 40, halka_, m).modifiers.new("k", "SOLIDIFY").thickness = 0.0005

        def uc(u, v, s=s):
            return R @ V((s * (0.004 + 0.045 * v), -0.03 * v * (1.2 if s > 0 else 0.7) + (u - 0.5) * g * (0.4 + 0.6 * v), 0.006 * (1 - v) ** 2 + 0.0035 * math.sin(v * 7 + s) * v + 0.002))
        yuzey("fiyonkUc", 8, 24, uc, m).modifiers.new("k", "SOLIDIFY").thickness = 0.0005
    d = kutu("dugum", (0.01 * olc, g * 0.7 * olc, 0.01 * olc), R @ V((0, 0, 0.006)), don, m, 0.004 * olc)
    d.modifiers["pah"].segments = 5


def yaslan(u, x, y, egim=16, don=0.0, z=0.0):
    return u.koy(x, y, z, don, "dik", egim, capa="alt")


# ---------------------------------------------------------------- İSİMLİ YILBAŞI SÜSÜ
@kare("isimli-yilbasi-susu")
def _():
    masa("ceviz", 0.4)
    yb_oda()
    u = yaslan(Urun("isimli-yilbasi-susu-5"), 0, 0, 14, 6)
    paket(0.012, 0.072, (0.13, 0.085, 0.082), 0.1, "#b48a5f")
    paket(-0.13, 0.17, (0.12, 0.12, 0.13), -0.25, "#e6ddc9", kurdele="#8c1a1f")
    ip(u, 0.016, dx=0.018, geri=0.02)
    cek(u, 10, 12, 85, 0.6, (0.06, 0.02), 5)
    dal_susu(V((0.12, 0.05, 0)), 7, 0.07, 0.05, yeni_dallar())
    dal_susu(V((-0.12, 0.03, 0)), 5, 0.05, 0.03, yeni_dallar())
    p = ekran(0.16, 0.86)
    cam_top(p.x, p.y, 0.02, "#a3161c")
    p = ekran(0.86, 0.84)
    kozalak(p.x, p.y, 0, 0.05, 0.6)
    yb_isik()


@kare("isimli-yilbasi-susu-2")
def _():
    agacta(Urun("isimli-yilbasi-susu-2"), "kis", 10, 2, 0.6, 3, 4)


@kare("isimli-yilbasi-susu-3")
def _():
    masa("mese", 0.45)
    pencere_onu(0.6, tur="mese", x=-0.1, kis=True)
    u = yaslan(Urun("isimli-yilbasi-susu-3"), 0, 0, 14, -4)
    paket(0.0, 0.074, (0.15, 0.09, 0.06), -0.06, "#e6ddc9", kurdele="#a3161c")
    ip(u, 0.014, dx=-0.02, geri=0.02)
    cek(u, -10, 12, 85, 0.6, (-0.04, 0.02), 5)
    dal_susu(V((-0.12, 0.06, 0)), 8, 0.06, 0.05, yeni_dallar())
    mum(0.13, 0.10, 0.09, 0.024)
    mum(0.18, 0.055, 0.055, 0.024)
    p = ekran(0.14, 0.86)
    kozalak(p.x, p.y, 0, 0.045, 2.2)
    pencere_isigi(0.8, 0.9)


@kare("isimli-yilbasi-susu-4")
def _():
    masa("koyu", 0.5)
    yb_oda((0.24, 0.20, 0.17, 1), -0.5)
    b = (0.17, 0.12, 0.05)
    paket(0, 0.0, b, 0.12, "#e6ddc9", ip_="#a3161c")
    u = Urun("isimli-yilbasi-susu-4")
    u.koy(0.0, -0.002, b[2] + 0.0035, 18, "yat", R=Matrix.Rotation(math.radians(5), 3, "X"))
    ip_n = u.yer(0, u.boy.y / 2 - 0.004, 0.002)
    kurdele_ip([ip_n, ip_n + V((0.004, 0.012, 0.006)), V((-0.02, 0.05, b[2] + 0.002)), V((-0.028, 0.058, b[2] + 0.0015))], 0.0007, "#a3161c")
    cek(u, 14, 42, 85, 0.56, (0.02, 0.02), 6)
    dal_susu(V((0.13, 0.08, 0)), 8, 0.07, 0.06, yeni_dallar())
    dal_susu(V((-0.15, 0.02, 0)), 6, 0.05, 0.05, yeni_dallar())
    p = ekran(0.12, 0.88)
    cam_top(p.x, p.y, 0.021, "#c89a3c")
    yb_isik(12, 3, 0.05, 0.75)


@kare("isimli-yilbasi-susu-5")
def _():
    agacta(Urun("isimli-yilbasi-susu-5"), "bakir", -8, 4, 0.6, 7, -5)


@kare("isimli-yilbasi-susu-6")
def _():
    agacta(Urun("isimli-yilbasi-susu-6"), "sicak", 12, 0, 0.58, 11, 8)


# ---------------------------------------------------------------- KAR TANESİ SÜSÜ
@kare("kar-tanesi-susu")
def _():
    ortu("#b9ab92", 0.5)
    yb_oda((0.22, 0.19, 0.16, 1), 0.5)
    u = Urun("kar-tanesi-susu-5")
    yaslan(u, 0, 0, 15, 8)
    paket(0.02, 0.071, (0.15, 0.10, 0.078), 0.14, "#7a2a26", kurdele="#d8b56a")
    ip(u, 0.006, "#c9a35a", dx=0.02, geri=0.012)
    cek(u, 10, 13, 85, 0.6, (-0.02, -0.02), 6)
    dal_susu(V((-0.14, 0.05, 0)), 8, 0.06, 0.06, yeni_dallar())
    p = ekran(0.86, 0.30)
    kupa(p.x, p.y, 0.6, "#d9cfbd", ic="#3a2014")
    p = ekran(0.85, 0.86)
    kozalak(p.x, p.y, 0, 0.045, 0.7)
    yb_isik(12, 3, 0.04, 0.75)


@kare("kar-tanesi-susu-2")
def _():
    agacta(Urun("kar-tanesi-susu-2"), "kis", -10, 2, 0.62, 5, -8)


@kare("kar-tanesi-susu-3")
def _():
    masa("koyu", 0.5)
    yb_oda((0.17, 0.19, 0.17, 1), -0.45, sus="bakir")
    paket(0, 0, (0.17, 0.13, 0.06), -0.12, "#b48a5f", kurdele=None, ip_="#e9dfc8")
    u = Urun("kar-tanesi-susu-3")
    u.koy(0.0, -0.004, 0.0655, -16, "yat", R=Matrix.Rotation(math.radians(6), 3, "X"))
    q = u.yer(0, u.boy.y / 2 - 0.003, 0.0015)
    kurdele_ip([q, q + V((0.002, 0.01, 0.004)), V((0.0, 0.052, 0.0625)), V((0.002, 0.06, 0.0618))], 0.0007, "#e9dfc8")
    cek(u, -14, 40, 85, 0.56, (0, 0.02), 6)
    dal_susu(V((-0.14, 0.05, 0)), 7, 0.05, 0.07, yeni_dallar())
    dal_susu(V((0.15, 0.0, 0)), 6, 0.05, 0.05, yeni_dallar())
    yb_isik(12, 3, 0.05, 0.75, sag=True)


@kare("kar-tanesi-susu-4")
def _():
    # Pencere önünde asılı
    pencere_onu(0.6, tur="mese", kis=True)
    u = Urun("kar-tanesi-susu-4").koy(0, 0.05, 0.10, 8, "dik", capa="alt")
    t = ip(u, 0.24, "#e9dfc8", 0.0006)
    cek(u, 6, 3, 85, 0.56, (0.02, 0.04), 4.5)
    r = random.Random(3)
    for x in (-0.085, 0.09):
        o = V((x, 0.09, 0.115 if x < 0 else 0.15))
        cam_top(o.x, o.y, 0.017, "#c89a3c" if x > 0 else "#e9e2d2", o.z)
        kurdele_ip([o + V((0, 0, 0.034)), o + V((0, 0, 0.1)), o + V((0, 0, 0.3))], 0.0005, "#e9dfc8")
    dal_susu(V((0, 0.12, 0.0)), 16, 0.22, 0.03, yeni_dallar())
    mum(-0.13, 0.05, 0.05, 0.024)
    pencere_isigi(0.75, 1.25)


@kare("kar-tanesi-susu-5")
def _():
    agacta(Urun("kar-tanesi-susu-5"), "sicak", 6, 4, 0.6, 13, 10)


# ---------------------------------------------------------------- BURGULU AĞAÇ
def ic_isik(yer, guc, r=0.004, led=True):
    """Pilli LED mum alevi"""
    if led:
        kure_yap(r, mat_isik("led", "#ffb765", 18)).location = yer
    isik_nokta(V(yer) + V((0, 0, r * 2.2)), guc, (1.0, 0.72, 0.42), r)


def isik_gecir(u, ad, oran=0.3):
    """İnce duvarlı parça: içindeki ışığı dışarı sızdırır"""
    for a, o in u.p.items():
        if ad not in a:
            continue
        nt = o.data.materials[0].node_tree
        cikis = next(d for d in nt.nodes if d.type == "OUTPUT_MATERIAL")
        eski = cikis.inputs["Surface"].links[0].from_socket
        t, k = nt.nodes.new("ShaderNodeBsdfTranslucent"), nt.nodes.new("ShaderNodeMixShader")
        t.inputs["Color"].default_value = (1.0, 0.86, 0.68, 1)
        k.inputs["Fac"].default_value = oran
        nt.links.new(eski, k.inputs[1])
        nt.links.new(t.outputs[0], k.inputs[2])
        nt.links.new(k.outputs[0], cikis.inputs["Surface"])


@kare("burgulu-yilbasi-agaci")
def _():
    masa("ceviz", 0.5)
    yb_oda(x=0.62)
    u = Urun("burgulu-yilbasi-agaci-5").koy(don=12)
    cek(u, 6, 9, 85, 0.68, (-0.02, 0.0), 5)
    paket(-0.10, 0.11, (0.11, 0.09, 0.055), 0.3, "#b48a5f")
    paket(-0.095, 0.115, (0.075, 0.06, 0.04), 0.05, "#e6ddc9", z=0.055, kurdele="#a3161c")
    dal_susu(V((0.12, 0.07, 0)), 9, 0.07, 0.05, yeni_dallar())
    mum(0.115, 0.045, 0.06, 0.022)
    p = ekran(0.2, 0.92)
    cam_top(p.x, p.y, 0.016, "#a3161c")
    p = ekran(0.8, 0.93)
    kozalak(p.x, p.y, 0, 0.04, 0.4)
    yb_isik(14, 3.4, 0.09, 0.9)


@kare("burgulu-yilbasi-agaci-2")
def _():
    masa("koyu", 0.5)
    yb_oda((0.13, 0.11, 0.10, 1), -0.55, 1.5, "kis")
    u = Urun("burgulu-yilbasi-agaci-2").koy(don=0)
    isik_gecir(u, "agac")
    ic_isik(V((0, 0, 0.022)), 3.2)
    ic_isik(V((0, 0, 0.07)), 2.2, led=False)
    cek(u, -8, 8, 85, 0.68, (0.02, 0.0), 5)
    dal_susu(V((-0.12, 0.05, 0)), 8, 0.06, 0.06, yeni_dallar())
    zz = kitaplar(0.15, 0.12, 0.2, 4)
    mum(0.15, 0.12, 0.045, 0.02, z=zz)
    p = ekran(0.18, 0.9)
    cam_top(p.x, p.y, 0.017, "#c9ccd1", mat_=True)
    isik(3.6, 0.9, 0.09, 0.07, False, 0.9, (1.0, 0.86, 0.68), 0.5)


@kare("burgulu-yilbasi-agaci-3")
def _():
    masa("mese", 0.3)
    duvar("yesil", 0.3)
    u = Urun("burgulu-yilbasi-agaci-3").koy(don=0)
    cek(u, 9, 7, 85, 0.68, (0.03, 0.0), 5)
    x = arkada(0.12, 0.17).x
    zz = kitaplar(x, 0.17, 0.12, 5)
    cam_top(x + 0.005, 0.16, 0.024, "#c89a3c", zz, True)
    cerceve(arkada(0.86, 0.2).x, 0.22, 0.13, 0.17, -0.12)
    dal_susu(V((0.09, 0.09, 0)), 7, 0.05, 0.03, yeni_dallar())
    p = ekran(0.17, 0.9)
    cam_top(p.x, p.y, 0.014, "#a3161c")
    yb_isik(14, 4, 0.08, 0.85, 0.2)
    gunes(1.3, orta=(0, 0.15, 0.1))


@kare("burgulu-yilbasi-agaci-4")
def _():
    masa("orta", 0.6)
    pencere_onu(0.6, tur="orta", x=0.2, kis=True)
    u = Urun("burgulu-yilbasi-agaci-4").koy(don=8)
    cek(u, -6, 11, 85, 0.62, (-0.05, -0.02), 5)
    p = arkada(0.84, 0.10)
    kupa(p.x, 0.09, 0.4, "#e4dac5", ic="#3a2014")
    p = ekran(0.8, 0.88)
    defter(p.x + 0.045, p.y - 0.01, -0.35, "#7a2a26")
    dal_susu(V((-0.10, 0.07, 0)), 6, 0.04, 0.04, yeni_dallar())
    p = ekran(0.16, 0.86)
    cam_top(p.x, p.y, 0.013, "#c89a3c")
    pencere_isigi(0.8, 1.0)


@kare("burgulu-yilbasi-agaci-5")
def _():
    # Yemek masasında, tabakların arasında
    ortu("#d6cab4", 0.6)
    yb_oda((0.30, 0.25, 0.20, 1), 0.5, 1.6, hed=False)
    u = Urun("burgulu-yilbasi-agaci-5").koy(don=-30)
    cek(u, 0, 13, 85, 0.66, (0, 0.03), 5)
    for s in (-1, 1):
        mum(s * 0.105, 0.09, 0.10 + 0.02 * s, 0.022)
    dal_susu(V((-0.10, 0.03, 0)), 8, 0.07, 0.03, yeni_dallar())
    dal_susu(V((0.10, 0.03, 0)), 8, 0.07, 0.03, yeni_dallar())
    for sx, r, c in ((0.2, 0.016, "#c89a3c"), (0.74, 0.018, "#a3161c"), (0.84, 0.013, "#e9e2d2")):
        p = ekran(sx, 0.9)
        cam_top(p.x, p.y, r, c)
    yb_isik(13, 3.2, 0.09, 0.9)


# ---------------------------------------------------------------- KURABİYE KALIBI
def mat_hamur(renk="#e2c79c"):
    m = mat_duz("hamur", renk, 0.7, **{"Subsurface Weight": 0.25})
    m.node_tree.nodes["Principled BSDF"].inputs["Subsurface Radius"].default_value = (0.006, 0.004, 0.002)
    nt = m.node_tree
    n = SK.dugum(nt, "ShaderNodeTexNoise", Scale=60.0, Detail=8.0)
    g = nt.nodes.new("ShaderNodeNewGeometry")
    nt.links.new(g.outputs["Position"], n.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.35, 0.0012
    nt.links.new(n.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    return m


def hamur(rx=0.17, ry=0.13, h=0.006, x=0.0, y=0.0, tohum=1, mat=None):
    """Merdaneyle açılmış hamur: düzensiz kenar, yumuşak pah"""
    m = mat or mat_hamur()

    def f(u, v):
        a = math.tau * u
        k = 1 + 0.09 * noise.noise(V((math.cos(a) * 1.4 + tohum, math.sin(a) * 1.4, 2))) + 0.03 * noise.noise(V((math.cos(a) * 5, math.sin(a) * 5, tohum)))
        if v < 0.8:
            r, z = v / 0.8 * 0.985, h + 0.0004 * noise.noise(V((v * 9 * math.cos(a), v * 9 * math.sin(a), 7)))
        else:
            q = (v - 0.8) / 0.2 * math.pi / 2
            r, z = 0.985 + 0.015 * math.sin(q), h * math.cos(q)
        return V((x + rx * k * r * math.cos(a), y + ry * k * r * math.sin(a), z))
    return yuzey("hamur", 220, 60, f, m, True)


def un(x, y, rx, ry, z=0.0002, n=2600, tohum=1):
    """Serpilmiş un"""
    q = random.Random(tohum)
    v, f = [], []
    for _ in range(n):
        a, d = q.uniform(0, math.tau), q.random() ** 0.7
        c = V((x + rx * d * math.cos(a), y + ry * d * math.sin(a), z))
        r = q.uniform(0.0002, 0.0007) * (1.3 - 0.7 * d)
        k = len(v)
        v += [tuple(c + V((r * math.cos(b), r * math.sin(b), 0))) for b in (q.uniform(0, 1), 1.6 + q.uniform(0, 1), 3.2 + q.uniform(0, 1), 4.8 + q.uniform(0, 1))] + [tuple(c + V((0, 0, r * 0.7)))]
        f += [(k, k + 1, k + 4), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4), (k + 3, k, k + 4)]
    me = bpy.data.meshes.new("un")
    me.from_pydata(v, [], f)
    me.materials.append(mat_duz("un", "#f2ece0", 0.95))
    sc.collection.objects.link(bpy.data.objects.new("un", me))


def halkalar(u):
    """Bıçak ucundaki halkalar (yerel x, y); en geniş dıştan içe"""
    P = u.V[(u.V[:, 2] > u.V[:, 2].max() - 1e-5)]
    T = u.V.reshape(-1, 3, 3)
    T = T[(T[:, :, 2] > u.V[:, 2].max() - 1e-5).all(1)]
    k = lambda p: (round(float(p[0]) * 1e6), round(float(p[1]) * 1e6))
    say, yer_ = {}, {}
    for t in T:
        for a, b in ((0, 1), (1, 2), (2, 0)):
            p, q = k(t[a]), k(t[b])
            yer_[p], yer_[q] = t[a], t[b]
            say[(p, q)] = say.get((p, q), 0) + 1
    son = {}
    for (p, q) in say:
        if (q, p) not in say:
            son[p] = q
    h = []
    while son:
        p0 = next(iter(son))
        l, p = [], p0
        while p in son:
            l.append((float(yer_[p][0]), float(yer_[p][1])))
            p = son.pop(p)
        if len(l) > 8:
            h.append(l)
    alan = lambda l: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1]))) / 2
    return sorted(h, key=alan, reverse=True)


def kurabiye(sekil, x, y, don, z, mat, h=0.0055, olc=0.985, pah=0.0016, ayna=False):
    """Kalıbın iç hattından kesilmiş kurabiye"""
    c = bpy.data.curves.new("kurabiye", "CURVE")
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = "2D", "BOTH", h / 2 - pah, pah, 4
    s = c.splines.new("POLY")
    s.points.add(len(sekil) - 1)
    k = -1 if ayna else 1
    for p, q in zip(s.points, sekil):
        p.co = (q[0] * olc * k, q[1] * olc, 0, 1)
    s.use_cyclic_u = True
    c.materials.append(mat)
    o = bpy.data.objects.new("kurabiye", c)
    o.location, o.rotation_euler.z = (x, y, z + h / 2), don
    sc.collection.objects.link(o)
    return o


def merdane(x, y, don, z=0.0, r=0.024, boy=0.24, tur="kayin"):
    ah = mat_ahsap("merdane", *AHSAP[tur], don)
    y_ = V((math.cos(don), math.sin(don), 0))
    c = V((x, y, z + r))
    cubuk("merdane", c - y_ * boy / 2, c + y_ * boy / 2, r, ah, 64)
    for s in (-1, 1):
        cubuk("mil", c + y_ * s * boy / 2, c + y_ * s * (boy / 2 + 0.012), 0.006, ah)
        o = kure_yap(1, ah)
        o.scale, o.rotation_euler.z = (0.05, 0.0125, 0.0125), don
        o.location = c + y_ * s * (boy / 2 + 0.06)


def kesim(u, x, y, don, bat=0.004, hz=0.006):
    """Kalıp ters çevrili (bıçak aşağıda), hamura batmış"""
    return u.koy(x, y, hz - bat, don, "yat", R=Matrix.Rotation(math.pi, 3, "Y"), capa="alt")


def firinmis(ad="firin", koyu=0):
    m = mat_hamur(("#c98f4e", "#8a5228")[koyu])
    return m


def krema(P, r=0.0011, renk="#f4efe4"):
    return kurdele_ip(P, r, renk)


@kare("kurabiye-kalibi")
def _():
    masa("mese", 0.5)
    duvar("krem", 0.5)
    u = Urun("kurabiye-kalibi-5")
    H = halkalar(u)
    hamur(0.092, 0.082, 0.006, 0, 0.004, 2)
    kesim(u, -0.008, -0.012, 12)
    cek(u, 8, 36, 85, 0.56, (-0.02, -0.04), 7)
    ham = mat_hamur()
    for sx, sy, d in ((0.93, 0.80, 0.5), (0.10, 0.80, 1.1)):
        p = ekran(sx, sy)
        kurabiye(H[-1], p.x, p.y, d, 0.0003, ham)
    un(0, 0, 0.26, 0.2, 0.0004, 2600, 3)
    un(0.02, 0, 0.13, 0.1, 0.0064, 500, 5)
    p = ekran(0.66, 0.10)
    merdane(p.x, p.y + 0.02, 0.12)
    isik(13, 4, 0.02, 0.24, False, 0.85)
    gunes(1.8, orta=(0, 0, 0))


@kare("kurabiye-kalibi-2")
def _():
    # Pişmiş kurabiye adamlar tel ızgarada; kalıp önlerinde
    masa("ceviz", 0.6)
    duvar("kil", 0.6)
    u = Urun("kurabiye-kalibi-2")
    H = halkalar(u)
    u.koy(0.0, 0, 0, 14, "yat")
    cek(u, 6, 40, 85, 0.58, (-0.05, -0.06), 8)
    fm = firinmis(koyu=1)
    kagit = kutu("kagit", (0.34, 0.26, 0.0006), V((0.0, 0.02, 0.0002)), -0.05, mat_duz("kagit", "#c9ad83", 0.8), 0)
    kagit.location.z = -0.0002
    for sx, sy, d in ((0.17, 0.27, 0.35), (0.80, 0.23, -0.3), (0.90, 0.78, 0.15)):
        p = ekran(sx, sy)
        kurabiye(H[-1], p.x, p.y, d, 0.0004, fm, 0.007, pah=0.0026)
        R = Matrix.Translation((p.x, p.y, 0.0074)) @ Matrix.Rotation(d, 4, "Z")
        for a in (-0.0045, 0.0045):
            k = kure_yap(0.0014, mat_duz("krema", "#f4efe4", 0.5))
            k.location = R @ V((a, 0.0265, 0.0002))
        krema([R @ V((0.007 * math.cos(t), 0.0245 - 0.0055 * math.sin(t), 0.0002)) for t in (0.5, 1.0, 1.57, 2.1, 2.64)], 0.0008)
        for b in (0.006, -0.002, -0.010):
            k = kure_yap(0.0017, mat_duz("dugme", "#a3161c", 0.35))
            k.location = R @ V((0, b, 0.0002))
    un(0, 0, 0.2, 0.15, 0.0007, 500, 2)
    p = ekran(0.12, 0.88)
    for i in range(3):
        cubuk("tarcin", V((p.x - 0.02 + 0.008 * i, p.y - 0.03, 0.0045)), V((p.x + 0.0 + 0.008 * i, p.y + 0.04, 0.0045)), 0.004, mat_duz("tarcin", "#7a4522", 0.8))
    dal_susu(V((0.15, 0.15, 0)), 5, 0.04, 0.03, yeni_dallar())
    isik(13, 4, 0.02, 0.24, True, 0.85)


@kare("kurabiye-kalibi-3")
def _():
    masa("koyu", 0.6)
    yb_oda((0.24, 0.20, 0.17, 1), 0.5, hed=False)
    u = Urun("kurabiye-kalibi-3")
    H = halkalar(u)
    hm = mat_hamur("#c08c58")
    hamur(0.088, 0.085, 0.006, 0.0, 0.0, 6, hm)
    kesim(u, 0, -0.004, -8)
    cek(u, -8, 38, 85, 0.58, (0.0, -0.02), 8)
    for sx, sy, d in ((0.10, 0.76, 0.2), (0.93, 0.62, -0.25)):
        p = ekran(sx, sy)
        kurabiye(H[-1], p.x, p.y, d, 0.0003, hm, ayna=True)
    un(0, 0, 0.28, 0.2, 0.0004, 3200, 4)
    un(0, 0, 0.07, 0.07, 0.0064, 300, 9)
    p = ekran(0.25, 0.08)
    merdane(p.x, p.y + 0.03, -0.1, tur="mese")
    yb_isik(13, 4, 0.02, 0.8, 0.2)


@kare("kurabiye-kalibi-4")
def _():
    kutu("tezgah", (3, 1.6, 0.03), V((0, 0, -0.015)), 0, masa_mat("mermer"), 0.004)
    duvar("adacayi", 0.7)
    u = Urun("kurabiye-kalibi-4")
    H = halkalar(u)
    hamur(0.095, 0.085, 0.006, 0.0, 0.0, 9)
    kesim(u, 0, -0.008, 8)
    cek(u, 10, 42, 85, 0.57, (0.03, -0.02), 8)
    hm = mat_hamur()
    for sx, sy, d in ((0.09, 0.80, 0.2), (0.93, 0.72, 0.5)):
        p = ekran(sx, sy)
        kurabiye(H[-1], p.x, p.y, d, 0.0003, hm)
    un(0, 0, 0.25, 0.18, 0.0004, 2600, 8)
    p = ekran(0.15, 0.12)
    kap = [(0, 0), (0.03, 0), (0.05, 0.02), (0.06, 0.045), (0.057, 0.045), (0.047, 0.021), (0.028, 0.005), (0, 0.004)]
    doner("kase", kap, V((p.x, p.y, 0)), mat_duz("kase", "#cfd5cf", 0.3))
    silindir("unKase", 0.052, 0.002, V((p.x, p.y, 0.034)), mat_duz("un", "#f2ece0", 0.95))
    isik(12, 4.5, 0.02, 0.26, False, 0.85)
    gunes(1.6, orta=(0, 0, 0))


@kare("kurabiye-kalibi-5")
def _():
    # Kalıp ve yanında pişmiş yıldızlar, tepside
    masa("orta", 0.6)
    yb_oda((0.26, 0.21, 0.17, 1), -0.5, hed=False)
    u = Urun("kurabiye-kalibi-5")
    H = halkalar(u)
    DS_ = mat_duz("tabak", "#d9d2c4", 0.3)
    doner("tabak", [(0, 0), (0.07, 0), (0.085, 0.003), (0.118, 0.012), (0.119, 0.0135), (0.084, 0.0058), (0.068, 0.0035), (0, 0.0035)], V((0.085, 0.10, 0)), DS_)
    fm = firinmis()
    q = random.Random(2)
    for i, (x, y, z, d) in enumerate(((0.05, 0.08, 0.004, 0.2), (0.125, 0.115, 0.004, 0.9), (0.075, 0.125, 0.0112, 0.5), (0.095, 0.085, 0.0184, 1.0))):
        kurabiye(H[-1], x, y, d, z, fm, 0.0068, pah=0.0026)
        for j in range(26):
            a, r = q.uniform(0, math.tau), q.uniform(0, 0.02)
            k = kure_yap(0.0006, mat_duz("seker", "#f7f3ea", 0.5)) if j < 9 else None
            if k:
                k.location = (x + r * math.cos(a), y + r * math.sin(a), z + 0.0071)
    u.koy(-0.02, -0.005, 0, 20, "yat", R=Matrix.Rotation(math.pi, 3, "Y"), capa="alt")
    cek(u, 6, 30, 85, 0.56, (-0.08, -0.06), 7, ek=[V((0.05, 0.05, 0))])
    dal_susu(V((-0.13, 0.19, 0)), 7, 0.07, 0.03, yeni_dallar())
    p = ekran(0.88, 0.88)
    cam_top(p.x, p.y, 0.016, "#c89a3c")
    un(0, 0, 0.12, 0.1, 0.0004, 500, 2)
    yb_isik(13, 4, 0.03, 0.8, 0.2)


# ---------------------------------------------------------------- SOFRA KARTI
def servis(x, y, renk="#e9e3d6", kenar=None, r=0.132, alt="#b98d45", olc=1.0):
    """Servis tabağı ve üstünde porselen tabak; döner: üst yüzey"""
    if alt:
        doner("supla", [(0, 0), (r * 1.12, 0), (r * 1.2, 0.006), (r * 1.205, 0.0075), (r * 1.1, 0.002), (0, 0.002)], V((x, y, 0.0)), mat_metal("supla", alt, 0.35) if alt.startswith("#b9") else mat_duz("supla", alt, 0.5))
    m = mat_duz("porselen", renk, 0.16, **{"Coat Weight": 0.4})
    k = [(0, 0.003), (r * 0.62, 0.003), (r * 0.72, 0.007), (r, 0.017), (r + 0.0006, 0.0186), (r * 0.99, 0.019), (r * 0.71, 0.0098), (r * 0.6, 0.0066), (0, 0.0066)]
    doner("tabak", k, V((x, y, 0)), m)
    if kenar:
        halka(x, y, 0.0188, r * 0.995, 0.0011, kenar)
    return 0.0066


def yol(a, b, prof, mat, kal=0.0016):
    """a→b boyunca, prof(v) = (yarı en, z) olan ince metal gövde"""
    d = (b - a)
    s = V((-d.y, d.x, 0)).normalized()

    def f(u, v):
        w, z = prof(v)
        return a + d * v + s * (u - 0.5) * 2 * w + V((0, 0, z - 0.0009 * math.sin(math.pi * u) * (w / 0.01)))
    o = yuzey("metal", 14, 80, f, mat)
    o.modifiers.new("k", "SOLIDIFY").thickness = kal
    return o


def catal(x, y, don=0.0, z=0.0, renk="#c9ccd1", boy=0.19):
    m = mat_metal("catal", renk, 0.2)
    R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z")
    yol(R @ V((0, -boy / 2, 0)), R @ V((0, boy * 0.32, 0)), lambda v: (0.0062 - 0.0035 * math.sin(math.pi * min(1, v * 1.15)) + 0.0075 * max(0, (v - 0.82) / 0.18) ** 1.3, 0.0025 + 0.006 * max(0, v - 0.35) ** 1.5), m)
    for i in range(4):
        dx = (i - 1.5) * 0.0055
        kurdele_ip([R @ V(p) for p in ((dx * 0.85, boy * 0.30, 0.0055), (dx, boy * 0.36, 0.0045), (dx, boy * 0.43, 0.0055), (dx * 0.95, boy * 0.5, 0.0105))], 0.00125, renk, True)


def bicak(x, y, don=0.0, z=0.0, renk="#c9ccd1", boy=0.215):
    m = mat_metal("catal", renk, 0.2)
    R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z")
    yol(R @ V((0, -boy / 2, 0)), R @ V((0, 0, 0)), lambda v: (0.0058 - 0.0018 * v, 0.003), m, 0.0032)
    yol(R @ V((0.001, 0, 0)), R @ V((0.001, boy / 2, 0)), lambda v: (0.0042 + 0.006 * math.sin(math.pi * min(0.93, 0.15 + v * 0.8)) ** 0.7 * (1 if v < 0.9 else 1 - (v - 0.9) * 8), 0.003), m, 0.0012)


def kadeh(x, y, z=0.0, h=0.2, r=0.036, icki="#5a0f16", ol=0.45):
    """Şarap kadehi"""
    c = cam()
    pr = [(0, 0), (r * 0.95, 0), (r * 0.96, 0.0012), (0.008, 0.006), (0.0036, 0.014), (0.0034, h * 0.42), (0.008, h * 0.46), (r * 0.75, h * 0.56), (r * 1.05, h * 0.70), (r, h * 0.85), (r * 0.86, h)]
    ic_ = [(max(0, a - 0.0011), b + (0.0011 if b < h * 0.55 else 0)) for a, b in pr[7:]][::-1]
    doner("kadeh", pr + [(r * 0.86 - 0.0005, h + 0.0005)] + ic_ + [(0.006, h * 0.475), (0, h * 0.47)], V((x, y, z)), c)
    if icki:
        zz = h * (0.47 + 0.53 * ol)
        rr = r * 1.02
        doner("icki", [(0, h * 0.473), (0.006, h * 0.478), (r * 0.72, h * 0.565), (rr * 0.97, h * 0.69), (rr * 0.96, zz), (0, zz)], V((x, y, z)), mat_duz("sarap", icki, 0.05))


def pecete(x, y, don, renk="#7a2a26", w=0.09, d=0.2, z=0.0):
    k = mat_kumas("pecete", renk, 1700, 0.5)
    R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z")
    for i in range(3):
        o = yuzey("pecete", 40, 80, lambda u, v, i=i: R @ V(((u - 0.5) * (w - 0.002 * i), (v - 0.5) * (d - 0.003 * i), 0.002 + 0.0022 * i + 0.0006 * noise.noise(V((u * 4, v * 6, i))))), k)
        o.modifiers.new("k", "SOLIDIFY").thickness = 0.0014


def sofra(sahne, don=0, yaw=8, egim=20, ort="#d9cdb8", pec="#7a2a26", metal="#c9ccd1", tabak="#ece6da", oda=(0.28, 0.23, 0.19, 1), kx=0.55, sus="sicak", masa_=None, kenar="#c39a4a", dol=0.6, konum="tabak"):
    if masa_:
        masa(masa_, 0.6)
    else:
        ortu(ort, 0.7)
    yb_oda(oda, kx, 1.7, sus, False)
    ust = servis(0, 0, tabak, kenar)
    u = Urun(sahne)
    if konum == "tabak":
        pecete(0, 0.0, 0.05, pec, 0.085, 0.15, ust)
        u.koy(0, -0.01, ust + 0.0092, don)
    else:
        u.koy(-0.01, 0.175, 0, don)
    cek(u, yaw, egim, 85, dol, (0, 0.0), 6)
    catal(-0.185, -0.01, 0.03, renk=metal)
    bicak(0.185, -0.01, -0.02, renk=metal)
    kadeh(0.16, 0.2)
    kadeh(0.24, 0.25, icki=None)
    dal_susu(V((-0.12, 0.27, 0)), 14, 0.16, 0.03, yeni_dallar())
    mum(-0.10, 0.26, 0.14, 0.02)
    mum(-0.19, 0.29, 0.10, 0.02)
    return u


@kare("isimli-sofra-karti")
def _():
    sofra("isimli-sofra-karti-5", 4, 10, 18)
    yb_isik(13, 3, 0.04, 0.8)


@kare("isimli-sofra-karti-2")
def _():
    sofra("isimli-sofra-karti-2", -8, -12, 16, pec="#e6ddc9", metal="#c3a25c", tabak="#24262a", oda=(0.16, 0.14, 0.12, 1), kx=-0.5, masa_="koyu", kenar=None)
    yb_isik(12, 3, 0.04, 0.8)


@kare("isimli-sofra-karti-3")
def _():
    ortu("#a9adb0", 0.7)
    yb_oda((0.24, 0.27, 0.30, 1), 0.5, 1.7, "kis", False)
    servis(0, -0.225, "#e9e8e4", "#c9ccd1", alt="#7f8d9b")
    u = Urun("isimli-sofra-karti-3").koy(0.0, 0.0, 0, 10)
    cek(u, 8, 13, 85, 0.6, (0.0, -0.22), 6)
    catal(-0.115, -0.09, 0.02)
    dal_susu(V((0.0, 0.10, 0)), 14, 0.17, 0.025, yeni_dallar())
    mum(-0.09, 0.10, 0.08, 0.02)
    mum(-0.14, 0.14, 0.12, 0.02)
    kadeh(0.12, 0.11, icki=None)
    p = ekran(0.85, 0.80)
    cam_top(p.x, p.y, 0.014, "#c9ccd1", mat_=True)
    p = ekran(0.12, 0.76)
    cam_top(p.x, p.y, 0.012, "#2a4f86")
    yb_isik(13, 3.2, 0.04, 0.8, sag=True)


@kare("isimli-sofra-karti-4")
def _():
    masa("mese", 0.6)
    yb_oda((0.30, 0.25, 0.20, 1), 0.55, 1.6, hed=False)
    u = Urun("isimli-sofra-karti-4").koy(0, 0, 0, -10)
    cek(u, -10, 13, 85, 0.6, (0.02, -0.20), 6)
    pecete(*ekran(0.88, 0.86).xy, -0.25, "#e6ddc9")
    servis(-0.02, -0.235, "#e9e3d6", None, alt="#7a2a26")
    kadeh(-0.12, 0.12)
    mum(0.09, 0.12, 0.05, 0.026)
    mum(0.15, 0.15, 0.09, 0.026)
    dal_susu(V((0.02, 0.15, 0)), 10, 0.14, 0.03, yeni_dallar())
    p = ekran(0.14, 0.78)
    kozalak(p.x, p.y, 0, 0.034, 0.4)
    yb_isik(13, 3.2, 0.04, 0.8)


@kare("isimli-sofra-karti-5")
def _():
    sofra("isimli-sofra-karti-5", 12, 6, 24, ort="#8f3a33", pec="#e6ddc9", metal="#c3a25c", tabak="#efeae0", oda=(0.22, 0.18, 0.15, 1), kx=-0.5)
    yb_isik(12, 3, 0.04, 0.8, sag=True)


# ---------------------------------------------------------------- IŞIKLI FENER
FENER = {"#0a3218": "#1f6b3a", "#7b7a76": "#f3f1ea", "#10356b": "#2a6fd6", "#590a10": "#c4202b", "#0d0e10": "#1b1b1f", "#74684b": "#e9dfc4", "#7c7b77": "#f3f1ea"}


def fener(n, guc=0.75, don=-24):
    u = Urun(f"isikli-yilbasi-feneri-{n}", haric="isik-onizleme", esle=FENER).koy(don=don)
    h = u.boy.z
    mum(0, 0, 0.032, 0.017, 0.006, yanan=False)
    ic_isik(V((0, 0, 0.044)), guc, 0.0035)
    ic_isik(V((0, 0, h * 0.42)), guc * 0.4, led=False)
    return u


def gece(ana=6.5, dolgu=2.0, olc=0.9, sag=False, dunya=0.10):
    isik(ana, dolgu, 0.08, dunya, sag, olc, (1.0, 0.85, 0.68), 0.6)


@kare("isikli-yilbasi-feneri")
def _():
    masa("ceviz", 0.5)
    yb_oda((0.16, 0.13, 0.11, 1), 0.55, 1.6)
    u = fener(1, 0.8, 0)
    poz(0.2)
    cek(u, 18, 7, 85, 0.68, (0.0, 0), 5)
    dal_susu(V((0.13, 0.06, 0)), 9, 0.07, 0.05, yeni_dallar())
    dal_susu(V((-0.13, 0.06, 0)), 8, 0.06, 0.05, yeni_dallar())
    p = ekran(0.82, 0.88)
    kozalak(p.x, p.y, 0, 0.045, 0.3)
    p = ekran(0.17, 0.88)
    cam_top(p.x, p.y, 0.016, "#a3161c")
    gece()


@kare("isikli-yilbasi-feneri-2")
def _():
    # Pencere önünde, karlı akşam
    masa("mese", 0.4)
    for s in (-1, 1):
        kutu("duvar", (2, 0.1, 3), V((0.05 + s * 1.45, 0.45, 0.9)), 0, mat_duvar("duvar", DUVAR["gri"]), 0)
    LT.gece_penceresi(0.05, 0.415, 0.9, 1.2, 0.02)
    u = fener(2, 0.75, 0)
    cek(u, 16, 6, 85, 0.68, (0.02, 0), 5)
    dal_susu(V((0.0, 0.16, 0)), 14, 0.22, 0.03, yeni_dallar())
    mum(0.12, 0.09, 0.06, 0.022)
    p = ekran(0.16, 0.88)
    cam_top(p.x, p.y, 0.015, "#c9ccd1", mat_=True)
    gece(5.0, 1.8)


@kare("isikli-yilbasi-feneri-3")
def _():
    masa("koyu", 0.5)
    duvar("koyu", 0.36)
    u = fener(3, 0.8, 0)
    cek(u, -18, 7, 85, 0.68, (-0.03, 0), 5)
    P = [(0.34 * math.sin(i * 1.1) + 0.02 * i - 0.1, 0.10 + 0.05 * math.sin(i * 2.3), 0.004) for i in range(12)]
    isik_zinciri(P, 30, 22, 0.0022)
    dik_kitap(arkada(0.88, 0.22).x, 0.24, 4, 8, -1)
    dal_susu(V((-0.12, 0.10, 0)), 8, 0.06, 0.04, yeni_dallar())
    gece(6.5, 2.0, sag=True)


@kare("isikli-yilbasi-feneri-4")
def _():
    ortu("#b9ab92", 0.6)
    yb_oda((0.17, 0.14, 0.12, 1), -0.5, 1.6)
    u = fener(4, 0.8, 0)
    cek(u, -16, 8, 85, 0.68, (0.02, 0), 5)
    paket(-0.12, 0.09, (0.11, 0.09, 0.06), 0.2, "#e6ddc9", kurdele="#a3161c")
    dal_susu(V((0.12, 0.05, 0)), 8, 0.06, 0.05, yeni_dallar())
    p = ekran(0.84, 0.88)
    cam_top(p.x, p.y, 0.016, "#c89a3c")
    gece()


@kare("isikli-yilbasi-feneri-5")
def _():
    # Şömine rafı: tuğla duvar
    masa("orta", 0.22)
    tugla(y=0.22)
    u = fener(5, 0.75, 0)
    cek(u, 14, 5, 85, 0.68, (-0.02, 0), 6)
    dal_susu(V((0.0, 0.13, 0)), 16, 0.3, 0.02, yeni_dallar())
    mum(0.115, 0.06, 0.09, 0.022)
    mum(0.165, 0.09, 0.055, 0.022)
    p = ekran(0.18, 0.9)
    kozalak(p.x, p.y, 0, 0.04, 2.0)
    gece(6.5, 2.0)


# ---------------------------------------------------------------- ÇELENK
def kapiya(u, renk="#5a6b5a", x=0.0, yaw=8, egim=2, dol=0.60, kay=(0, 0.0), f=8):
    """Kapının üst kasetinde, kancadan asılı (yer = −z)"""
    e, b = u.boy.x + 0.075, u.boy.y + 0.075
    K = kapi_boyali(renk, x, kaset=tuple((e, b, 1.5 + j * (b + 0.075)) for j in (-1, 0, 1)))
    for s in (-1, 1):
        for j in (-1, 0, 1):
            silme(s * (e + 0.075), 0, j * (b + 0.075), e, b, K)
    u.koy(0, -0.0, 0, 0, "duvar")
    cek(u, yaw, egim, 85, dol, kay, f)
    return K


def silme(x, y, z, w, h, m):
    """Köşeleri gönye birleşen kapı çıtası (dikdörtgen çerçeve)"""
    prof = ((0, 0), (0.0015, 0.006), (0.006, 0.007), (0.009, 0.0115), (0.014, 0.0125), (0.018, 0.010), (0.0215, 0.005), (0.022, 0))
    P = [(x + sx * (w / 2 - 0.011 + o), y - d, z + sz * (h / 2 - 0.011 + o)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)) for o, d in prof]
    n = len(prof)
    me = bpy.data.meshes.new("silme")
    me.from_pydata(P, [], [(i * n + j, i * n + j + 1, (i + 1) % 4 * n + j + 1, (i + 1) % 4 * n + j) for i in range(4) for j in range(n - 1)])
    me.materials.append(m)
    sc.collection.objects.link(bpy.data.objects.new("silme", me))


def kapi_boyali(renk, x=0.0, z=-1.5, y=0.0, w=0.86, h=2.06, kaset=((0.62, 0.66, 1.40), (0.62, 0.72, 0.52)), kol=True):
    """Kasetli kapı: yüzü y = 0'da, zemin z'de; kaset: (en, boy, orta yükseklik)"""
    m = mat_duz("kapiBoya", renk, 0.36)
    nt = m.node_tree
    n = SK.dugum(nt, "ShaderNodeTexNoise", Scale=1.0, Detail=4.0)
    g = nt.nodes.new("ShaderNodeNewGeometry")
    es = nt.nodes.new("ShaderNodeMapping")
    es.inputs["Scale"].default_value = (300, 300, 6)
    nt.links.new(g.outputs["Position"], es.inputs[0])
    nt.links.new(es.outputs[0], n.inputs["Vector"])
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.12, 0.0004
    nt.links.new(n.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    kutu("kapi", (w, 0.036, h), V((x, y + 0.018, z + h / 2)), 0, m, 0.002)
    for kw, kh, kz in kaset:
        silme(x, y, z + kz, kw, kh, m)
    if kol:
        p = mat_metal("pirinc", "#b48a45", 0.28)
        kx = x + w / 2 - 0.065
        kutu("rozet", (0.038, 0.006, 0.17), V((kx, y - 0.003, z + 1.02)), 0, p, 0.003)
        cubuk("kolMil", V((kx, y, z + 1.05)), V((kx, y - 0.05, z + 1.05)), 0.008, p)
        cubuk("kol", V((kx + 0.004, y - 0.05, z + 1.05)), V((kx - 0.115, y - 0.05, z + 1.05)), 0.0085, p)
    return m


@kare("isimli-yilbasi-celengi")
def _():
    u = Urun("isimli-yilbasi-celengi-5")
    kapiya(u, renk="#6f7d86", yaw=12, egim=3)
    kurdele_ip([V((0, -0.002, u.mx.z - 0.006)), V((0, -0.004, u.mx.z + 0.02)), V((0, -0.001, 0.34))], 0.0016, "#a3161c")
    d = yeni_dallar()
    isik(9, 3, 0.0, 0.30, False, 0.8, (1.0, 0.9, 0.78))
    gunes(1.6, (-0.75, -0.8, 0.5), orta=(0, 0, 0), aralik=0.4)


@kare("isimli-yilbasi-celengi-2")
def _():
    duvar("gul", 0.0)
    masa("ceviz", 0.0, 0.34)
    u = Urun("isimli-yilbasi-celengi-2").koy(0, 0, 0.165, 0, "duvar")
    cek(u, -10, 4, 85, 0.66, (0.0, 0.10), 7)
    dal_susu(V((0.0, -0.07, 0)), 18, 0.3, 0.03, yeni_dallar())
    mum(0.125, -0.07, 0.10, 0.022)
    mum(0.175, -0.10, 0.06, 0.022)
    cam_top(-0.12, -0.11, 0.018, "#c89a3c")
    isik(10, 3, 0.12, 0.26, True, 0.85, (1.0, 0.9, 0.76))


@kare("isimli-yilbasi-celengi-3")
def _():
    u = Urun("isimli-yilbasi-celengi-3")
    kapiya(u, renk="#1f3a5c", yaw=-12, egim=3)
    kurdele_ip([V((0, -0.002, u.mx.z - 0.006)), V((0, -0.004, u.mx.z + 0.02)), V((0, -0.001, 0.34))], 0.0016, "#a3161c")
    isik(9, 3, 0.0, 0.26, True, 0.8, (1.0, 0.9, 0.78))


@kare("isimli-yilbasi-celengi-4")
def _():
    # Şömine üstü, aynanın altında
    lambri("#cbc5b6", 0.0, 0.075, -1, 1)
    masa("mese", 0.0, 0.36)
    u = Urun("isimli-yilbasi-celengi-4").koy(0, -0.0065, 0.135, 0, "duvar")
    cek(u, 12, 5, 85, 0.6, (0.02, 0.08), 7)
    isik_zinciri([(-0.4 + 0.05 * i, -0.06 - 0.03 * math.sin(i * 1.9), 0.004 + 0.008 * abs(math.sin(i * 1.3))) for i in range(17)], 34, 20, 0.0022)
    dal_susu(V((0.0, -0.055, 0)), 18, 0.32, 0.025, yeni_dallar())
    mum(-0.12, -0.08, 0.075, 0.024)
    isik(10, 3, 0.1, 0.24, False, 0.85, (1.0, 0.9, 0.76))


@kare("isimli-yilbasi-celengi-5")
def _():
    lambri("#7d8b78", 0.0, 0.10, -1, 1)
    u = Urun("isimli-yilbasi-celengi-5").koy(0, -0.006, 0, 0, "duvar")
    cek(u, -14, 2, 85, 0.68, (0, 0.0), 7)
    x = arkada(0.92, -0.02)
    for i in range(12):
        dal_uzat(V((-0.16 + 0.03 * i, -0.02, 0.105 + 0.012 * math.sin(i))), 1, i, (0.25 * math.sin(i), -0.25, -1), 0.7)
    isik(15, 5, 0.0, 0.36, False, 0.8, (1.0, 0.9, 0.78))
    gunes(1.5, (-0.7, -0.8, 0.55), orta=(0, 0, 0), aralik=0.42)
