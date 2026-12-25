# -*- coding: utf-8 -*-
"""Masa, tezgâh ve raf üstündeki ürünlerin ev sahneleri (bkz. ev_kareler.py)"""
from ev_ortak import *  # noqa: F401,F403
from ev_ortak import AL, DS, KL, MS, SK
from ev_duvar import kuru_vazo, okaliptus, oyuncak_kup, seramik, yalayan
from ev_yilbasi import fiyonk, kadeh, paket, servis


# ---------------------------------------------------------------- ÇÖL KURDU KALEMLİK
@kare("col-kurdu-kalemlik")
def _():
    masa("ceviz", 0.42)
    duvar("kum", 0.42)
    u = Urun("col-kurdu-kalemlik-5").koy(don=-20)
    doldur(u, 7, 1)
    cek(u, 8, 10, 85, 0.66, (-0.02, 0.02), 6, ek=[V((0, 0, 0.165))])
    dik_kitap(arkada(0.93, 0.24).x, 0.27, 5, 3, -1)
    p = ekran(0.13, 0.62)
    kupa(p.x, p.y + 0.02, 2.4)
    p = ekran(0.90, 0.90)
    defter(p.x + 0.06, p.y - 0.02, 0.4)
    isik(16, 5, 0.1)
    gunes(2.0)


@kare("col-kurdu-kalemlik-2")
def _():
    masa("mese", 0.40)
    duvar("bal", 0.40)
    u = Urun("col-kurdu-kalemlik-2").koy(don=15)
    doldur(u, 9, 4)
    cek(u, -8, 9, 85, 0.7, (0.03, 0.02), 6, ek=[V((0, 0, 0.19))])
    bitki(arkada(0.13, 0.2).x, 0.2, 0.16, "zamia", "#e2d9c8", r=0.05)
    p = ekran(0.84, 0.80)
    kagit_yigin(p.x + 0.03, p.y, -0.3)
    isik(18, 6, 0.1, sag=True)
    gunes(1.8, (0.75, -0.62, 0.62))


def kagit_yigin(x, y, don=0.2, n=7, z=0.0, w=0.148, d=0.21):
    """Dağınık duran boş kâğıtlar"""
    q = random.Random(n)
    m = mat_duz("kagit", "#efe9dc", 0.9)
    for i in range(n):
        kutu("kagit", (w, d, 0.0004), V((x + q.uniform(-0.003, 0.003), y + q.uniform(-0.003, 0.003), z + 0.0003 + i * 0.0006)), don + q.uniform(-0.05, 0.05), m, 0)


@kare("col-kurdu-kalemlik-3")
def _():
    # Çocuk masası: boya kalemleri
    masa("kayin", 0.40)
    duvar("mavi", 0.40)
    u = Urun("col-kurdu-kalemlik-3").koy(don=0)
    doldur(u, 7, 2, tur=(1,))
    cek(u, 7, 14, 85, 0.66, (-0.02, 0.04), 6, ek=[V((0, 0, 0.13))])
    p = ekran(0.80, 0.80)
    kagit_yigin(p.x, p.y, 0.25, 3)
    for i, (a, b) in enumerate(((-0.03, 0.02), (0.0, -0.012))):
        c = V((p.x + a, p.y + b, 0.0055))
        KL.kalem(c, c + V((0.10 * math.cos(1.1 + i * 0.7), 0.10 * math.sin(1.1 + i * 0.7), 0)), KALEM[2 + i * 5], 1, 0.12)
    oyuncak_kup(arkada(0.14, 0.1).x, 0.1, s=0.03)
    isik(16, 6, 0.06, olc=0.9)


@kare("col-kurdu-kalemlik-4")
def _():
    # Saksı: içinde sukulent
    masa("orta", 0.5)
    pencere_onu(0.6, tur="orta", x=0.2)
    u = Urun("col-kurdu-kalemlik-4").koy(don=-15)
    r = u.ic_r(u.boy.z * 0.85) - 0.001
    toprak(0, 0, u.boy.z * 0.80, r)
    sukulent(0, 0, u.boy.z * 0.80, r * 0.92)
    cek(u, -6, 14, 85, 0.68, (0, -0.02), 6)
    SK.sulama_kabi(V((arkada(0.90, 0.17).x, 0.17, 0)), 2.6, "#b98d45", 0.75)
    pencere_isigi(0.85, 1.15)


def sukulent(x, y, z, r=0.05, kat=7, renk="#7f9f86", uc="#b77a78", tohum=1, dik=0.0):
    """Ekeverya rozeti: altın açıyla dizilen etli, sivri uçlu yapraklar"""
    q = random.Random(tohum)
    m = mat_duz(f"etli{renk}", renk, 0.5, **{"Subsurface Weight": 0.2, "Sheen Weight": 0.25})
    nt = m.node_tree
    a = nt.nodes.new("ShaderNodeAttribute")
    a.attribute_name = "uc"
    k = nt.nodes.new("ShaderNodeMix")
    k.data_type = "RGBA"
    k.inputs[6].default_value, k.inputs[7].default_value = rgb(renk), rgb(uc)
    nt.links.new(a.outputs["Fac"], k.inputs["Factor"])
    nt.links.new(k.outputs[2], nt.nodes["Principled BSDF"].inputs["Base Color"])
    n = kat * 7
    for i in range(n):
        t = (i + 1) / n
        az, L = i * 2.39996, r * (0.22 + 0.80 * t ** 0.8)
        eg = math.radians(82 - 70 * t ** 0.9 + dik)
        R = Matrix.Translation((x, y, z + 0.010 + 0.012 * (1 - t))) @ Matrix.Rotation(az, 4, "Z") @ Matrix.Rotation(-eg, 4, "Y")

        def f(u, v, L=L, t=t):
            w = L * 0.36 * math.sin(math.pi * min(1, 0.10 + 0.9 * v) ** 1.35) ** 0.62 * (1 if v < 0.985 else 0.3)
            b = math.tau * u
            return R @ V((L * v, w * math.cos(b), w * 0.30 * math.sin(b) + 0.10 * L * v * v))
        o = yuzey("etli", 18, 16, f, m, True)
        at = o.data.attributes.new("uc", "FLOAT", "POINT")
        at.data.foreach_set("value", [max(0, (j // 18) / (len(o.data.vertices) // 18 - 1) - 0.72) * 2.6 if len(o.data.vertices) % 18 == 0 else 0.0 for j in range(len(o.data.vertices))])


@kare("col-kurdu-kalemlik-5")
def _():
    raf_goz("ceviz", 0.30, 0.19, "#5a6b62", 0.33, -0.42, 0.34)
    u = Urun("col-kurdu-kalemlik-5").koy(don=30)
    doldur(u, 6, 6)
    cek(u, 9, 7, 85, 0.66, (0, 0.03), 6, ek=[V((0, 0, 0.165))])
    dik_kitap(-0.075, 0.09, 6, 6, -1)
    seramik(0.13, 0.05, 0.045, "#cbb79c")
    isik(18, 6, 0.09)


# ---------------------------------------------------------------- KUM DALGASI KÂSE
def kase_r(u):
    """Kâsenin iç profili: z → yarıçap"""
    P = np.stack([np.hypot(u.V[:, 0], u.V[:, 1]), u.V[:, 2]], 1)
    zs = np.linspace(0.006, u.boy.z * 0.98, 24)
    rs = []
    for z in zs:
        k = np.abs(P[:, 1] - z) < 0.003
        rs.append(P[k, 0].min() if k.any() else np.nan)
    rs = np.array(rs)
    ok = ~np.isnan(rs) & (rs > 0.008)
    return lambda z: float(np.interp(z, zs[ok], rs[ok])) - 0.0045


def ic_taban(u, r=0.012):
    """Kabın iç tabanı (z)"""
    k = (np.hypot(u.V[:, 0], u.V[:, 1]) < r) & (u.V[:, 2] > 0.0008)
    return float(u.V[k, 2].max()) if k.any() else 0.003


@kare("kum-dalgasi-kase")
def _():
    masa("ceviz", 0.55)
    duvar("krem", 0.55)
    u = Urun("kum-dalgasi-kase-5").koy()
    r = [0.036, 0.034, 0.035, 0.033, 0.035]
    for i, c in enumerate(yigin(kase_r(u), r, 3, ic_taban(u))):
        elma(c, r[i] * 0.98, don=i * 1.7, yesil=i == 2)
    cek(u, 6, 20, 85, 0.68, (0, 0.0), 7, ek=[V((0, 0, 0.09))])
    okaliptus(arkada(0.13, 0.27).x, 0.27, "#cbb79c", 1.1)
    p = ekran(0.90, 0.28)
    kitaplar(p.x + 0.04, p.y + 0.05, -0.2, 3)
    isik(16, 5, 0.06)
    gunes(1.9)


@kare("kum-dalgasi-kase-2")
def _():
    # Giriş: anahtar tabağı
    masa("mese", 0.25)
    duvar("adacayi", 0.25)
    u = Urun("kum-dalgasi-kase-2").koy()
    t = ic_taban(u)
    anahtar(0.006, 0.004, 0.6, t + 0.0012)
    anahtar(-0.004, -0.008, 2.1, t + 0.0040, "#c9ccd1")
    halka(-0.012, 0.002, t + 0.0078, 0.013, 0.0011, rot=(0.15, 0.1, 0))
    cek(u, 8, 26, 85, 0.62, (0.0, -0.04), 7)
    p = arkada(0.14, 0.12)
    kuru_vazo(p.x, 0.12, "#e2d9c8", 0.85, boy=0.2)
    isik(14, 5, 0.03, olc=0.85)
    gunes(1.7, orta=(0, 0.1, 0.03))


@kare("kum-dalgasi-kase-3")
def _():
    # Mutfak tezgâhı: limonlar
    mutfak("mermer")
    u = Urun("kum-dalgasi-kase-3").koy()
    r = [0.027] * 7
    for i, c in enumerate(yigin(kase_r(u), r, 5, ic_taban(u))):
        limon(c, 0.0255, i * 1.3)
    cek(u, -6, 14, 85, 0.68, (0, -0.02), 7, ek=[V((0, 0, 0.150))])
    p = ekran(0.13, 0.86)
    limon(V((p.x, p.y, 0.024)), 0.0245, 0.6)
    bitki(arkada(0.90, 0.2).x, 0.2, 0.15, "feslegen", "#e2d9c8", r=0.05)
    isik(15, 5.5, 0.08, sag=True)


@kare("kum-dalgasi-kase-4")
def _():
    # Kum vazosu: konsolda, kuru otlarla
    masa("ceviz", 0.3)
    duvar("kil", 0.3)
    u = Urun("kum-dalgasi-kase-4").koy()
    pampas(V((0, 0, u.boy.z - 0.004)), 6, 0.26, max(0.012, u.ic_r(u.boy.z * 0.95) * 0.8), tohum=3)
    cek(u, 8, 7, 85, 0.72, (0.0, 0.0), 6, ek=[V((0, 0, u.boy.z + 0.10))])
    kitaplar(arkada(0.88, 0.12).x, 0.12, -0.15, 4)
    mum(arkada(0.13, 0.08).x, 0.08, 0.06, 0.028)
    isik(17, 5, 0.12)
    gunes(1.8)


@kare("kum-dalgasi-kase-5")
def _():
    # Yemek masasında, keten üstünde portakallar
    ortu("#9a9484", 0.6)
    duvar("tas", 0.9)
    u = Urun("kum-dalgasi-kase-5").koy(don=30)
    r = [0.034] * 6
    for i, c in enumerate(yigin(kase_r(u), r, 8, ic_taban(u))):
        portakal(c, 0.032, i * 1.1)
    cek(u, -8, 24, 85, 0.68, (-0.03, 0.02), 7, ek=[V((0, 0, 0.09))])
    p = ekran(0.90, 0.85)
    portakal(V((p.x, p.y, 0.031)), 0.0315, 0.8)
    p = ekran(0.88, 0.2)
    kadeh_yer(p.x, p.y)
    isik(15, 5, 0.05, sag=True)
    gunes(1.7, (0.75, -0.62, 0.62))


def kadeh_yer(x, y):
    from ev_duvar import kadeh_su
    kadeh_su(x, y)


# ---------------------------------------------------------------- DALGALI VAZO
@kare("dalgali-vazo")
def _():
    masa("ceviz", 0.35)
    duvar("adacayi", 0.35)
    u = Urun("dalgali-vazo-5").koy()
    laleler(V((0, 0, u.boy.z - 0.01)), 11, 0.17, u.ic_r(u.boy.z * 0.9) * 0.8, tohum=4)
    cek(u, 7, 8, 85, 0.8, (0.02, 0.0), 6, ek=[V((0, 0, u.boy.z + 0.15))])
    kitaplar(arkada(0.86, 0.13).x, 0.13, -0.15, 5)
    mum(arkada(0.12, 0.08).x, 0.08, 0.07, 0.032)
    isik(19, 6, 0.17, olc=1.1)
    gunes(2.0)


@kare("dalgali-vazo-2")
def _():
    masa("mese", 0.35)
    duvar("beyaz", 0.35)
    u = Urun("dalgali-vazo-2").koy()
    dallar(V((0, 0, u.boy.z - 0.01)), 0.24, 9, u.ic_r(u.boy.z * 0.9) * 0.75, 5, yap=1.3)
    cek(u, -8, 8, 85, 0.8, (-0.02, 0.0), 6, ek=[V((0, 0, u.boy.z + 0.17))])
    cerceve(arkada(0.12, 0.22).x, 0.24, 0.2, 0.27, 0.12)
    p = ekran(0.86, 0.88)
    kitaplar(p.x + 0.02, p.y + 0.02, 0.25, 6)
    isik(15, 5, 0.17, olc=1.1, sag=True)
    gunes(1.7, (0.75, -0.62, 0.62))


@kare("dalgali-vazo-3")
def _():
    pencere_onu(0.7, tur="mese", x=-0.2)
    u = Urun("dalgali-vazo-3").koy()
    laleler(V((0, 0, u.boy.z - 0.01)), 9, 0.17, u.ic_r(u.boy.z * 0.9) * 0.8, ("#efe6d2", "#e8c06a", "#f3efe4"), 9)
    cek(u, 6, 8, 85, 0.8, (0.02, 0.0), 5.6, ek=[V((0, 0, u.boy.z + 0.15))])
    kupa(arkada(0.13, 0.06).x, 0.06, 2.5, "#e4dac5")
    pencere_isigi(0.85, 1.3, 1.1)


@kare("dalgali-vazo-4")
def _():
    masa("orta", 0.3)
    duvar("kil", 0.3)
    u = Urun("dalgali-vazo-4").koy()
    pampas(V((0, 0, u.boy.z - 0.004)), 7, 0.30, u.ic_r(u.boy.z * 0.9) * 0.7, tohum=2)
    cek(u, 9, 7, 85, 0.78, (0, 0.0), 6, ek=[V((0, 0, u.boy.z + 0.14))])
    seramik(arkada(0.85, 0.09).x, 0.09, 0.055, "#e2d9c8")
    dik_kitap(arkada(0.06, 0.14).x, 0.16, 5, 7, 1, boy=(0.15, 0.2))
    isik(18, 6, 0.13)
    gunes(1.9)


@kare("dalgali-vazo-5")
def _():
    # Yemek masası, örtü üstünde; arkada salon
    ortu("#8f8a7c", 0.7)
    salon(2.4, "krem")
    u = Urun("dalgali-vazo-5").koy(don=20)
    dallar(V((0, 0, u.boy.z - 0.01)), 0.26, 10, u.ic_r(u.boy.z * 0.9) * 0.75, 8, ("#7f9a6a", "#93ab7a", "#6c8757"), yap=1.4)
    cek(u, -7, 10, 85, 0.8, (0, 0.0), 5, ek=[V((0, 0, u.boy.z + 0.18))])
    p = ekran(0.86, 0.86)
    seramik(p.x + 0.01, p.y + 0.03, 0.06, "#cbb79c")
    isik(17, 6, 0.17, olc=1.1, sag=True)


# ---------------------------------------------------------------- FOTO YAPBOZ
@kare("foto-yapboz")
def _():
    masa("ceviz", 0.4)
    duvar("krem", 0.4)
    u = Urun("foto-yapboz-5", ayakli=15).koy(don=10)
    cek(u, 6, 9, 85, 0.66, (0, 0.0), 6.5)
    okaliptus(arkada(0.10, 0.16).x, 0.16, "#cbb79c", 1.1)
    p = arkada(0.88, 0.14)
    zz = kitaplar(p.x + 0.02, 0.14, -0.2, 4)
    kupa(p.x + 0.02, 0.13, 0.5, "#e4dac5", zz, 0.036, 0.075)
    isik(15, 5, 0.09)
    gunes(1.9)


@kare("foto-yapboz-2")
def _():
    # Yarım kalmış gibi masada yatık: kahve, gözlük
    masa("mese", 0.7)
    u = Urun("foto-yapboz-2").koy(don=8)
    cek(u, 4, 52, 85, 0.72, (0, 0.0), 9)
    p = ekran(0.90, 0.12)
    kupa(p.x, p.y, 0.5, "#2f3a48")
    p = ekran(0.08, 0.90)
    gozluk(p.x, p.y, 0.4)
    isik(15, 6, 0.0, olc=1.1)
    gunes(2.0, orta=(0, 0, 0))


@kare("foto-yapboz-3")
def _():
    masa("koyu", 0.36)
    duvar("bal", 0.36)
    u = Urun("foto-yapboz-3", ayakli=15).koy(don=-10)
    cek(u, -8, 9, 85, 0.66, (0, 0.0), 6.5)
    dik_kitap(arkada(0.95, 0.2).x, 0.22, 5, 8, -1)
    bitki(arkada(0.11, 0.15).x, 0.15, 0.16, "zamia", "#e2d9c8", r=0.05)
    isik(16, 5.5, 0.09, sag=True)
    gunes(1.7, (0.75, -0.62, 0.62))


@kare("foto-yapboz-4")
def _():
    masa("kayin", 0.6)
    duvar("mavi", 0.6)
    u = Urun("foto-yapboz-4").koy(don=-8)
    cek(u, -6, 46, 85, 0.66, (0, 0.0), 9)
    p = ekran(0.88, 0.10)
    oyuncak_kup(p.x, p.y, s=0.03)
    p = ekran(0.10, 0.12)
    bitki(p.x - 0.01, p.y + 0.02, 0.10, "pilea", "#e2d9c8", r=0.036)
    isik(14, 6, 0.0)
    gunes(1.8, orta=(0, 0, 0))


@kare("foto-yapboz-5")
def _():
    raf_goz("mese", 0.36, 0.19, "#6d7f86", 0.36, -0.45, 0.34)
    u = Urun("foto-yapboz-5", ayakli=15).koy(don=-8)
    cek(u, -7, 7, 85, 0.68, (0, 0.0), 6.5)
    dik_kitap(-0.125, 0.09, 5, 9, -1)
    seramik(0.165, 0.05, 0.045, "#cbb79c")
    isik(19, 6.5, 0.09, sag=True)


# ---------------------------------------------------------------- FOTO KUTU
@kare("foto-kutu")
def _():
    masa("ceviz", 0.45)
    duvar("gul", 0.45)
    u = Urun("foto-kutu-5").koy(don=16)
    cek(u, 6, 24, 85, 0.62, (0, -0.02), 7)
    okaliptus(arkada(0.12, 0.2).x, 0.2, "#e2d9c8", 0.95)
    p = ekran(0.88, 0.25)
    mum(p.x, p.y, 0.05, 0.028)
    p = ekran(0.85, 0.88)
    kolye(p.x - 0.01, p.y)
    isik(14, 5, 0.04, olc=0.9)
    gunes(1.9, orta=(0, 0.1, 0.03))


def kolye(x, y, z=0.0, renk="#c9a35a", r=0.03):
    """İnce zincir kolye ve damla ucu"""
    q = random.Random(3)
    P = [V((x + r * (1 + 0.25 * math.sin(3 * a)) * math.cos(a), y + 0.62 * r * (1 + 0.2 * math.cos(2 * a)) * math.sin(a), z + 0.0007)) for a in (math.tau * i / 60 for i in range(60))]
    k = kure_ag(0.00085, mat_metal("altin", renk, 0.22))
    N = 150
    for i in range(N):
        t = i / N * 60
        a, b = P[int(t) % 60], P[(int(t) + 1) % 60]
        kopya("zincir", k, Matrix.Translation(a.lerp(b, t % 1)))
    k2 = kure_ag(0.0042, mat_duz("inci", "#efe6d8", 0.18, **{"Coat Weight": 0.6}))
    kopya("inci", k2, Matrix.Translation(P[45] + V((0, -0.0045, 0.0036))))


def kure_ag(r, m):
    return Y.kure_agi("kure", r, m, 24)


@kare("foto-kutu-2")
def _():
    # Takı kutusu: şifonyerde, kapağı açık
    masa("mermer", 0.4)
    duvar("krem", 0.4)
    u, k = acik_kutu("foto-kutu-2", (0.082, 0.052, 0.0), 58, 10)
    taki()
    cek([u, k], -6, 38, 85, 0.72, (0, 0.0), 8)
    p = ekran(0.12, 0.10)
    okaliptus(p.x, p.y + 0.02, "#cbb79c", 0.8, boy=0.15)
    p = ekran(0.80, 0.90)
    kolye(p.x, p.y)
    isik(12, 5, 0.03, olc=0.85)
    gunes(1.5, orta=(0, 0.1, 0.03))


def acik_kutu(ad, yer, egim, don):
    """Kapak dökümde kutunun üstünde eğik asılı: düzleştirilip kutunun arkasına yaslanır (resim öne bakar)"""
    def duz(l):
        m = {a["ad"]: v for a, v, _ in l}
        c = m["kapak2"].mean(0)
        n = np.linalg.svd(m["kapak2"] - c, full_matrices=False)[2][2]
        n = V((n if (c - m["kapak1"].mean(0)) @ n > 0 else -n).tolist())
        D = np.array(n.rotation_difference(V((0, 0, 1))).to_matrix(), dtype=np.float32)
        for i, (a, v, kr) in enumerate(l):
            l[i] = (a, (v - c) @ D.T, kr)
    u = Urun(ad, sec="govde").koy()
    k = Urun(ad, sec="kapak", on=duz).koy(yer[0], yer[1], yer[2], don, "dik", 90 - egim)
    return u, k


def taki():
    """Dört göze bırakılmış yüzük, inci, zincir ve küpeler"""
    t, g = 0.0024, 0.0215
    q = random.Random(4)
    kadife = mat_duz("kadife", "#e9dfd0", 0.95, **{"Sheen Weight": 0.6})
    for i in range(3):  # yüzük yastığı
        kutu("yastik", (0.036, 0.0105, 0.016), V((-g, g - 0.0115 + 0.0115 * i, t + 0.008)), 0, kadife, 0.0045)
    for x, y, c, tas in ((-0.010, 0, "#d2a955", "#c23a3a"), (0.007, 0, "#cfd2d6", "#dfe9f2"), (-0.002, 1, "#d2a955", None)):
        o = V((-g + x, g - 0.00575 + 0.0115 * y, t + 0.0175))
        halka(o.x, o.y, o.z, 0.0088, 0.0011, c, (math.radians(82), 0, 0.12))
        if tas:
            kopya("tas", kure_ag(0.0032, mat_duz(f"tas{tas}", tas, 0.05, **{"Coat Weight": 1.0})), Matrix.Translation(o + V((0, 0.0012, 0.0105))))
    inci = kure_ag(0.0029, mat_duz("inci", "#efe6d8", 0.16, **{"Coat Weight": 0.7}))
    for j, R in enumerate((0.0150, 0.0088)):
        n = int(math.tau * R / 0.0059)
        for i in range(n):
            a = math.tau * i / n + j
            kopya("inci", inci, Matrix.Translation((g + R * math.cos(a), g + R * math.sin(a) * 0.92, t + 0.0029 + 0.0004 * q.random())))
    z = kure_ag(0.00105, mat_metal("altin", "#c9a35a", 0.2))
    for i in range(900):
        a = i * 0.085
        R = 0.0125 + 0.0045 * math.sin(a * 0.31) + 0.0012 * math.sin(a * 2.7)
        kopya("zincir", z, Matrix.Translation((-g + R * math.cos(a), -g + R * math.sin(a), t + 0.001 + 0.0042 * i / 900 * (0.6 + 0.4 * math.sin(a * 1.3)))))
    for x, y, c in ((-0.008, 0.005, "#d2a955"), (0.006, 0.008, "#d2a955"), (0.001, -0.008, "#cfd2d6"), (0.011, -0.006, "#cfd2d6")):
        halka(g + x, -g + y, t + 0.0012, 0.0052, 0.0011, c, (0.12, 0.05, 0))


def makara(c, renk, r=0.0135, h=0.030):
    """Ahşap makarada iplik"""
    m = mat_duz("makara", "#c79a66", 0.55)
    silindir("makara", r, 0.0028, V(c), m, kose=40)
    silindir("makara", r, 0.0028, V(c) + V((0, 0, h - 0.0028)), m, kose=40)
    silindir("makaraDelik", 0.003, 0.0004, V(c) + V((0, 0, h - 0.0001)), mat_duz("delik", "#3a2617", 0.9), kose=20)
    N = 15

    def f(u, v):
        k = r * 0.86 + 0.0004 * math.cos(math.tau * v * N)
        return V(c) + V((k * math.cos(math.tau * u), k * math.sin(math.tau * u), 0.0028 + (h - 0.0056) * v))
    yuzey("ip", 40, N * 8, f, mat_duz(f"ip{renk}", renk, 0.75, **{"Sheen Weight": 0.4}), True)


def dugme(c, renk, r=0.0062, R=None):
    m = Matrix.Translation(c) @ (R or Matrix.Identity(4))
    mt = mat_duz(f"dgm{renk}", renk, 0.25, **{"Coat Weight": 0.5})
    h = halka(0, 0, 0.0022, r * 0.82, 0.0007, renk)
    h.data.materials[0] = mt
    P = [silindir("dugme", r, 0.0022, V((0, 0, 0)), mt, kose=32), h]
    for i in range(4):
        a = math.pi * (i + 0.5) / 2
        P.append(silindir("dugmeD", r * 0.12, 0.0004, V((r * 0.25 * math.cos(a), r * 0.25 * math.sin(a), 0.0020)), mat_duz("dugmeD", "#241c16", 0.9), kose=10))
    bpy.context.view_layer.update()
    for o in P:
        o.matrix_world = m @ o.matrix_world


@kare("foto-kutu-3")
def _():
    masa("orta", 0.45)
    duvar("adacayi", 0.45)
    # Dikiş kutusu: makaralar, düğmeler, katlı kumaşlar
    u, k = acik_kutu("foto-kutu-3", (0.03, 0.085, 0.0), 62, -7)
    q, t = random.Random(6), 0.0026
    for i, c in enumerate(("#c23a3a", "#2f6f8f", "#e2b23a", "#e9e2d4")):
        makara(V((-0.0625 + (i % 2 * 2 - 1) * 0.0148, (i // 2 * 2 - 1) * 0.0165, t)), c)
    for i in range(46):
        a, d = i * 2.4, 0.0215 * math.sqrt((i % 23 + 0.5) / 23)
        dugme(V((d * math.cos(a), 1.25 * d * math.sin(a), t + 0.0006 + (i // 23) * 0.0034)), q.choice(("#c23a3a", "#e9e2d4", "#2f6f8f", "#e2b23a", "#6b4a32", "#7f9a86")), q.uniform(0.0048, 0.0068), Matrix.Rotation(q.uniform(0, 0.24), 4, V((q.random() - 0.5, q.random() - 0.5, 0.01))))
    for i, c in enumerate(("#8aa0a8", "#d8b7a4", "#c9a45c", "#e9e2d4", "#a4553f")):
        kutu("kumas", (0.050 - 0.001 * (i % 2), 0.064, 0.0058), V((0.0625, 0.0005 * (i % 3), t + 0.003 + 0.0060 * i)), 0.02 * (i % 3 - 1), mat_duz(f"kms{i}", c, 0.95, **{"Sheen Weight": 0.5}), 0.0026)
    cek([u, k], -8, 36, 85, 0.80, (0, 0.0), 8)
    p = ekran(0.90, 0.88)
    makara(V((p.x, p.y, 0)), "#7f9a86")
    p = ekran(0.10, 0.90)
    dugme(V((p.x, p.y, 0.0002)), "#c23a3a", 0.0075)
    dugme(V((p.x + 0.02, p.y - 0.006, 0.0002)), "#e9e2d4", 0.0068)
    isik(14, 5, 0.03, sag=True)


@kare("foto-kutu-4")
def _():
    masa("koyu", 0.4)
    duvar("bal", 0.4)
    u = Urun("foto-kutu-4").koy(don=-14)
    cek(u, -8, 22, 85, 0.62, (0, 0.0), 7)
    kitaplar(arkada(0.88, 0.17).x + 0.02, 0.17, -0.2, 6)
    p = ekran(0.12, 0.84)
    halka(p.x, p.y, 0.0014, 0.0095, 0.0013, "#c9a35a")
    isik(15, 5, 0.04, sag=True)
    gunes(1.6, (0.75, -0.62, 0.62), orta=(0, 0.1, 0.03))


@kare("foto-kutu-5")
def _():
    # Hediye olarak: kurdele ve kart
    ortu("#cfc4ae", 0.6)
    duvar("mavi", 0.75)
    u = Urun("foto-kutu-5").koy(don=-20)
    cek(u, -6, 30, 85, 0.62, (0, -0.02), 7)
    p = ekran(0.86, 0.2)
    paket(p.x, p.y + 0.03, (0.13, 0.10, 0.06), -0.3, "#e6ddc9", kurdele="#c39a4a")
    p = ekran(0.12, 0.85)
    laleler_yatik(p.x, p.y)
    isik(14, 5, 0.03, olc=0.9, sag=True)


def laleler_yatik(x, y, n=3, don=0.5):
    """Masaya bırakılmış birkaç çiçek"""
    once = set(bpy.data.objects)
    laleler(V((0, 0, 0)), n, 0.2, 0.004, tohum=7, yaprak=False)
    R = Matrix.Translation((x, y - 0.12, 0.016)) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Rotation(math.radians(-88), 4, "X") @ Matrix.Diagonal((1, 0.12, 1, 1))
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - once:
        o.matrix_world = R @ o.matrix_world


# ---------------------------------------------------------------- LAV ÇATLAĞI ZAR TEPSİSİ
def zar(c, s=0.016, renk="#f3f1ea", nokta="#1b1b1f", don=0.0, ust=6, tohum=0):
    """Noktalı altı yüzlü zar"""
    q = random.Random(tohum + ust)
    o = kutu("zar", (s, s, s), V(c) + V((0, 0, s / 2)), don, mat_duz(f"zar{renk}", renk, 0.22, **{"Coat Weight": 0.5}), s * 0.12)
    o.modifiers["pah"].segments = 5
    m = mat_duz("nokta", nokta, 0.4)
    D = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    yan = [n for n in (1, 2, 3, 4, 5, 6) if n not in (ust, 7 - ust)]
    R = Matrix.Translation(V(c) + V((0, 0, s / 2))) @ Matrix.Rotation(don, 4, "Z")
    for yz, n in (((0, 0, 1), ust), ((0, -1, 0), yan[q.randrange(2)]), ((1, 0, 0), yan[2]), ((-1, 0, 0), yan[3])):
        F = R @ V(yz).to_track_quat("Z", "Y").to_matrix().to_4x4()
        for a, b in D[n]:
            k = silindir("nokta", s * 0.085, 0.0002, V((0, 0, 0)), m)
            k.matrix_world = F @ Matrix.Translation((a * s * 0.25, b * s * 0.25, s / 2 - 0.00005))


def cok_yuzlu(c, tur=20, r=0.011, renk="#b3322c", don=0.0):
    """D20 / D8 zar (sayısız, düz yüzlü)"""
    if tur == 20:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=4, ring_count=2, radius=r)
    o = bpy.context.active_object
    o.data.materials.append(mat_duz(f"dz{renk}", renk, 0.16, **{"Coat Weight": 0.6}))
    b = o.modifiers.new("pah", "BEVEL")
    b.width, b.segments = r * 0.06, 3
    n = o.data.polygons[0].normal
    R = V(n).rotation_difference(V((0, 0, -1))).to_matrix().to_4x4()
    d = abs((R @ o.data.vertices[o.data.polygons[0].vertices[0]].co).z)
    o.matrix_world = Matrix.Translation(V(c) + V((0, 0, d))) @ Matrix.Rotation(don, 4, "Z") @ R


def zarla(u, renkler, tohum=1, n=6, z=None):
    q = random.Random(tohum)
    k = (np.hypot(u.V[:, 0], u.V[:, 1]) < 0.03)
    z = z if z is not None else float(u.V[k, 2].max()) + 0.0003
    R = min(u.boy.x, u.boy.y) * 0.34
    P = []
    while len(P) < n:
        a, d = q.uniform(0, math.tau), R * math.sqrt(q.random())
        p = V((d * math.cos(a), d * math.sin(a), z))
        if all((p - o).length > 0.025 for o in P):
            P.append(p)
    for i, p in enumerate(P):
        c = renkler[i % len(renkler)]
        if i % 3 == 2:
            cok_yuzlu(p, 20, 0.0115, c, q.uniform(0, 6))
        elif i % 3 == 1 and i > 1:
            cok_yuzlu(p, 8, 0.011, c, q.uniform(0, 6))
        else:
            zar(p, 0.0155, c, "#1b1b1f" if c in ("#f3f1ea", "#f2c21a") else "#f3f1ea", q.uniform(0, 6), q.randint(1, 6), i)
    return z


@kare("lav-catlagi-zar-tepsisi")
def _():
    masa("koyu", 0.55)
    duvar("koyu", 0.8)
    u = Urun("lav-catlagi-zar-tepsisi-5").koy(don=0)
    zarla(u, ("#f3f1ea", "#1b1b1f", "#6d4aa8"), 3)
    cek(u, 8, 34, 85, 0.68, (0, 0.0), 8)
    p = ekran(0.88, 0.12)
    mum(p.x, p.y + 0.02, 0.06, 0.028)
    p = ekran(0.10, 0.90)
    oyun_karti(p.x, p.y, 0.5)
    isik(15, 5, 0.02, 0.2)


def oyun_karti(x, y, don=0.2, n=4, renk="#5a2a30"):
    """Arkası dönük, desensiz oyun kartları"""
    q = random.Random(n)
    a, b = mat_duz("kartK", "#e9e3d6", 0.5), mat_duz("kartA", renk, 0.45)
    for i in range(n):
        d = don + i * 0.16
        c = V((x + i * 0.012, y + i * 0.002, 0.0004 + i * 0.0006))
        kutu("kart", (0.063, 0.088, 0.0004), c, d, a, 0)
        kutu("kart", (0.055, 0.080, 0.0002), c + V((0, 0, 0.0002)), d, b, 0)


@kare("lav-catlagi-zar-tepsisi-2")
def _():
    ortu("#3f4a41", 0.7, sik=1500)
    duvar("yesil", 0.9)
    u = Urun("lav-catlagi-zar-tepsisi-2").koy()
    zarla(u, ("#c4202b", "#f3f1ea", "#2a6fd6"), 5, 7)
    cek(u, -8, 38, 85, 0.68, (0, 0.0), 8)
    p = ekran(0.10, 0.12)
    kupa(p.x, p.y, 2.5, "#8a4b2f")
    p = ekran(0.92, 0.90)
    zar(V((p.x, p.y, 0)), 0.016, "#c4202b", "#f3f1ea", 0.4, 5)
    isik(17, 6, 0.02, 0.22, True)


@kare("lav-catlagi-zar-tepsisi-3")
def _():
    masa("orta", 0.55)
    duvar("lacivert", 0.8)
    u = Urun("lav-catlagi-zar-tepsisi-3").koy(don=0)
    zarla(u, ("#1b1b1f", "#f2c21a", "#f3f1ea"), 8, 6)
    cek(u, 9, 36, 85, 0.68, (0, 0.0), 8)
    p = ekran(0.90, 0.14)
    kitaplar(p.x + 0.03, p.y + 0.03, -0.3, 7)
    p = ekran(0.09, 0.90)
    oyun_karti(p.x, p.y, 0.3, 3, "#2f4a6a")
    isik(15, 5, 0.02, 0.2)


@kare("lav-catlagi-zar-tepsisi-4")
def _():
    masa("ceviz", 0.55)
    duvar("mavi", 0.8)
    u = Urun("lav-catlagi-zar-tepsisi-4").koy()
    zarla(u, ("#f2c21a", "#f3f1ea", "#c4202b"), 11, 5)
    cek(u, -10, 34, 85, 0.68, (0, 0.0), 8)
    p = ekran(0.10, 0.14)
    kupa(p.x, p.y, 2.6, "#e4dac5")
    p = ekran(0.90, 0.86)
    dolma(V((p.x - 0.04, p.y - 0.03, 0.005)), V((p.x + 0.04, p.y + 0.04, 0.005)))
    isik(15, 5, 0.02, 0.2, True)
    gunes(1.2, (0.75, -0.62, 0.62), orta=(0, 0, 0))


@kare("lav-catlagi-zar-tepsisi-5")
def _():
    masa("mese", 0.55)
    duvar("kil", 0.8)
    u = Urun("lav-catlagi-zar-tepsisi-5").koy(don=30)
    zarla(u, ("#1b1b1f", "#f3f1ea", "#f2c21a"), 14, 7)
    cek(u, 6, 52, 85, 0.70, (0, 0.0), 9)
    p = ekran(0.90, 0.10)
    zar(V((p.x, p.y, 0)), 0.016, "#1b1b1f", "#f3f1ea", 0.4, 3)
    p = ekran(0.03, 0.97)
    oyun_karti(p.x, p.y, 0.7, 4)
    isik(14, 5, 0.02)
    gunes(1.8, orta=(0, 0, 0))


# ---------------------------------------------------------------- İSİMLİ ANAHTARLIK
@kare("isimli-anahtarlik")
def _():
    # Girişte: seramik tabak ve anahtarlar
    masa("mese", 0.3)
    duvar("krem", 0.3)
    u = Urun("isimli-anahtarlik-5").koy(0, 0, 0, 14)
    takili(u)
    cek(u, 6, 36, 85, 0.62, (0.14, 0.0), 8)
    p = ekran(0.80, 0.18)
    seramik(p.x + 0.015, p.y + 0.03, 0.055, "#8f9a86")
    p = ekran(0.16, 0.12)
    kuru_vazo(p.x, p.y + 0.06, "#cbb79c", 0.8, boy=0.2)
    isik(12, 5, 0.0, olc=0.75)
    gunes(1.9, orta=(0, 0, 0))


def delik(u):
    """Anahtarlık deliğinin ortası (yerel, m): levhanın kapalı iç halkalarından en yuvarlağı"""
    t = max((v for k, v in u.v.items() if k.startswith("G")), key=len, default=u.V).reshape(-1, 3, 3)
    zu = u.V[:, 2].min()
    t = t[(np.abs(t[:, :, 2] - zu) < 2e-5).all(1)]
    k = lambda p: (round(float(p[0]) * 1e6), round(float(p[1]) * 1e6))
    kn = set()
    for q in t:
        for a, b in ((0, 1), (1, 2), (2, 0)):
            kn.add((k(q[a]), k(q[b])))
    son = {p: q for p, q in kn if (q, p) not in kn}
    en = None
    while son:
        p0 = next(iter(son))
        l, p = [], p0
        while p in son:
            l.append(p)
            p = son.pop(p)
        L = np.array(l, dtype=float) * 1e-6
        if len(L) < 8:
            continue
        c = (L.min(0) + L.max(0)) / 2
        d = np.hypot(*(L - c).T)
        if d.max() < 0.006 and d.std() / d.mean() < 0.12 and (en is None or d.mean() > en[1]):
            en = (c, float(d.mean()))
    return en


def takili(u, aci=None, n=2, tohum=0):
    """Halka deliğe geçer, anahtarlar halkada: hepsi masada yatar"""
    d = delik(u)
    assert d, "delik yok"
    c, r = d
    m = u.V[:, :2].mean(0)
    yon = V((c[0] - m[0], c[1] - m[1], 0)).normalized()
    R = 0.0125
    p = u.yer(c[0], c[1], 0)
    yd = (u.R.to_3x3() @ yon).normalized()
    o = p + yd * (R - 0.0008)
    e = u.boy.z
    h = halka(0, 0, 0, R, 0.0009)
    # Halka levhanın üstünden aşıp altından geçer: hafif yatık
    yan = V((0, 0, 1)).cross(yd)
    h.matrix_world = Matrix.Translation(o + V((0, 0, 0.0028))) @ Matrix.Rotation(math.radians(13), 4, yan)
    h2 = halka(0, 0, 0, R, 0.0009)
    h2.matrix_world = Matrix.Translation(V((0, 0, 0.0014))) @ h.matrix_world
    a0 = math.atan2(yd.y, yd.x)
    for i in range(n):
        a = a0 + (0.45 if i else -0.4) + 0.1 * tohum
        uc = o + V((math.cos(a), math.sin(a), 0)) * (R + 0.0006)
        k = anahtar(0, 0, 0, 0, "#c3a25c" if i else "#c9ccd1")
        k.matrix_world = Matrix.Translation(uc + V((0, 0, 0.0003 + i * 0.0022))) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((0.0195, 0, 0))
    return o


@kare("isimli-anahtarlik-2")
def _():
    masa("ceviz", 0.6)
    u = Urun("isimli-anahtarlik-2").koy(0, 0, 0, -10)
    takili(u)
    cek(u, -6, 48, 85, 0.56, (0.0, -0.16), 9)
    p = ekran(0.10, 0.10)
    laleler_yatik(p.x - 0.02, p.y + 0.09, 3, -0.6)
    isik(12, 5, 0.0, olc=0.75, sag=True)
    gunes(1.7, (0.75, -0.62, 0.62), orta=(0, 0, 0))


@kare("isimli-anahtarlik-3")
def _():
    # Çanta etiketi: keten çantanın sapında
    k = mat_kumas("canta", "#5f6b66", 700, 1.0, 0.2)
    yuzey("canta", 200, 200, lambda a, b: V(((a - 0.5) * 0.7, 0.004 * noise.noise(V((a * 5, b * 5, 1))) + 0.0012 * noise.noise(V((a * 20, b * 22, 4))), (b - 0.62) * 0.7)), k)
    for z in (0.066, 0.058):
        for i in range(-60, 60):
            cubuk("dikis", V((i * 0.0056, -0.0045, z)), V((i * 0.0056 + 0.0036, -0.0045, z)), 0.0005, mat_duz("dikis", "#d9cdb8", 0.9), 6)
    ay = mat_duz("deri", "#7a4a2a", 0.5)
    kutu("askiYama", (0.05, 0.004, 0.07), V((-0.012, -0.004, 0.105)), 0, ay, 0.0015)
    u = Urun("isimli-anahtarlik-3")
    d = delik(u)
    u.koy(0, -0.012, -0.03, 0, "dik", R=Matrix.Rotation(math.radians(90), 3, "X") @ Matrix.Rotation(math.radians(-84), 3, "Z"), capa="alt")
    q = u.yer(d[0][0], d[0][1], u.boy.z / 2)
    u.koy(-0.012 - (q.x - 0), -0.012, 0.072 - (q.z - u.mn.z) - 0.0, 0, "dik", R=Matrix.Rotation(math.radians(90), 3, "X") @ Matrix.Rotation(math.radians(-84), 3, "Z"), capa="alt")
    q = u.yer(d[0][0], d[0][1], u.boy.z / 2)
    halka(q.x, q.y + 0.004, q.z + 0.0115, 0.0125, 0.0010, rot=(0, math.radians(90), math.radians(20)))
    halka(q.x, -0.0065, q.z + 0.026, 0.009, 0.0016, "#b98d45", rot=(math.radians(90), 0, 0))
    cek(u, 10, 2, 85, 0.6, (0, -0.06), 8)
    isik_alan("ana", V((-0.8, -0.7, 0.6)), V((0, 0, 0)), 0.4, 8, (1.0, 0.93, 0.84))
    isik_alan("dolgu", V((0.9, -0.9, 0.1)), V((0, 0, 0)), 0.9, 3, (0.94, 0.965, 1.0))
    dunya_isigi(0.25, 0.6)


@kare("isimli-anahtarlik-4")
def _():
    kutu("tezgah", (3, 1.6, 0.03), V((0, 0, -0.015)), 0, masa_mat("mermer"), 0.004)
    u = Urun("isimli-anahtarlik-4").koy(0, 0, 0, 12)
    takili(u)
    cek(u, 6, 46, 85, 0.60, (0.14, 0.0), 9)
    p = ekran(0.88, 0.14)
    kupa(p.x + 0.01, p.y + 0.01, 0.6, "#8a4b2f")
    isik(10, 4.5, 0.0, olc=0.75)
    gunes(1.4, orta=(0, 0, 0))


@kare("isimli-anahtarlik-5")
def _():
    # Duvardaki askıda
    duvar("adacayi", 0.0)
    ah = masa_mat("ceviz")
    kutu("aski", (0.34, 0.018, 0.05), V((0.03, -0.009, 0.055)), 0, ah, 0.003)
    p_ = mat_metal("pirinc", "#b48a45", 0.28)
    u = Urun("isimli-anahtarlik-5")
    d = delik(u)
    T = Matrix.Rotation(math.radians(90), 3, "X") @ Matrix.Rotation(math.radians(-90 if d[0][0] < 0 else 90), 3, "Z")
    u.koy(0, -0.030, 0, 0, "dik", R=T, capa="alt")
    q = u.yer(d[0][0], d[0][1], u.boy.z / 2)
    u.koy(-q.x, -0.030, 0.0245 - q.z, 0, "dik", R=T, capa="alt")
    for x in (-0.085, 0.0, 0.085, 0.17):
        cubuk("kanca", V((x, -0.018, 0.045)), V((x, -0.036, 0.045)), 0.0028, p_)
        cubuk("kanca", V((x, -0.036, 0.0445)), V((x, -0.036, 0.055)), 0.0028, p_)
    halka(0, -0.030, 0.0360, 0.0125, 0.0010, rot=(0, math.radians(90), math.radians(12)))
    h = halka(0.085, -0.030, 0.0360, 0.0125, 0.0010, rot=(0, math.radians(90), math.radians(-10)))
    k = anahtar(0, 0, 0, 0)
    k.matrix_world = Matrix.Translation((0.085, -0.030, 0.0215 - 0.0195)) @ Matrix.Rotation(math.radians(90), 4, "X") @ Matrix.Rotation(math.radians(-86), 4, "Z")
    cek(u, 9, 2, 85, 0.60, (-0.06, -0.16), 9)
    isik_alan("ana", V((-0.9, -0.55, 0.6)), V((0, 0, 0)), 0.35, 8, (1.0, 0.93, 0.84))
    isik_alan("dolgu", V((0.9, -0.9, 0.1)), V((0, 0, 0)), 0.9, 2.6, (0.94, 0.965, 1.0))
    dunya_isigi(0.25, 0.6)
    gunes(1.6, orta=(0, 0, 0), aralik=0.22)


# ---------------------------------------------------------------- LABİRENT KUTU
def parca(u, ad):
    return [o for k, o in u.p.items() if k.startswith(ad)]


@kare("labirent-kutu")
def _():
    masa("ceviz", 0.45)
    duvar("bal", 0.45)
    u = Urun("labirent-kutu-5").koy(don=20)
    cek(u, 7, 14, 85, 0.62, (0, 0.0), 6)
    p = ekran(0.86, 0.36)
    paket(p.x + 0.01, p.y + 0.05, (0.12, 0.10, 0.07), -0.25, "#e6ddc9", kurdele="#a3161c")
    p = ekran(0.13, 0.55)
    mum(p.x, p.y + 0.04, 0.05, 0.024)
    isik(13, 5, 0.05, olc=0.85)
    gunes(1.7, orta=(0, 0.1, 0.05))


@kare("labirent-kutu-2")
def _():
    masa("mese", 0.45)
    pencere_onu(0.6, tur="mese", x=0.2)
    u = Urun("labirent-kutu-5").koy(don=-25)
    cek(u, -7, 14, 85, 0.62, (0, 0.0), 6)
    p = ekran(0.92, 0.94)
    kart_zarf(p.x + 0.02, p.y - 0.015, 0.3)
    bitki(arkada(0.13, 0.12).x, 0.12, 0.13, "pilea", "#e2d9c8", r=0.042)
    pencere_isigi(0.85, 1.1)


def kart_zarf(x, y, don=0.2, renk="#cbb08a"):
    k = mat_duz("zarf", renk, 0.85)
    kutu("zarf", (0.12, 0.085, 0.0012), V((x, y, 0.0007)), don, k, 0.0003)
    R = Matrix.Translation((x, y, 0.0014)) @ Matrix.Rotation(don, 4, "Z")
    yuzey("kapak", 2, 2, lambda u, v: R @ V(((u - 0.5) * 0.118 * (1 - v), 0.0415 - 0.045 * v, 0.0002 + 0.0006 * v)), mat_duz("zarf2", "#bfa27a", 0.85))


@kare("labirent-kutu-3")
def _():
    masa("koyu", 0.45)
    duvar("lacivert", 0.45)
    u = Urun("labirent-kutu-2").koy(don=15)
    cek(u, 8, 12, 85, 0.68, (0, 0.0), 6)
    kitaplar(arkada(0.88, 0.14).x + 0.03, 0.14, -0.2, 5)
    p = ekran(0.12, 0.95)
    kart_zarf(p.x - 0.02, p.y - 0.03, -0.3)
    isik(15, 5.5, 0.06, olc=0.9)
    gunes(1.3, orta=(0, 0.1, 0.05))


@kare("labirent-kutu-4")
def _():
    # Yüzük kutusu
    ortu("#d9cdb8", 0.6)
    duvar("gul", 0.75)
    u = Urun("labirent-kutu-3").koy(don=-18)
    cek(u, -8, 24, 85, 0.56, (0, 0.0), 7)
    p = ekran(0.80, 0.82)
    halka(p.x, p.y, 0.0014, 0.0092, 0.0013, "#c9a35a")
    halka(p.x + 0.014, p.y + 0.006, 0.0014, 0.0085, 0.0013, "#c9ccd1")
    p = ekran(0.12, 0.86)
    laleler_yatik(p.x, p.y + 0.05, 3, 0.4)
    isik(12, 5, 0.02, olc=0.8, sag=True)


@kare("labirent-kutu-5")
def _():
    masa("orta", 0.45)
    duvar("adacayi", 0.45)
    u = Urun("labirent-kutu-4").koy(don=10)
    cek(u, 9, 14, 85, 0.84, (0, 0.0), 6)
    p = ekran(0.12, 0.42)
    kupa(p.x, p.y + 0.05, 2.5, "#e4dac5")
    kitaplar(arkada(0.95, 0.17).x + 0.02, 0.17, -0.2, 5)
    isik(14, 5, 0.05, olc=0.9)
    gunes(1.7, orta=(0, 0.1, 0.05))


# ---------------------------------------------------------------- SÜREKLİ TAKVİM
def takvim(n, don=8):
    return Urun(f"surekli-takvim-{n}").koy(don=don)


@kare("surekli-takvim")
def _():
    masa("ceviz", 0.4)
    duvar("krem", 0.4)
    u = takvim(5, 10)
    cek(u, 6, 10, 85, 0.68, (0.02, 0.0), 6)
    p = ekran(0.12, 0.60)
    kupa(p.x, p.y + 0.02, 2.5, "#8a4b2f")
    bitki(arkada(0.90, 0.17).x, 0.17, 0.15, "pilea", "#cbb79c", r=0.05)
    p = ekran(0.86, 0.90)
    defter(p.x + 0.085, p.y - 0.05, 0.35, "#3b4f45")
    isik(14, 5, 0.08)
    gunes(1.8)


@kare("surekli-takvim-2")
def _():
    masa("mese", 0.5)
    pencere_onu(0.6, tur="mese", x=0.2)
    u = takvim(5, -12)
    cek(u, -8, 10, 85, 0.68, (0, 0.0), 6)
    kitaplar(arkada(0.10, 0.12).x - 0.02, 0.12, 0.2, 3)
    kupa(arkada(0.92, 0.10).x, 0.10, 0.5, "#2f3a48")
    pencere_isigi(0.8, 1.15)


@kare("surekli-takvim-3")
def _():
    # Ofis: arkada ekran
    masa("koyu", 0.7)
    duvar("gri", 0.9)
    u = takvim(2, 10)
    cek(u, 7, 9, 85, 0.68, (0, 0.0), 5.6)
    MS.monitor(0.34, 0.42)
    kuru = ekran(0.12, 0.80)
    dolma(V((kuru.x - 0.03, kuru.y - 0.02, 0.005)), V((kuru.x + 0.02, kuru.y + 0.09, 0.005)))
    isik(16, 6, 0.08)


@kare("surekli-takvim-4")
def _():
    masa("koyu", 0.4)
    duvar("yesil", 0.4)
    u = takvim(3, -10)
    cek(u, -8, 10, 85, 0.68, (0, 0.0), 6)
    dik_kitap(arkada(0.95, 0.2).x, 0.22, 5, 4, -1)
    p = ekran(0.12, 0.62)
    mum(p.x, p.y + 0.05, 0.07, 0.026)
    isik(17, 5.5, 0.08, sag=True)
    gunes(1.6, (0.75, -0.62, 0.62))


@kare("surekli-takvim-5")
def _():
    # Mutfak rafı
    mutfak("mese", y=0.26, tahta=False)
    u = takvim(4, 8)
    cek(u, 7, 10, 85, 0.62, (0, 0.0), 6)
    bitki(arkada(0.13, 0.1).x, 0.1, 0.11, "feslegen", "#e2d9c8", r=0.038)
    p = ekran(0.87, 0.55)
    kupa(p.x, p.y + 0.04, 0.5, "#e4dac5")
    isik(14, 5.5, 0.05, olc=0.85)
