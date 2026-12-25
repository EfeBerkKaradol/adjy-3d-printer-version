# -*- coding: utf-8 -*-
"""Saksı, atölye, maket, çekmece ve yerde duran ürünlerin ev sahneleri (bkz. ev_kareler.py)"""
from ev_ortak import *  # noqa: F401,F403
from ev_ortak import AL, DS, KL, MS, SK
from ev_duvar import ayicik, kadeh_su, kuru_vazo, okaliptus, oyuncak_kup, seramik, yalayan
from ev_masa import kagit_yigin, sukulent
from ev_yilbasi import fiyonk, kadeh, paket, servis


# ---------------------------------------------------------------- SAKSI
def saksi(n, don=0, bitki_="sapli", boy=0.22, x=0, y=0, tohum=3, z=0.0):
    u = Urun(f"saksi-{n}").koy(x, y, z, don)
    zt = u.boy.z * 0.88
    r = u.ic_r(zt) or min(u.boy.x, u.boy.y) * 0.43
    toprak(x, y, z + zt, r * 0.995)
    b = yesillik(bitki_, boy, tohum)
    b.location = (x, y, z + zt)
    return u


@kare("saksi")
def _():
    masa("ceviz", 0.4)
    duvar("krem", 0.4)
    u = saksi(5, 0, "sapli", 0.24)
    cek(u, 7, 10, 85, 0.86, (-0.02, 0.0), 6, ek=[V((0, 0, u.boy.z + 0.21))])
    zz = kitaplar(arkada(0.90, 0.14).x, 0.14, -0.2, 4)
    kupa(arkada(0.91, 0.14).x, 0.13, 0.5, "#e4dac5", zz)
    p = ekran(0.13, 0.80)
    SK.sulama_kabi(V((p.x - 0.03, p.y + 0.08, 0)), 0.4, "#b98d45", 0.7)
    isik(19, 6, 0.16, olc=1.15)
    gunes(2.0)


@kare("saksi-2")
def _():
    pencere_onu(0.7, tur="mese", x=-0.2)
    u = saksi(2, 20, "pilea", 0.17)
    cek(u, -7, 10, 85, 0.86, (0.02, 0.0), 5.6, ek=[V((0, 0, u.boy.z + 0.16))])
    kitaplar(arkada(0.10, 0.10).x, 0.10, 0.2, 7)
    pencere_isigi(0.85, 1.25, 1.15)


@kare("saksi-3")
def _():
    masa("koyu", 0.36)
    duvar("yesil", 0.36)
    u = saksi(3, 0, "zamia", 0.24, tohum=5)
    cek(u, -8, 10, 85, 0.86, (0.02, 0.0), 6, ek=[V((0, 0, u.boy.z + 0.22))])
    dik_kitap(arkada(0.02, 0.16).x, 0.18, 6, 5, 1)
    mum(arkada(0.90, 0.09).x, 0.09, 0.08, 0.032)
    isik(21, 6.5, 0.15, olc=1.15, sag=True)
    gunes(1.7, (0.75, -0.62, 0.62))


@kare("saksi-4")
def _():
    # Salonda yerde
    kutu("parke", (6, 6, 0.02), V((0, 0, -0.01)), 0, mat_ahsap("parke", *AHSAP["mese"], 0.12, derz=0.12), 0)
    duvar("adacayi", 0.55)
    kutu("supurgelik", (6, 0.016, 0.09), V((0, 0.542, 0.045)), 0, mat_duz("supur", "#e6dfd2", 0.45), 0.004)
    u = saksi(4, 0, "pasa", 0.42)
    cek(u, 8, 9, 85, 0.88, (0.0, 0.0), 6, ek=[V((0, 0, u.boy.z + 0.36))])
    DS.koltuk(arkada(0.98, 0.25).x + 0.28, 0.15, 0.0, -0.6, "#cbb79c")
    isik(30, 9, 0.25, olc=1.5)
    gunes(2.0, orta=(0, 0.3, 0.2), aralik=0.5)


@kare("saksi-5")
def _():
    mutfak("mermer", y=0.34)
    u = saksi(5, 40, "feslegen", 0.17)
    cek(u, 7, 11, 85, 0.86, (0, 0.0), 6, ek=[V((0, 0, u.boy.z + 0.16))])
    p = ekran(0.88, 0.84)
    limon(V((p.x, p.y, 0.026)), 0.026, 0.5)
    limon(V((p.x - 0.05, p.y + 0.05, 0.026)), 0.026, 1.7)
    isik(18, 6.5, 0.15, olc=1.15)


# ---------------------------------------------------------------- KELEPÇE ASKILIK
def kelepce(n, tur="ceviz", duvar_="kum", yaw=-42, egim=8, dol=0.62, kay=(-0.05, 0.08), kal=0.016, sus=1):
    """Masanın sağ kenarına sıkılı: tabla −X'e uzanır"""
    ham = {}

    def bak_(l):
        ham["l"] = l
    u = Urun(f"kelepce-askilik-{n}", haricRenk=("#c8a97e",), esle={"#d9381e": "#c4202b"})
    b = Urun(f"kelepce-askilik-{n}", baglam=True, boyut=lambda s, a: a.get("renk", "").lower() == "#c8a97e")
    # Önizleme tablasının kendi konumu: aynı döküm ekseninde
    fark = b.kay - u.kay
    ust = float(b.V[:, 2].max() + fark[2])
    alt = float(b.V[:, 2].min() + fark[2])
    kx = float(b.V[:, 0].max() + fark[0])
    for o in b.p.values():
        o.hide_render = True
    u.koy(0, 0, 0, 0)
    ah = masa_mat(tur)
    m = kutu("masa", (0.8, 1.7, ust - alt - 0.0004), V((kx - 0.4, 0.60, (ust + alt) / 2)), 0, ah, 0.002)
    ay = mat_duz("ayak", "#1f2023", 0.4, Metallic=0.5)
    kutu("ayak", (0.035, 0.035, 0.75), V((kx - 0.06, 1.38, alt - 0.375)), 0, ay, 0.002)
    kutu("duvar", (0.1, 8, 4), V((kx - 0.86, 0.5, 0)), 0, mat_duvar("duvar", DUVAR[duvar_]), 0)
    kutu("parke", (7, 7, 0.02), V((0, 0.5, ust - 0.75)), 0, mat_ahsap("parke", *AHSAP["orta"], derz=0.13), 0)
    cek(u, yaw, egim, 85, dol, kay, 7)
    if sus:
        kitaplar(kx - 0.42, 0.55, 1.4, 3 + sus, ust)
        kupa(kx - 0.17, 0.30, 0.8, ("#d9cfbd", "#2f3a48", "#8a4b2f")[sus % 3], ust)
        bitki(kx - 0.52, 0.10, 0.2, "zamia", "#e2d9c8", ust, 0.055)
    isik_alan("ana", V((0.55, -1.35, 0.85)), V((0, 0, 0)), 0.5, 21, (1.0, 0.93, 0.84))
    isik_alan("dolgu", V((1.4, 0.2, 0.1)), V((0, 0, 0)), 0.9, 8, (0.94, 0.965, 1.0))
    isik_alan("kontur", V((-0.4, 0.9, 0.9)), V((0, 0, 0)), 0.5, 7, SICAK)
    dunya_isigi(0.32, 0.6)
    return u, ust, kx


def govde_kose(u):
    """Kelepçe gövdesinin dünya köşeleri"""
    k = max(u.v, key=lambda a: float(np.ptp(u.v[a][:, 0])))
    return (u.v[k] @ np.array(u.R.to_3x3(), dtype=np.float32).T) + np.array(u.R.translation, dtype=np.float32)


@kare("kelepce-askilik")
def _():
    u, ust, kx = kelepce(5, dol=0.35, kay=(-0.10, 0.50))
    O.kulaklik([({}, govde_kose(u), None)], np)


def kablo_halkasi(c, n=5, R=0.055, r=0.0028, renk="#e4dac5", tohum=1):
    """Kancaya asılı, sarılmış kablo: y–z düzleminde, tepesi c'de"""
    q = random.Random(tohum)
    P = []
    for i in range(n * 24 + 1):
        a = math.tau * i / 24
        k = R * (1 + 0.05 * math.sin(i * 0.37 + tohum))
        P.append(V((c.x + 0.007 * math.sin(i * 0.21) , c.y + k * 0.8 * math.sin(a), c.z - k * 1.25 + k * 1.25 * math.cos(a))))
    kurdele_ip(P, r, renk)
    return P


def kanca(u):
    """Alt kancanın oluğu (dünya): en alçak noktasının üstü"""
    g = govde_kose(u)
    g = g[g[:, 0] > g[:, 0].max() - 0.034]  # yalnız kancanın olduğu uç
    z = g[:, 2].min()
    d = g[g[:, 2] < z + 0.003]
    return V((float(d[:, 0].mean()), float(d[:, 1].mean()), float(z) + 0.0095))


@kare("kelepce-askilik-2")
def _():
    # Derin kanca: çanta sapı
    u, ust, kx = kelepce(2, "mese", "adacayi", -38, 6, 0.54, (-0.05, 0.12), sus=2)
    k = kanca(u)
    m = mat_kumas("sap", "#7a4a2a", 900, 0.5, 0.1)
    for dx in (-0.006, 0.007):
        def f(a, b, dx=dx):
            t = (b - 0.5) * 2
            y = 0.075 * math.copysign(abs(t) ** 0.6, t)
            z = -0.24 * abs(t) ** 1.7
            return V((k.x + dx + (a - 0.5) * 0.012, k.y + y, k.z + 0.003 + abs(dx) * 0.2 + z))
        o = yuzey("sap", 6, 90, f, m)
        o.modifiers.new("k", "SOLIDIFY").thickness = 0.003
    c = mat_kumas("canta", "#cdbb9c", 700, 1.0, 0.2)
    yumusak(kutu("canta", (0.09, 0.30, 0.34), V((k.x, k.y, k.z - 0.24 - 0.155)), 0, c, 0.035))


@kare("kelepce-askilik-3")
def _():
    u, ust, kx = kelepce(3, "koyu", "tas", -44, 9, 0.62, (-0.04, 0.10), sus=3)
    kablo_halkasi(kanca(u) + V((0, 0, 0.002)), 5, 0.05, 0.0028, "#2a6fd6")


@kare("kelepce-askilik-4")
def _():
    # Üst beşikte sarılı kablo
    u, ust, kx = kelepce(4, "kayin", "mavi", -36, 10, 0.60, (-0.02, 0.14), sus=1)
    g = govde_kose(u)
    b = g[(g[:, 0] > kx + 0.012) & (g[:, 0] < g[:, 0].max() - 0.014)]
    kablo_halkasi(V((float(b[:, 0].max()), float(b[:, 1].mean()), float(b[:, 2].max()) + 0.0045)), 4, 0.05, 0.0028, "#c4202b", 2)


@kare("kelepce-askilik-5")
def _():
    u, ust, kx = kelepce(5, "orta", "gri", -48, 7, 0.60, (-0.04, 0.10), sus=2)
    kablo_halkasi(kanca(u) + V((0, 0, 0.002)), 4, 0.055, 0.003, "#e4dac5", 3)


# ---------------------------------------------------------------- PCB KUTUSU
def kesim_alti(x=0, y=0, w=0.6, d=0.42, don=0.0, renk="#2d5a4c"):
    """Kesim altlığı: ızgaralı, yazısız"""
    m = mat_duz("altlik", renk, 0.55)
    nt = m.node_tree
    g = nt.nodes.new("ShaderNodeTexCoord")
    t = nt.nodes.new("ShaderNodeTexBrick")
    t.offset, t.squash = 0.0, 1.0
    for k, v in (("Color1", rgb(renk)), ("Color2", rgb(renk)), ("Mortar", rgb("#9db8a8")), ("Scale", 1.0), ("Mortar Size", 0.0004), ("Mortar Smooth", 0.2), ("Brick Width", 0.02), ("Row Height", 0.02)):
        t.inputs[k].default_value = v
    nt.links.new(g.outputs["Object"], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    o = kutu("altlik", (w, d, 0.003), V((x, y, 0.0015)), don, m, 0.001)
    return 0.003


def tornavida(x, y, don, z=0.0, renk="#c4202b"):
    R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z")
    s, p = mat_metal("celik", "#c9ccd1", 0.2), mat_duz("sapT", renk, 0.3, **{"Coat Weight": 0.4})
    a = lambda d, h=0.0085: R @ V((d, 0, h))
    cubuk("tSap", a(0), a(0.07), 0.0085, p, 6)
    cubuk("tSap", a(0.07), a(0.082), 0.0055, p, 24)
    cubuk("tMil", a(0.08), a(0.165), 0.0021, s, 16)


def usb_kablo(P, renk="#e4e0d6", r=0.0021):
    kurdele_ip([V(p) for p in P], r, renk)


def pcb(n, kapak="kapali", don=20, x=0, y=0, z=0.0):
    """kapak: kapali | yan (kutunun yanında, içi görünsün)"""
    l = lambda s, a: a.get("renk", "").lower() in ("#424854", "#1c1e22")
    g = Urun(f"pcb-kutu-{n}", boyut=lambda s, a: not l(s, a))
    k = Urun(f"pcb-kutu-{n}", boyut=lambda s, a: a.get("renk", "").lower() == "#424854")
    v = Urun(f"pcb-kutu-{n}", boyut=lambda s, a: a.get("renk", "").lower() == "#1c1e22")
    g.koy(x, y, z, don)
    if kapak == "kapali":
        kt = float(max(q[:, 2].max() for a, q in g.v.items() if a.startswith("Alt")))
        # Kapağın alt dudağı gövdenin içine girer
        k.koy(x, y, z + kt - 0.0, don)
        v.koy(x, y, z + kt + k.boy.z - v.boy.z + 0.0022, don)
        return [g, k]
    return g, k, v


@kare("pcb-kutu")
def _():
    masa("ceviz", 0.42)
    duvar("gri", 0.42)
    P = pcb(5, don=-22)
    cek(P, 8, 22, 85, 0.60, (0, 0.0), 7)
    MS.klavye(arkada(0.75, 0.24).x, 0.24, 0.0, -0.15)
    p = ekran(0.13, 0.30)
    kupa(p.x, p.y + 0.02, 2.5)
    a = P[0].mx
    usb_kablo([(P[0].mx.x - 0.012, P[0].mx.y - 0.03, 0.012), (P[0].mx.x + 0.03, P[0].mx.y - 0.01, 0.008), (P[0].mx.x + 0.09, 0.04, 0.0024), (P[0].mx.x + 0.06, 0.16, 0.0024), (P[0].mx.x + 0.25, 0.30, 0.0024)])
    isik(14, 5.5, 0.03, olc=0.9)
    gunes(1.4, orta=(0, 0.1, 0.03))


def pcb_acik(n, don, yaw, egim, dol, yan=1, mat_="#2d5a4c", tur="mese", dv="kum", kay=(0, 0)):
    masa(tur, 0.5)
    duvar(dv, 0.6)
    z = kesim_alti(0, 0.0, renk=mat_)
    g, k, v = pcb(n, "yan", don, 0, 0, z)
    # Kapak kutunun yanına dayalı durur
    e = 62
    k.koy(yan * (g.boy.x / 2 + k.boy.y * 0.25 + 0.012), 0.022, z, don + yan * 12, poz="dik", egim=90 - e)
    for o in v.p.values():
        o.hide_render = True
    k.koy(0.0, g.mx.y + k.boy.y * math.cos(math.radians(e)) * 0.5 + 0.014, z, don * 0.4, poz="dik", egim=90 - e)
    q = random.Random(n)
    cek([g, k], yaw, egim, 85, dol, kay, 8)
    p = ekran(0.18, 0.88, z)
    for i in range(4):
        a = q.uniform(0, 6)
        c = V((p.x + q.uniform(-0.016, 0.016), p.y + q.uniform(-0.01, 0.01), z))
        s = mat_metal("vidaS", "#3a3c40", 0.35)
        cubuk("vida", c + V((0, 0, 0.0028)), c + V((0.012 * math.cos(a), 0.012 * math.sin(a), 0.0014)), 0.0014, s, 12)
        cubuk("vidaB", c + V((0, 0, 0.0028)), c - V((0.0022 * math.cos(a), 0.0022 * math.sin(a), -0.0029)), 0.0028, s, 20)
    p = ekran(0.80, 0.90, z)
    tornavida(p.x - 0.07, p.y, 0.25, z)
    return g, k


@kare("pcb-kutu-2")
def _():
    pcb_acik(2, 14, 8, 34, 0.62)
    isik(12, 5, 0.02, olc=0.8)


@kare("pcb-kutu-3")
def _():
    pcb_acik(3, -14, -8, 34, 0.68, mat_="#33404c", tur="ceviz", dv="mavi")
    isik(16, 6, 0.02, olc=0.95, sag=True)


@kare("pcb-kutu-4")
def _():
    pcb_acik(4, 12, 7, 33, 0.70, tur="orta", dv="gri")
    isik(19, 7, 0.03, olc=1.05)


@kare("pcb-kutu-5")
def _():
    masa("kayin", 0.45)
    duvar("adacayi", 0.45)
    g, k, v = pcb(5, "yan", 16)
    k.koy(-0.0, g.mx.y + 0.045, 0, 6, poz="dik", egim=28)
    for o in v.p.values():
        o.hide_render = True
    cek([g, k], 8, 30, 85, 0.64, (0, 0.0), 8)
    p = ekran(0.80, 0.93)
    dolma(V((p.x - 0.05, p.y - 0.01, 0.005)), V((p.x + 0.05, p.y + 0.02, 0.005)))
    p = ekran(0.88, 0.22)
    bitki(p.x + 0.01, p.y + 0.03, 0.11, "pilea", "#e2d9c8", r=0.038)
    isik(13, 5.5, 0.03, olc=0.85)
    gunes(1.5, orta=(0, 0, 0))


# ---------------------------------------------------------------- NFC / QR
ETIKET = ("#faf6eb", "#d98a2b", "#1e2024")


def nfc(n, etiket=False, **k):
    return Urun(f"nfc-qr-{n}", haricRenk=() if etiket else ETIKET, **k)


def kafe(kx=0.5):
    """Loş kafe: arkada uzak duvar ve bulanık ampuller"""
    duvar("koyu", 2.4)
    q = random.Random(4)
    m = mat_isik("ampul", "#ffb765", 26)
    for i in range(9):
        k = Y.kure_agi("ampul", 0.028, m, 16)
        kopya("ampul", k, Matrix.Translation((-1.2 + 0.32 * i, 1.9 + 0.2 * math.sin(i * 2), 0.34 + 0.12 * math.sin(i * 1.7))))
    for s in (-0.8, 0.9):
        silindir("masa2", 0.35, 0.03, V((s, 1.5, -0.03)), masa_mat("orta"))


def kruvasan(x, y, z, don=0.0, k=1.0):
    """Kruvasan: boğum boğum, uçları sivrilen hilal"""
    m = mat_duz("hamurK", "#c4823c", 0.45, **{"Subsurface Weight": 0.15, "Coat Weight": 0.25})
    nt = m.node_tree
    n = SK.dugum(nt, "ShaderNodeTexNoise", Scale=70.0, Detail=6.0)
    g = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(g.outputs["Object"], n.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.35, rgb("#9a5a22")
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.65, rgb("#d9a052")
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])

    def f(u, v):
        a = (v - 0.5) * 2.3
        s = abs(v - 0.5) * 2
        R = 0.019 * (1 - s ** 2.2 * 0.75) * (1 + 0.13 * ((v * 9) % 1.0) - 0.06)
        c = V((0.052 * math.sin(a), 0.052 * (math.cos(a) - 0.75), 0))
        y = V((math.sin(a), math.cos(a), 0))
        t = math.tau * u
        return c + y * R * math.cos(t) + V((0, 0, max(-0.012, R * 0.92 * math.sin(t))))
    o = yuzey("kruvasan", 40, 140, f, m, True)
    o.matrix_world = Matrix.Translation((x, y, z + 0.012 * k)) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Scale(k, 4)


@kare("nfc-qr")
def _():
    masa("ceviz", 0.5, 0.9)
    kafe()
    u = nfc(7).koy(don=-8)
    cek(u, 6, 10, 85, 0.66, (0.02, 0.0), 5)
    p = ekran(0.13, 0.62)
    kupa(p.x, p.y + 0.03, 2.4, "#e4dac5")
    p = ekran(0.88, 0.62)
    servis(p.x + 0.03, p.y + 0.06, "#e9e3d6", None, 0.075, None)
    kruvasan(p.x + 0.03, p.y + 0.06, 0.0066, 0.4)
    isik(13, 4.5, 0.06, 0.2)


@kare("nfc-qr-2")
def _():
    # Resepsiyon bankosu: anahtarla
    kutu("tezgah", (3, 1.6, 0.03), V((0, 0, -0.015)), 0, masa_mat("koyutas"), 0.004)
    duvar("kil", 0.7)
    u = nfc(2).koy(0, 0, 0, 14)
    anahtarli(u, V((0, 1, 0)))
    cek(u, 6, 44, 85, 0.62, (0.0, -0.06), 9)
    p = ekran(0.86, 0.12)
    seramik(p.x + 0.01, p.y + 0.02, 0.045, "#b98d62")
    isik(14, 5.5, 0.0, olc=0.8)
    gunes(1.5, orta=(0, 0, 0))


def anahtarli(u, yon, n=1, r=0.0125, ust=0.0042):
    """Üst delikten geçen halka ve anahtar; yon: levhanın yerel 'yukarı' yönü"""
    y = V(yon)
    P = u.V @ np.array(tuple(y), dtype=np.float32)
    s = u.V[P > P.max() - 0.0015]
    c = V((float(s[:, 0].mean()), float(s[:, 1].mean()), 0)) - y * ust
    yd = (u.R.to_3x3() @ y).normalized()
    p = u.R @ V((c.x, c.y, 0))
    o = p + yd * (r - 0.001)
    h = halka(0, 0, 0, r, 0.0010)
    h.matrix_world = Matrix.Translation(o + V((0, 0, 0.0030))) @ Matrix.Rotation(math.radians(13), 4, V((0, 0, 1)).cross(yd))
    a0 = math.atan2(yd.y, yd.x)
    for i in range(n):
        a = a0 + (-0.5, 0.35, 0.9)[i]
        uc = o + V((math.cos(a), math.sin(a), 0)) * (r + 0.0006)
        k = anahtar(0, 0, 0, 0, ("#c3a25c", "#c9ccd1", "#c3a25c")[i])
        k.matrix_world = Matrix.Translation(uc + V((0, 0, 0.0003 + i * 0.0022))) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((0.0195, 0, 0))


@kare("nfc-qr-3")
def _():
    masa("mese", 0.6)
    u = nfc(3).koy(0, 0, 0, -16)
    anahtarli(u, V((0, 1, 0)), 2)
    cek(u, -6, 46, 85, 0.60, (0.0, -0.08), 9)
    p = ekran(0.12, 0.88)
    telefon(p.x - 0.035, p.y + 0.0, 0.3)
    isik(12, 5, 0.0, olc=0.8, sag=True)
    gunes(1.7, (0.75, -0.62, 0.62), orta=(0, 0, 0))


@kare("nfc-qr-4")
def _():
    masa("kayin", 0.45)
    duvar("beyaz", 0.45)
    u = nfc(4).koy(don=10)
    cek(u, 7, 10, 85, 0.68, (0, 0.0), 6)
    bitki(arkada(0.11, 0.14).x, 0.14, 0.15, "zamia", "#8f9a86", r=0.045)
    p = ekran(0.88, 0.80)
    telefon(p.x + 0.02, p.y + 0.02, -0.35)
    isik(12, 5, 0.06, olc=0.9)
    gunes(1.6)


@kare("nfc-qr-5")
def _():
    masa("koyu", 0.45)
    duvar("bal", 0.45)
    u = nfc(5).koy(don=-10)
    cek(u, -7, 11, 85, 0.66, (0, 0.0), 6)
    kitaplar(arkada(0.90, 0.16).x + 0.02, 0.16, -0.2, 4)
    kupa(arkada(0.10, 0.12).x, 0.12, 2.4, "#e4dac5")
    isik(14, 5, 0.05, olc=0.85, sag=True)
    gunes(1.5, (0.75, -0.62, 0.62))


@kare("nfc-qr-6")
def _():
    # Spor kulübü üye kartı: havlu ve anahtar
    masa("orta", 0.6)
    k = mat_kumas("havlu", "#5f7f94", 600, 1.0, 0.8)
    for i in range(3):
        yumusak(kutu("havlu", (0.30, 0.17, 0.02), V((0.05, 0.185, 0.0105 + i * 0.021)), -0.05, k, 0.0095))
    u = nfc(6).koy(0, 0, 0, 12)
    anahtarli(u, V((0, 1, 0)), 2)
    cek(u, 6, 44, 85, 0.62, (0, -0.08), 9)
    isik(14, 5.5, 0.0, olc=0.85)
    gunes(1.6, orta=(0, 0, 0))


@kare("nfc-qr-7")
def _():
    masa("orta", 0.5, 0.9)
    kafe()
    u = nfc(12).koy(don=12)
    cek(u, 8, 10, 85, 0.68, (0, 0.0), 5)
    p = ekran(0.12, 0.50)
    kadeh_su(p.x, p.y + 0.02)
    p = ekran(0.87, 0.78)
    kupa(p.x + 0.01, p.y + 0.05, 0.5, "#8a4b2f", h=0.06, r=0.036)
    isik(14, 5, 0.06, 0.2)


@kare("nfc-qr-8")
def _():
    # Klinik bankosu
    masa("mese", 0.6, 0.9)
    duvar("tas", 1.4)
    kutu("koltukS", (0.7, 0.5, 0.45), V((-0.5, 1.1, -0.35)), 0, mat_kumas("k", "#6f8f8b", 1200, 0.8), 0.05)
    u = nfc(8).koy(don=-10)
    cek(u, -6, 9, 85, 0.68, (0, 0.0), 5)
    okaliptus(arkada(0.88, 0.14).x, 0.14, "#e2d9c8", 1.0, boy=0.16)
    p = ekran(0.13, 0.86)
    dolma(V((p.x - 0.03, p.y - 0.02, 0.005)), V((p.x + 0.03, p.y + 0.06, 0.005)))
    isik(12, 5, 0.06, olc=0.9, sag=True)


@kare("nfc-qr-9")
def _():
    # Anahtarlık koleksiyonu: panoda askıda
    duvar("krem", 0.0)
    kutu("aski", (0.36, 0.018, 0.045), V((0, -0.009, 0.075)), 0, masa_mat("ceviz"), 0.003)
    p_ = mat_metal("pirinc", "#b48a45", 0.28)
    U = []
    for i, n in enumerate(("9a", "9b", "9c", "2")):
        x = -0.087 + 0.058 * i
        u = nfc(n)
        u.koy(x, -0.030, 0, 0, "dik", capa="alt")
        P = u.dunya
        ust = u.mx.z
        d = ust - 0.0045
        u.koy(x, -0.030, 0.0426 - (d - u.mn.z), 0, "dik", capa="alt")
        cubuk("kanca", V((x, -0.018, 0.063)), V((x, -0.034, 0.063)), 0.0026, p_)
        cubuk("kanca", V((x, -0.034, 0.0625)), V((x, -0.034, 0.072)), 0.0026, p_)
        halka(x, -0.031, 0.0541, 0.0125, 0.0010, rot=(0, math.radians(90), math.radians(10 + 5 * i)))
        U.append(u)
    cek(U, 6, 1, 85, 0.86, (0, -0.06), 9)
    yalayan(9, 3, 0.0, gun=1.6, aralik=0.3)


@kare("nfc-qr-10")
def _():
    masa("ceviz", 0.45)
    duvar("adacayi", 0.45)
    a = nfc(10).koy(-0.03, 0.03, 0, 10)
    b = nfc("10b").koy(0.055, -0.035, 0, -20)
    cek([a, b], 7, 18, 85, 0.66, (0, 0.0), 8)
    kitaplar(arkada(0.90, 0.2).x + 0.02, 0.2, -0.2, 6)
    p = ekran(0.12, 0.40)
    mum(p.x, p.y + 0.02, 0.05, 0.026)
    isik(14, 5, 0.05, olc=0.9)
    gunes(1.6)


@kare("nfc-qr-11")
def _():
    # Yapım masasında: plaka yatık, etiket yuvası ve yanında NFC etiketleri
    masa("mese", 0.6)
    z = kesim_alti(0, 0.02, renk="#33404c")
    u = nfc("9b").koy(-0.036, 0, z, 8)
    tb = Urun("nfc-qr-9b", boyut=lambda s, a: a.get("renk", "").lower() in ETIKET)
    g = Urun("nfc-qr-9a").koy(0.038, 0.0, z, -10)
    cek([u, g], 5, 50, 85, 0.66, (0, 0.0), 10)
    for i, (sx, sy) in enumerate(((0.16, 0.86), (0.80, 0.88))):
        p = ekran(sx, sy, z)
        t = tb if i == 0 else Urun("nfc-qr-9a", boyut=lambda s, a: a.get("renk", "").lower() in ETIKET)
        t.koy(p.x, p.y, z + 0.0002, 30 * i)
    p = ekran(0.86, 0.16, z)
    tornavida(p.x - 0.05, p.y, -0.4, z, "#2a6fd6")
    isik(12, 5.5, 0.0, olc=0.8)


@kare("nfc-qr-12")
def _():
    # Renk seçenekleri: taban bloklu standlar yan yana
    masa("mese", 0.4)
    duvar("kum", 0.4)
    U = [nfc(n).koy(x, y, 0, d) for n, x, y, d in ((10, -0.105, 0.04, 12), (4, 0.0, 0.0, 0), (8, 0.105, 0.04, -12))]
    cek(U, 0, 12, 85, 0.84, (0, 0.0), 8)
    isik(15, 6, 0.06)
    gunes(1.6)


# ---------------------------------------------------------------- LAZER / UV FİKSTÜRÜ
LAZ = {"#d94628": "#c4202b"}


def tezgah_atolye(tur="orta", y=0.62, dv="tas"):
    """Atölye tezgâhı: kalın kerestede takım panosu, bulanık aletler"""
    kutu("tezgah", (3, 0.9 + y, 0.06), V((0, (y - 0.9) / 2, -0.03)), 0, mat_ahsap("tezgah", *AHSAP[tur], derz=0.09), 0.004)
    duvar(dv, y)
    kutu("pano", (1.6, 0.018, 0.8), V((0, y - 0.01, 0.52)), 0, masa_mat("kayin"), 0.003)
    s, k = mat_metal("celik", "#b9bcc1", 0.3), mat_duz("sapA", "#a3161c", 0.35)
    for i in range(9):
        x = -0.6 + 0.15 * i
        c = V((x, y - 0.035, 0.36 + 0.03 * math.sin(i * 2)))
        if i % 3 == 0:  # anahtar
            kutu("anahtarA", (0.018, 0.006, 0.17), c, 0, s, 0.002)
            halka(c.x, c.y, c.z + 0.09, 0.014, 0.005, "#b9bcc1", (math.pi / 2, 0, 0))
        elif i % 3 == 1:  # tornavida
            cubuk("sapA", c + V((0, 0, 0.02)), c + V((0, 0, 0.10)), 0.012, k, 8)
            cubuk("mil", c - V((0, 0, 0.09)), c + V((0, 0, 0.02)), 0.003, s, 12)
        else:  # çekiç
            cubuk("sapC", c - V((0, 0, 0.10)), c + V((0, 0, 0.08)), 0.011, masa_mat("mese"), 20)
            kutu("cekic", (0.09, 0.024, 0.026), c + V((0, 0, 0.09)), 0, s, 0.004)


def fikstur(n, **e):
    esle = {**LAZ, **e}
    return Urun(f"lazer-uv-fikstur-{n}", haricRenk=("#101216", "#3b414d"), esle=esle)


@kare("lazer-uv-fikstur")
def _():
    tezgah_atolye("orta")
    u = fikstur(5, **{"#ffffff": "#b9bcc1"}).koy(don=16)
    cek(u, 6, 30, 85, 0.68, (0, -0.02), 8)
    p = ekran(0.88, 0.86)
    for i in range(4):
        kutu("kart", (0.0855, 0.054, 0.0009), V((p.x + 0.004 * i, p.y - 0.002 * i, 0.0006 + 0.001 * i)), 0.3 + 0.05 * i, mat_metal("kartM", "#b9bcc1", 0.35), 0.0002)
    p = ekran(0.10, 0.20)
    kupa(p.x, p.y, 2.5, "#8a4b2f")
    isik(18, 6, 0.02, 0.3, olc=1.0)
    gunes(1.5, orta=(0, 0, 0))


@kare("lazer-uv-fikstur-2")
def _():
    tezgah_atolye("mese", dv="gri")
    u = fikstur(2, **{"#1e3f6e": "#1f4f8f"}).koy(don=-14)
    cek(u, -6, 34, 85, 0.72, (0, 0.0), 8)
    p = ekran(0.92, 0.84)
    for i in range(3):
        KL.kalem(V((p.x + 0.012 * i, p.y - 0.06, 0.005)), V((p.x + 0.012 * i + 0.01, p.y + 0.08, 0.005)), "#1f4f8f", 2)
    isik(19, 6.5, 0.02, 0.3, True)


@kare("lazer-uv-fikstur-3")
def _():
    tezgah_atolye("koyu", dv="krem")
    u = fikstur(3, **{"#ffffff": "#d8b88a"}).koy(don=12)
    cek(u, 7, 36, 85, 0.72, (0, 0.0), 8)
    p = ekran(0.90, 0.88)
    for i, (a, b, z) in enumerate(((0, 0, 0), (0.028, 0.02, 0), (0.008, 0.008, 0.0032), (-0.02, 0.03, 0))):
        silindir("jeton", 0.018, 0.003, V((p.x + a, p.y + b, z)), masa_mat("kayin"))
    isik(19, 6.5, 0.02, 0.3)


@kare("lazer-uv-fikstur-4")
def _():
    tezgah_atolye("orta", dv="mavi")
    u = fikstur(4).koy(don=-20)
    cek(u, -7, 28, 85, 0.72, (0, 0.0), 8)
    isik(20, 7, 0.05, 0.3, True)
    gunes(1.4, (0.75, -0.62, 0.62), orta=(0, 0, 0))


@kare("lazer-uv-fikstur-5")
def _():
    # Kart fikstürü yakından, ahşap kartlarla
    masa("koyu", 0.7)
    duvar("bal", 0.9)
    u = fikstur(5, **{"#ffffff": "#d8b88a"}).koy(don=-24)
    cek(u, -5, 42, 85, 0.72, (0, 0.0), 9)
    p = ekran(0.10, 0.12)
    kitaplar(p.x - 0.03, p.y + 0.02, 0.3, 8)
    p = ekran(0.92, 0.86)
    dolma(V((p.x - 0.03, p.y - 0.02, 0.005)), V((p.x + 0.02, p.y + 0.10, 0.005)))
    isik(17, 6, 0.02, 0.28, True)


# ---------------------------------------------------------------- MİMARİ MAKET
def proje(x, y, don, w=0.6, d=0.42, tohum=1, z=0.0):
    """Plan çizimli pafta: yazısız çizgiler"""
    q = random.Random(tohum)
    R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z")
    kutu("pafta", (w, d, 0.0004), V((x, y, z + 0.0003)), don, mat_duz("pafta", "#ece7da", 0.9), 0)
    m = mat_duz("cizgi", "#2b3a55", 0.8)

    def ciz(a, b, k=0.0011):
        a, b = V((*a, 0)), V((*b, 0))
        o = kutu("cizgi", ((b - a).length + k, k, 0.0001), V((0, 0, 0)), 0, m, 0)
        o.matrix_world = R @ Matrix.Translation((a + b) / 2 + V((0, 0, 0.0006))) @ Matrix.Rotation(math.atan2((b - a).y, (b - a).x), 4, "Z")
    W, D = w * 0.42, d * 0.38
    for a, b in (((-W, -D), (W, -D)), ((W, -D), (W, D)), ((W, D), (-W, D)), ((-W, D), (-W, -D))):
        ciz(a, b, 0.0024)
    X = sorted(q.uniform(-W * 0.8, W * 0.8) for _ in range(4))
    for i, a in enumerate(X):
        s = q.uniform(-D * 0.5, D * 0.5)
        ciz((a, -D if i % 2 else s), (a, s if i % 2 else D), 0.0018)
        ciz((a, s), (X[i + 1] if i < 3 else W, s), 0.0018)
    for i in range(9):
        ciz((-W + 0.006 * i, -D), (-W + 0.006 * i, -D + 0.05), 0.0005)


def rulo(x, y, don, r=0.024, boy=0.42, z=0.0, renk="#e6e0d0"):
    y_ = V((math.cos(don), math.sin(don), 0))
    c = V((x, y, z + r))
    m = mat_duz("rulo", renk, 0.85)
    yan = V((-y_.y, y_.x, 0))

    def f(u, v):
        a = u * math.tau * 2.6
        k = r * (1 - 0.11 * u * 2.6 / 2.6)
        return c + y_ * (v - 0.5) * boy + yan * k * math.cos(a) + V((0, 0, k * math.sin(a)))
    yuzey("rulo", 160, 2, f, m).modifiers.new("k", "SOLIDIFY").thickness = 0.0003
    cubuk("lastik", c + y_ * 0.004, c - y_ * 0.004, r * 1.02, mat_duz("lastikK", "#a3161c", 0.7), 48)


def agaccik(x, y, h=0.05, r=0.016, z=0.0, renk="#7d8f6a"):
    """Maket ağacı"""
    q = random.Random(int(abs(x * 9999 + y * 777)))
    cubuk("govde", V((x, y, z)), V((x, y, z + h * 0.6)), 0.0012, mat_duz("govdeA", "#5a4632", 0.8), 8)
    m = mat_duz("tac", renk, 0.95)

    def f(u, v):
        a, b = math.tau * u, math.pi * v
        d = V((math.cos(a) * math.sin(b), math.sin(a) * math.sin(b), math.cos(b)))
        return V((x, y, z + h * 0.72)) + d * r * (1 + 0.28 * noise.noise(d * 3.1 + V((x * 60, y * 60, 0))) + 0.18 * noise.noise(d * 9))
    yuzey("tac", 40, 24, f, m, True)


def cetvel(x, y, don, z=0.0, boy=0.3):
    kutu("cetvel", (boy, 0.028, 0.0022), V((x, y, z + 0.0012)), don, mat_metal("cetvel", "#c9ccd1", 0.32), 0.0004)
    R = Matrix.Translation((x, y, z + 0.0024)) @ Matrix.Rotation(don, 4, "Z")
    m = mat_duz("cizgiC", "#26282c", 0.7)
    for i in range(int(boy / 0.005) - 1):
        o = kutu("c", (0.0004, 0.010 if i % 2 else 0.006, 0.0001), V((0, 0, 0)), 0, m, 0)
        o.matrix_world = R @ Matrix.Translation((-boy / 2 + 0.005 * (i + 1), 0.0135 - (0.005 if i % 2 else 0.003), 0))


def maket(n, don):
    return Urun(f"mimari-maket-{n}", esle={"#e04f33": "#c4202b"}).koy(don=don)


@kare("mimari-maket")
def _():
    masa("ceviz", 0.7, 1.4)
    duvar("krem", 0.75)
    u = maket(5, 32)
    cek(u, 7, 13, 85, 0.74, (0, 0.0), 8)
    p = ekran(0.12, 0.88)
    proje(-0.20, -0.02, 0.12, 0.62, 0.44, 2)
    p = arkada(0.88, 0.32)
    kitaplar(p.x + 0.02, 0.32, -0.2, 4)
    tablo(arkada(0.12, 0.75).x, 0.748, 0.36, 0.26, 0.34)
    p = ekran(0.88, 0.90)
    dolma(V((p.x - 0.06, p.y - 0.01, 0.005)), V((p.x + 0.07, p.y + 0.05, 0.005)))
    isik(34, 11, 0.14, olc=1.5)
    gunes(1.8, orta=(0, 0.3, 0.2), aralik=0.5)


@kare("mimari-maket-2")
def _():
    masa("mese", 0.6, 1.2)
    duvar("mavi", 0.62)
    u = maket(2, 28)
    cek(u, -7, 9, 85, 0.80, (0, 0.0), 7)
    q = random.Random(5)
    for i in range(7):
        a = q.uniform(0, math.tau)
        x, y = 0.09 * math.cos(a) * 1.1, 0.085 * math.sin(a)
        agaccik(x, y, q.uniform(0.026, 0.038), q.uniform(0.009, 0.012))
    rulo(arkada(0.82, 0.22).x + 0.06, 0.22, 0.25)
    rulo(arkada(0.82, 0.28).x + 0.03, 0.28, 0.12, 0.02)
    dik_kitap(arkada(0.02, 0.32).x, 0.32, 6, 4, 1)
    isik(30, 10, 0.14, olc=1.35, sag=True)
    gunes(1.7, (0.75, -0.62, 0.62), orta=(0, 0.3, 0.2), aralik=0.5)


@kare("mimari-maket-3")
def _():
    masa("koyu", 0.7, 1.4)
    duvar("adacayi", 0.75)
    u = maket(3, -34)
    cek(u, -6, 14, 85, 0.76, (0, 0.0), 8)
    kesim_alti(-0.05, 0.06, 0.62, 0.45, 0.08)
    p = ekran(0.14, 0.88)
    cetvel(p.x + 0.02, p.y, 0.3, 0.003)
    p = ekran(0.90, 0.60)
    kupa(p.x, p.y + 0.06, 0.5, "#e4dac5")
    isik(36, 12, 0.14, olc=1.5, sag=True)


@kare("mimari-maket-4")
def _():
    # Büro: pencere önünde toplantı masası
    pencere_onu(1.2, tur="orta", x=0.25, y=0.62, w=1.9)
    u = maket(4, 24)
    cek(u, 7, 12, 85, 0.74, (0, 0.0), 7)
    proje(0.18, -0.02, -0.15, 0.6, 0.42, 6)
    rulo(arkada(0.13, 0.22).x - 0.05, 0.22, -0.3, 0.022)
    q = random.Random(8)
    pencere_isigi(1.0, 1.5, 1.5)


@kare("mimari-maket-5")
def _():
    masa("kayin", 0.7, 1.4)
    duvar("kil", 0.8)
    u = maket(5, -40)
    cek(u, -7, 20, 85, 0.70, (0, 0.0), 9)
    q = random.Random(2)
    for i in range(9):
        a = i * 0.7 + 0.2
        agaccik(0.185 * math.cos(a), 0.20 * math.sin(a), q.uniform(0.04, 0.055), q.uniform(0.014, 0.018))
    isik(33, 11, 0.12, olc=1.5, sag=True)
    gunes(1.6, (0.75, -0.62, 0.62), orta=(0, 0.3, 0.2), aralik=0.5)


# ---------------------------------------------------------------- MODÜLER DOLAP (minyatür oda)
def oda_(n, don):
    # 8 × 8 × 5 mm kırmızı küp: aracın ekrandaki köşe tutamağı, ürün değil
    return Urun(f"moduler-dolap-{n}", boyut=lambda s, a: not (a["renk"] == "#c8242b" and abs(s[0] - 8) < 0.02 and abs(s[1] - 8) < 0.02)).koy(don=don)


def kumas_kartela(x, y, don=0.2, z=0.0, renk=("#b5673f", "#d9c9a8", "#41584b", "#7f97a3", "#8a4b2f")):
    for i, c in enumerate(renk):
        kutu("kartela", (0.05, 0.05, 0.0016), V((x + 0.034 * i * math.cos(don), y + 0.034 * i * math.sin(don), z + 0.001 + 0.0012 * i)), don + 0.12 * i, mat_kumas(f"kr{i}", c, 1600, 0.7), 0.0003)


@kare("moduler-dolap")
def _():
    masa("ceviz", 0.5)
    duvar("krem", 0.5)
    u = oda_(5, -36)
    cek(u, 6, 24, 85, 0.72, (0, 0.0), 8)
    p = ekran(0.10, 0.93)
    kumas_kartela(p.x - 0.045, p.y - 0.022, 0.0, renk=("#d9c9a8", "#41584b", "#7f97a3"))
    kitaplar(arkada(0.92, 0.26).x + 0.02, 0.26, -0.2, 5)
    p = ekran(0.10, 0.28)
    kupa(p.x, p.y + 0.02, 2.5, "#8a4b2f")
    isik(19, 7, 0.06, olc=1.05)
    gunes(1.5, orta=(0, 0.1, 0.05))


@kare("moduler-dolap-2")
def _():
    masa("mese", 0.5)
    duvar("adacayi", 0.5)
    u = oda_(2, -42)
    cek(u, -4, 27, 85, 0.72, (0, 0.0), 8)
    p = ekran(0.90, 0.90)
    dolma(V((p.x - 0.06, p.y - 0.01, 0.005)), V((p.x + 0.05, p.y + 0.05, 0.005)))
    bitki(arkada(0.93, 0.22).x, 0.22, 0.18, "zamia", "#e2d9c8", r=0.055)
    isik(19, 7, 0.06, olc=1.05, sag=True)
    gunes(1.5, (0.75, -0.62, 0.62), orta=(0, 0.1, 0.05))


@kare("moduler-dolap-3")
def _():
    # Çocuk odasında rafta
    raf_goz("kayin", 0.36, 0.22, "#7f97a3", 0.36, -0.5, 0.42)
    u = oda_(3, -38)
    cek(u, -6, 19, 85, 0.72, (0, 0.0), 8)
    ayicik(0.20, 0.06, k=0.85, don=-0.3)
    dik_kitap(-0.16, 0.12, 5, 7, -1)
    isik(24, 9, 0.08, olc=1.1)


@kare("moduler-dolap-4")
def _():
    masa("koyu", 0.55)
    duvar("bal", 0.55)
    u = oda_(4, -40)
    cek(u, 5, 24, 85, 0.72, (0, 0.0), 8)
    dik_kitap(arkada(0.98, 0.3).x, 0.32, 6, 9, -1)
    p = ekran(0.05, 0.95)
    cetvel(p.x + 0.0, p.y - 0.02, 0.2, boy=0.2)
    isik(21, 7.5, 0.06, olc=1.05)
    gunes(1.4, orta=(0, 0.1, 0.05))


@kare("moduler-dolap-5")
def _():
    pencere_onu(0.8, tur="mese", x=0.2, y=0.5)
    u = oda_(5, -46)
    cek(u, -4, 28, 85, 0.72, (0, 0.0), 8)
    p = ekran(0.90, 0.90)
    kumas_kartela(p.x - 0.05, p.y - 0.01, 0.2, renk=("#c69c6d", "#7d583f", "#e6ddc9", "#5b626d"))
    pencere_isigi(0.85, 1.4, 1.15)


# ---------------------------------------------------------------- ORGANİZATÖR
ORG = {"#f59e0b": "#8f9294", "#ff5500": "#8f9294", "#00d48a": "#8f9294"}


def atac(c, renk, don, k=1.0):
    R = Matrix.Translation(c) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Scale(k, 4)
    P = [(-0.010, -0.004), (0.010, -0.004), (0.0135, -0.001), (0.0135, 0.001), (0.010, 0.004), (-0.012, 0.004), (-0.0155, 0.001), (-0.0155, -0.0025), (-0.012, -0.0058), (0.008, -0.0058)]
    kurdele_ip([R @ V((a, b, 0.0006 + 0.0004 * (i > 5))) for i, (a, b) in enumerate(P)], 0.0005, renk, True)


def pil(c, don, renk="#c8a23a"):
    y = V((math.cos(don), math.sin(don), 0))
    cubuk("pil", c - y * 0.022, c + y * 0.012, 0.0070, mat_duz("pilS", "#26282c", 0.3), 32)
    cubuk("pil", c + y * 0.012, c + y * 0.024, 0.0070, mat_metal("pilB", renk, 0.3), 32)
    cubuk("pilU", c + y * 0.024, c + y * 0.0255, 0.0026, mat_metal("celik", "#c9ccd1", 0.25), 20)


def bant(c, r=0.024, h=0.014, renk="#d8c49a"):
    """Yatık koli bandı"""
    doner("bant", [(r * 0.62, 0), (r, 0), (r, h), (r * 0.62, h), (r * 0.62, 0)], V(c), mat_duz("bant", renk, 0.35))


def zimba(c, don, renk="#26282c", k=1.0):
    kutu("zimbaA", (0.095 * k, 0.022 * k, 0.012 * k), V(c) + V((0, 0, 0.006 * k)), don, mat_duz("zimba", renk, 0.35), 0.004 * k)
    kutu("zimbaU", (0.088 * k, 0.018 * k, 0.012 * k), V(c) + V((0, 0, 0.022 * k)), don, mat_duz("zimba2", renk, 0.3), 0.005 * k)
    kutu("zimbaM", (0.08 * k, 0.012 * k, 0.008 * k), V(c) + V((0, 0, 0.0145 * k)), don, mat_metal("celik", "#c9ccd1", 0.25), 0.001)


def goz_icleri(u, tohum=1, oran=1.0, z0=0.0022, tur="ofis"):
    """Her kutunun içine boyuna göre günlük eşya"""
    q = random.Random(tohum)
    G = []
    for k, v in u.v.items():
        if u.p[k]["renk"].lower() != "#b4b7ba":
            continue
        # Aynı adlı ağ tek kutudur
        a, b = v.min(0), v.max(0)
        G.append(((a + b) / 2, b - a, a[2]))
    G.sort(key=lambda g: (round(float(g[0][1]), 3), round(float(g[0][0]), 3)))
    say = {"k": 0, "u": 0, "b": 0}
    for i, (c, s, z) in enumerate(G):
        if q.random() > oran:
            continue
        o = u.yer(float(c[0]), float(c[1]), float(z) + z0)
        d0 = math.atan2(u.R[1][0], u.R[0][0])
        w, h = float(s[0]) - 0.005, float(s[1]) - 0.005
        uz = max(w, h)
        yon = d0 + (0 if w >= h else math.pi / 2)
        E1 = V((math.cos(yon), math.sin(yon), 0))
        E2 = V((-E1.y, E1.x, 0))
        kisa = min(w, h)
        if uz > 0.115 and kisa < 0.045:  # kalemlik gözü
            for j in range(3):
                p = o + E2 * (j - 1) * 0.0095 + V((0, 0, 0.0045 + 0.0025 * (j == 1)))
                L = min(0.115, uz * 0.92)
                KL.kalem(p - E1 * L / 2, p + E1 * L / 2, KALEM[(i + j * 2) % 9], (0, 1, 1)[j], L)
        elif uz > 0.115:  # büyük göz: defterler ya da zımba
            if say["b"] % 2 == 0:
                for j in range(3):
                    kutu("defterC", (uz * 0.9, kisa * 0.88, 0.007), o + V((0, 0, 0.004 + 0.0075 * j)), yon + q.uniform(-0.03, 0.03), mat_duz(f"df{i}{j}", ("#4a3527", "#3b4f45", "#7a2a26", "#2f3a48", "#c39a4a")[(i + j) % 5], 0.7), 0.001)
            else:
                zimba(o + E2 * 0.012, yon, "#2f3a48", 1.0)
                bant(o - E2 * 0.018 + E1 * 0.02, 0.018)
            say["b"] += 1
        elif uz > 0.075 and kisa > 0.075:
            if say["b"] % 2:
                bant(o, 0.033, 0.018)
                bant(o + V((0, 0, 0.0185)), 0.026, 0.012, "#5f7f94")
            else:
                for j in range(5):
                    kutu("not", (0.066, 0.066, 0.0025), o + V((0, 0, 0.002 + 0.0027 * j)), d0 + q.uniform(-0.06, 0.06), mat_duz(f"nt{j}", ("#e8c94a", "#e8a0a8", "#9fc4d8", "#b9d08a", "#e8c94a")[j], 0.85), 0)
            say["b"] += 1
        elif uz > 0.075:
            t = say["u"] % 4
            if t == 0:
                for j in range(4):
                    pil(o + E1 * 0.0 + E2 * (j - 1.5) * 0.0 + E1 * (j - 1.5) * 0.0155 + V((0, 0, 0.0072)), yon + math.pi / 2 - 0.02) if kisa > 0.03 else None
            elif t == 1:
                for j in range(9):
                    atac(o + E1 * q.uniform(-0.026, 0.026) + E2 * q.uniform(-0.009, 0.009) + V((0, 0, 0.0005 + j * 0.0009)), ("#c9ccd1", "#c3a25c")[j % 2], q.uniform(0, 6))
            elif t == 2:
                kutu("silgi", (0.045, 0.02, 0.012), o - E1 * 0.012 + V((0, 0, 0.0065)), yon + 0.1, mat_duz("silgi", "#ece7da", 0.7), 0.002)
                kutu("tras", (0.025, 0.015, 0.012), o + E1 * 0.026 + V((0, 0, 0.0065)), yon - 0.2, mat_metal("tras", "#b9bcc1", 0.3), 0.001)
            else:
                usb = [o + E1 * 0.026 * math.cos(a) * (0.8 + 0.02 * n) + E2 * 0.012 * math.sin(a) + V((0, 0, 0.002 + 0.0009 * n)) for n, a in enumerate(k_ * 0.7 for k_ in range(34))]
                kurdele_ip(usb, 0.0016, "#ece7da")
            say["u"] += 1
        else:
            t = say["k"] % 5
            if t == 0:
                for j in range(7):
                    a = q.uniform(0, 6)
                    p = o + V((q.uniform(-0.011, 0.011), q.uniform(-0.011, 0.011), 0.002 + 0.0011 * j))
                    silindir("para", 0.0105, 0.0016, p, mat_metal(f"pr{j % 2}", ("#c3a25c", "#b9bcc1")[j % 2], 0.3))
            elif t == 1:
                for j in range(12):
                    p = o + V((q.uniform(-0.012, 0.012), q.uniform(-0.012, 0.012), 0.004 + 0.0009 * j))
                    kr = kure(0.0042, mat_duz(f"raptiye{j % 4}", ("#c4202b", "#2a6fd6", "#f2c21a", "#f3f1ea")[j % 4], 0.3))
                    kr.location = p
            elif t == 2:
                atac_ = [atac(o + V((q.uniform(-0.006, 0.006), q.uniform(-0.01, 0.01), 0.0005 + j * 0.0009)), "#c9ccd1", q.uniform(0, 6), 0.8) for j in range(7)]
            elif t == 3:
                bant(o, 0.0155, 0.014, "#e4dac5")
            else:
                kutu("silgiK", (0.026, 0.018, 0.012), o + V((0, 0, 0.0065)), d0 + 0.4, mat_duz("silgi2", "#d98a86", 0.75), 0.002)
            say["k"] += 1


def kure(r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r)
    o = bpy.context.active_object
    for pg in o.data.polygons:
        pg.use_smooth = True
    o.data.materials.append(m)
    return o


def cekmecede(n, tur="mese", dv="adacayi", cek_=0.86, tohum=1, oran=0.9, yaw=8, egim=46, dol=0.9, kay=(0, 0), esya=True, ust=True):
    """Organizatör, komodinden çekilmiş gerçek bir çekmecenin içinde"""
    u = Urun(f"organizator-{n}", esle=ORG).koy()
    x, y = u.boy.x / 2 + 0.004, u.boy.y / 2 + 0.004
    ah, kn = masa_mat(tur), mat_ahsap("kontrplak", "#a98558", "#d8b88a")
    H = 0.075
    kutu("dip", (2 * x + 0.02, 2 * y + 0.02, 0.008), V((0, 0, -0.0045)), 0, kn, 0)
    for s in (-1, 1):
        kutu("yan", (0.014, 2 * y + 0.028, H), V((s * (x + 0.007), 0, H / 2 - 0.006)), 0, kn, 0.0012)
    kutu("arkaC", (2 * x, 0.014, H), V((0, y + 0.007, H / 2 - 0.006)), 0, kn, 0.0012)
    fw = 2 * x + 0.06
    kutu("on", (fw, 0.02, H + 0.04), V((0, -y - 0.012, H / 2 - 0.006)), 0, ah, 0.002)
    p = mat_metal("pirinc", "#b48a45", 0.3)
    kb = min(0.18, x * 0.7)
    for s in (-1, 1):
        cubuk("kulpA", V((s * kb / 2, -y - 0.022, 0.034)), V((s * kb / 2, -y - 0.047, 0.034)), 0.004, p)
    cubuk("kulp", V((-kb / 2 - 0.012, -y - 0.047, 0.034)), V((kb / 2 + 0.012, -y - 0.047, 0.034)), 0.005, p)
    Yf = -y + 2 * y * cek_
    kutu("ust", (fw + 0.03, 0.5, 0.028), V((0, Yf + 0.25 - 0.012, H + 0.03)), 0, ah, 0.003)
    for s in (-1, 1):
        kutu("govdeY", (0.02, 0.5, 0.9), V((s * (fw / 2 + 0.002), Yf + 0.25, H + 0.016 - 0.45)), 0, ah, 0.001)
    kutu("altKapak", (fw, 0.02, 0.6), V((0, Yf + 0.01, -0.035 - 0.3)), 0, ah, 0.002)
    duvar(dv, Yf + 0.49)
    kutu("parke", (6, 6, 0.02), V((0, 0, -0.76)), 0, mat_ahsap("parke", *AHSAP["orta"], math.pi / 2, derz=0.13), 0)
    if esya:
        goz_icleri(u, tohum, oran)
    cek(u, yaw, egim, 85, dol, kay, 11, ek=[V((-x, -y - 0.03, 0.03)), V((x, -y - 0.03, 0.03))])
    return u, Yf, H + 0.044


@kare("organizator")
def _():
    u, Yf, z = cekmecede(6, "ceviz", "krem", 0.92, 2, 0.95, 8, 42, 0.84, (0, -0.10))
    p = arkada(0.12, Yf + 0.09, z)
    bitki(-0.24, Yf + 0.13, 0.17, "pilea", "#e2d9c8", z, 0.055)
    kitaplar(0.20, Yf + 0.14, -0.15, 4, z)
    isik(46, 16, 0.02, 0.36, olc=1.7)
    gunes(1.6, orta=(0, 0, 0), aralik=0.6)


@kare("organizator-2")
def _():
    izgara("adacayi", "mese", 14, 5, 0.80, esya=True)


def izgara(dv, tur, yaw, egim, dol, kay=(0, 0.06), esya=True, sadece=None, sag=False, pano=None):
    """Duvar ızgarası; kutularda alet ve eşya, altta tezgâh"""
    u = Urun("organizator-4", esle=ORG)
    duvar(dv, 0.0)
    H = u.boy.z
    u.koy(0, 0, 0.12 + H / 2, 0, R=YAT, capa="arka")
    masa(tur, 0.0, 0.62)
    # Kutuların içi: kalemler, fırçalar, tornavidalar
    q = random.Random(3)
    s, k = mat_metal("celik", "#b9bcc1", 0.3), None
    for i, (a, v) in enumerate(u.v.items()):
        if u.p[a]["renk"].lower() != "#b4b7ba" or not esya:
            continue
        lo, hi = v.min(0), v.max(0)
        c = u.yer(float(lo[0] + hi[0]) / 2, float(lo[1] + hi[1]) / 2, float(lo[2]) + 0.003)
        w, h = float(hi[0] - lo[0]), float(hi[2] - lo[2])
        t = i % 5
        if t in (0, 3):
            n = max(2, int(w / 0.02))
            for j in range(n):
                p = c + V(((j - (n - 1) / 2) * (w - 0.02) / max(1, n - 1), q.uniform(-0.012, 0.012), 0.001))
                KL.kalem(p, p + V((q.uniform(-0.012, 0.012), q.uniform(-0.01, 0.006), 0.17)), KALEM[(i + j) % 9], j % 3, q.uniform(max(0.10, h + 0.05), 0.17) if h > 0.06 else q.uniform(0.08, 0.10))
        elif t == 1:
            for j in range(max(1, int(w / 0.03))):
                p = c + V((-(w - 0.03) / 2 + 0.03 * j if w > 0.05 else 0, 0, 0))
                bant(p + V((0, 0, h - 0.02)), 0.0145, 0.014, ("#d8c49a", "#5f7f94", "#a3161c", "#e4dac5")[(i + j) % 4])
                kutu("dolgu", (0.02, 0.03, max(0.002, h - 0.022)), p + V((0, 0, (h - 0.02) / 2)), 0, mat_duz("dolgu", "#8f9294", 0.8), 0)
        elif t == 2:
            for j in range(max(1, int(w / 0.028))):
                p = c + V((-(w - 0.028) / 2 + 0.028 * j if w > 0.05 else 0, 0, 0))
                cubuk("tMil", p, p + V((0, 0, h)), 0.002, s, 10)
                cubuk("tSap", p + V((0, 0, h * 0.7)), p + V((0.003, -0.003, h + 0.055)), 0.0075, mat_duz(f"ts{(i + j) % 3}", ("#c4202b", "#2a6fd6", "#f2c21a")[(i + j) % 3], 0.35), 6)
        else:
            for j in range(3):
                kutu("not", (min(w, 0.06) * 0.8, 0.012, h + 0.02), c + V(((j - 1) * 0.004, 0.012 - j * 0.014, (h + 0.02) / 2)), 0, mat_duz(f"def{(i + j) % 4}", ("#4a3527", "#3b4f45", "#c39a4a", "#2f3a48")[(i + j) % 4], 0.7), 0.001)
    cek(u, yaw, egim, 85, dol, kay, 10)
    p = arkada(0.12, -0.28)
    defter(p.x + 0.12, -0.34, 0.2)
    kupa(arkada(0.86, -0.25).x, -0.25, 0.5, "#e4dac5")
    bitki(arkada(0.07, -0.16).x, -0.16, 0.2, "sapli", "#e2d9c8", r=0.06)
    s_ = -1 if sag else 1
    isik_alan("ana", V((-1.7 * s_, -1.7, 1.5)), V((0, 0, 0.45)), 0.8, 62, (1.0, 0.94, 0.86))
    isik_alan("dolgu", V((1.8 * s_, -1.7, 0.7)), V((0, 0, 0.4)), 1.4, 20, (0.94, 0.965, 1.0))
    dunya_isigi(0.34, 0.6)
    gunes(1.5, (-0.75 * s_, -0.8, 0.6), orta=(0, 0, 0.4), aralik=0.55)
    return u


@kare("organizator-3")
def _():
    # Üstten: yerleşim, birkaç eşyayla
    u, Yf, z = cekmecede(6, "mese", "gri", 1.0, 5, 0.45, 0, 80, 0.96)
    isik(46, 18, 0.02, 0.4, olc=1.7, sag=True)


@kare("organizator-4")
def _():
    izgara("krem", "ceviz", -16, 6, 0.86, sag=True)


@kare("organizator-5")
def _():
    u, Yf, z = cekmecede(5, "kayin", "mavi", 0.9, 7, 0.95, -9, 44, 0.80, (0, -0.10))
    kupa(-0.09, Yf + 0.10, 2.4, "#8a4b2f", z)
    kitaplar(0.10, Yf + 0.12, -0.15, 6, z)
    isik(27, 10, 0.02, 0.36, olc=1.25, sag=True)
    gunes(1.6, (0.75, -0.62, 0.62), orta=(0, 0, 0), aralik=0.5)


@kare("organizator-6")
def _():
    # Mutfak dolabının geniş çekmecesi
    u, Yf, z = cekmecede(6, "gri", "tas", 0.95, 11, 0.95, -10, 50, 0.88, (0, -0.06))
    seramik(0.18, Yf + 0.12, 0.07, "#cbb79c", z)
    kuru_vazo(-0.22, Yf + 0.12, "#8f9a86", 1.2, z)
    isik(44, 16, 0.02, 0.38, olc=1.7, sag=True)


# ---------------------------------------------------------------- ARABA YOLU
def cocuk_odasi(hali="#c9bfae", zemin="mese", dv="mavi", y=1.4, desen=None):
    kutu("parke", (7, 7, 0.02), V((0, 0, -0.022)), 0, mat_ahsap("parke", *AHSAP[zemin], 0.1, derz=0.12), 0)
    kutu("hali", (2.6, 2.0, 0.012), V((0, 0.1, -0.006)), 0.03, mat_hali(hali), 0.004)
    duvar(dv, y)
    kutu("supurgelik", (7, 0.016, 0.09), V((0, y - 0.008, 0.045)), 0, mat_duz("supur", "#e6dfd2", 0.45), 0.004)


def yol(n, don=0.0, hy=0.0):
    u = Urun(f"araba-yolu-{n}", haricRenk=("#30343c",))
    return u.koy(0, 0, 0.001 + hy, don)


def kupler(x, y, z=0.0, n=5, s=0.05, tohum=1):
    q = random.Random(tohum)
    R = ("#d9a72e", "#b3322c", "#2f5d86", "#e4dac5", "#4f7a45")
    for i in range(n):
        kat = i // 3
        kutu("kup", (s, s, s), V((x + (i % 3 - 1 + 0.5 * kat) * s * 1.15 + q.uniform(-0.004, 0.004), y + q.uniform(-0.01, 0.01), z + s / 2 + kat * s)), q.uniform(-0.3, 0.3), mat_duz(f"kup{i % 5}", R[i % 5], 0.5), 0.003)


def oda_isik(g=1.0, olc=1.6, sag=False, gun=1.7, orta=0.06):
    isik(40 * g, 14 * g, orta, 0.36, sag, olc)
    if gun:
        gunes(gun, (0.75 if sag else -0.75, -0.62, 0.62), orta=(0, 0, 0), aralik=0.6)


@kare("araba-yolu")
def _():
    cocuk_odasi("#b3a48c")
    u = yol(7, 12)
    cek(u, 8, 20, 70, 0.84, (0, 0.0), 9)
    p = arkada(0.88, 0.45)
    ayicik(p.x, 0.45, k=1.9, don=-0.3)
    kupler(arkada(0.13, 0.42).x, 0.42, n=6, s=0.055)
    oda_isik(0.95, 1.8)


@kare("araba-yolu-2")
def _():
    cocuk_odasi("#8fa3ab", "kayin", "krem")
    u = yol(2, -8)
    cek(u, -5, 34, 70, 0.86, (0, 0.0), 10)
    kupler(arkada(0.85, 0.42).x, 0.42, n=5, s=0.055, tohum=3)
    oda_isik(1.0, 1.7, True)


@kare("araba-yolu-3")
def _():
    masa("kayin", 0.6, 1.0)
    duvar("bal", 0.62)
    u = yol(3, 20)
    cek(u, 6, 24, 85, 0.72, (0, 0.0), 8)
    oyuncak_kup(arkada(0.13, 0.17).x, 0.17, s=0.036)
    dik_kitap(arkada(0.98, 0.27).x, 0.28, 6, 3, -1)
    isik(18, 7, 0.02, olc=1.05)
    gunes(1.6, orta=(0, 0, 0))


@kare("araba-yolu-4")
def _():
    cocuk_odasi("#d6c7ae", "orta", "adacayi")
    u = yol(4, -16)
    cek(u, -7, 22, 85, 0.72, (0, 0.0), 8)
    ayicik(arkada(0.13, 0.26).x, 0.26, k=1.3, don=0.3)
    kupler(arkada(0.90, 0.24).x, 0.24, n=4, s=0.045, tohum=5)
    oda_isik(0.65, 1.25, True)


@kare("araba-yolu-5")
def _():
    # Koridorda parkede
    kutu("parke", (7, 7, 0.02), V((0, 0, -0.0098)), 0, mat_ahsap("parke", *AHSAP["mese"], 0.0, derz=0.11), 0)
    duvar("mavi", 0.9)
    kutu("supurgelik", (7, 0.016, 0.09), V((0, 0.892, 0.045)), 0, mat_duz("supur", "#e6dfd2", 0.45), 0.004)
    u = yol(5, 14)
    cek(u, 7, 16, 70, 0.86, (0, 0.0), 9)
    kupler(arkada(0.86, 0.36).x, 0.36, n=5, s=0.055, tohum=7)
    oda_isik(0.95, 1.6)


@kare("araba-yolu-6")
def _():
    masa("orta", 0.6, 1.0)
    duvar("mavi", 0.62)
    u = yol(6, -22)
    cek(u, -7, 26, 85, 0.72, (0, 0.0), 8)
    p = ekran(0.90, 0.24)
    kupa(p.x, p.y + 0.03, 0.5, "#e4dac5")
    oyuncak_kup(arkada(0.11, 0.16).x, 0.16, s=0.036)
    isik(18, 7, 0.02, olc=1.05, sag=True)
    gunes(1.6, (0.75, -0.62, 0.62), orta=(0, 0, 0))


@kare("araba-yolu-7")
def _():
    # Loop yakından
    cocuk_odasi("#b9ad9b", "kayin", "yesil")
    u = yol(7, -14)
    cek(u, -14, 12, 85, 0.90, (0, 0.0), 8)
    kupler(arkada(0.12, 0.5).x, 0.5, n=6, s=0.055, tohum=2)
    oda_isik(1.05, 1.8, True)


# ---------------------------------------------------------------- MAMA KABI STANDI
def mama_yeri(zemin="karo", dv="krem", y=0.42):
    """Mutfak köşesi: zemin karosu ya da parke, dolap kapağı/süpürgelik"""
    if zemin == "karo":
        m = mat_duz("karo", "#c9bfae", 0.35)
        nt = m.node_tree
        g = nt.nodes.new("ShaderNodeNewGeometry")
        t = nt.nodes.new("ShaderNodeTexBrick")
        t.offset = 0.0
        for k, v in (("Color1", rgb("#cfc5b3")), ("Color2", rgb("#c2b7a3")), ("Mortar", rgb("#9c9282")), ("Scale", 1.0), ("Mortar Size", 0.0022), ("Mortar Smooth", 0.2), ("Brick Width", 0.3), ("Row Height", 0.3)):
            t.inputs[k].default_value = v
        nt.links.new(g.outputs["Position"], t.inputs["Vector"])
        nt.links.new(t.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
        kutu("zemin", (6, 6, 0.02), V((0, 0, -0.01)), 0, m, 0)
    else:
        kutu("parke", (6, 6, 0.02), V((0, 0, -0.01)), 0, mat_ahsap("parke", *AHSAP[zemin], 0.0, derz=0.12), 0)
    duvar(dv, y)
    kutu("supurgelik", (6, 0.016, 0.1), V((0, y - 0.008, 0.05)), 0, mat_duz("supur", "#e6dfd2", 0.42), 0.004)


def dolap(y=0.30, renk="#6f7f78", w=0.5):
    """Alt mutfak dolapları"""
    m = mat_duz("dolap", renk, 0.42)
    kutu("baza", (4, 0.02, 0.1), V((0, y + 0.05, 0.05)), 0, mat_duz("bazaK", "#2b2622", 0.6), 0)
    for i in range(-3, 4):
        kutu("kapakD", (w - 0.004, 0.02, 0.62), V((i * w + 0.12, y + 0.01, 0.1 + 0.31)), 0, m, 0.002)
        for dx, dz, bw, bh in ((0, 0.28, w - 0.004, 0.06), (0, -0.28, w - 0.004, 0.06), (w / 2 - 0.032, 0, 0.06, 0.62), (-w / 2 + 0.032, 0, 0.06, 0.62)):
            kutu("cerceveD", (bw, 0.008, bh), V((i * w + 0.12 + dx, y - 0.002, 0.41 + dz)), 0, m, 0.002)
        cubuk("kulpD", V((i * w + 0.12 + w / 2 - 0.05, y - 0.03, 0.55)), V((i * w + 0.12 + w / 2 - 0.05, y - 0.03, 0.67)), 0.005, mat_metal("pirinc", "#b48a45", 0.3))


def mama_doldur(u, sira=("mama",)):
    """Çelik kâselerin içi: kuru mama ve su"""
    ks = [k for k in u.p if u.p[k]["renk"].lower() == "#d6dbe2"]
    ks.sort(key=lambda k: float(u.v[k][:, 0].mean()))
    cel = mat_metal("celikK", "#d6dbe2", 0.16)
    for i, k in enumerate(ks):
        u.p[k].data.materials[0] = cel
        v = u.v[k]
        c = (v.min(0) + v.max(0)) / 2
        zt, zb = float(v[:, 2].max()), float(v[:, 2].min())
        z = zb + (zt - zb) * 0.74
        d = np.hypot(v[:, 0] - c[0], v[:, 1] - c[1])
        kk = np.abs(v[:, 2] - z) < 0.004
        r = float(d[kk].min()) - 0.0006 if kk.any() else float(d.max()) * 0.8
        o = u.yer(float(c[0]), float(c[1]), z)
        if sira[i % len(sira)] == "su":
            silindir("su", r, 0.0006, o, cam("su", "#eef7fa"))
            silindir("suAlt", r * 0.96, 0.0004, o - V((0, 0, 0.012)), cel)
        else:
            q = random.Random(4 + i)
            m = [mat_duz(f"mama{j}", c_, 0.8) for j, c_ in enumerate(("#8a5a30", "#a06c3c", "#744824"))]
            silindir("mamaAlt", r * 0.99, 0.002, o - V((0, 0, 0.006)), m[2])
            ag_ = []
            for mm in m:
                bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=0.0052, location=(0, 0, -50))
                w = bpy.context.active_object
                for p_ in w.data.vertices:
                    p_.co *= 1 + 0.25 * noise.noise(p_.co * 300)
                for pg in w.data.polygons:
                    pg.use_smooth = True
                w.data.materials.append(mm)
                ag_.append(w.data)
            for j in range(int(620 * (r / 0.07) ** 2)):
                a, rr = q.uniform(0, math.tau), r * 0.94 * math.sqrt(q.random())
                h = 0.010 * (1 - (rr / r) ** 2) + q.uniform(-0.005, 0.003)
                kopya("mama", ag_[j % 3], Matrix.Translation(o + V((rr * math.cos(a), rr * math.sin(a), h))) @ Euler((q.uniform(0, 6), q.uniform(0, 6), q.uniform(0, 6))).to_matrix().to_4x4() @ Matrix.Diagonal((1.05, 0.95, 0.6, 1)))


def mama(n):
    return Urun(f"mama-kabi-standi-{n}")


def oyuncak_top(x, y, r=0.032, renk="#c4202b"):
    o = kure(r, mat_duz("topK", renk, 0.75, **{"Sheen Weight": 0.6}))
    o.location = (x, y, r)


def ip_oyuncak(x, y, don=0.3):
    """Düğümlü ip oyuncak"""
    R = Matrix.Translation((x, y, 0.009)) @ Matrix.Rotation(don, 4, "Z")
    for k, c in enumerate(("#e4dac5", "#c4202b", "#2a6fd6")):
        kurdele_ip([R @ V((t * 0.16, 0.005 * math.cos(t * 60 + k * 2.09), 0.005 * math.sin(t * 60 + k * 2.09))) for t in (i / 90 - 0.5 for i in range(91))], 0.0046, c)
    for s in (-1, 1):
        o = kure(0.016, mat_kumas("dugum", "#e4dac5", 500, 1.0))
        o.matrix_world = R @ Matrix.Translation((s * 0.065, 0, 0.006)) @ Matrix.Diagonal((0.9, 1, 1, 1))


@kare("mama-kabi-standi")
def _():
    mama_yeri("karo", "krem", 0.5)
    dolap(0.36, "#6f7f78")
    u = mama(2).koy(don=10)
    mama_doldur(u, ("mama", "su"))
    cek(u, 7, 26, 85, 0.68, (0, 0.0), 8)
    p = ekran(0.12, 0.88)
    oyuncak_top(p.x, p.y)
    isik(26, 9, 0.08, 0.34, olc=1.25)
    gunes(1.6, orta=(0, 0.1, 0.05), aralik=0.5)


@kare("mama-kabi-standi-2")
def _():
    mama_yeri("mese", "adacayi", 0.40)
    u = mama(2).koy(don=-12)
    mama_doldur(u, ("su", "mama"))
    cek(u, -6, 24, 85, 0.70, (0, 0.0), 8)
    bitki(arkada(0.88, 0.26).x, 0.26, 0.24, "zamia", "#e2d9c8", r=0.07)
    p = ekran(0.15, 0.90)
    ip_oyuncak(p.x + 0.02, p.y, 0.3)
    isik(26, 9, 0.08, 0.34, olc=1.25, sag=True)
    gunes(1.6, (0.75, -0.62, 0.62), orta=(0, 0.1, 0.05), aralik=0.5)


@kare("mama-kabi-standi-3")
def _():
    mama_yeri("kayin", "bal", 0.42)
    kutu("matt", (0.42, 0.34, 0.004), V((0, 0, 0.002)), 0.1, mat_kumas("matK", "#6b6a63", 500, 0.9), 0.0015)
    u = mama(3).koy(0, 0, 0.004, 14)
    mama_doldur(u)
    cek(u, 7, 22, 85, 0.66, (0, 0.0), 8)
    p = ekran(0.90, 0.84)
    oyuncak_top(p.x, p.y, 0.03, "#2a6fd6")
    isik(26, 9, 0.08, 0.34, olc=1.2)
    gunes(1.7, orta=(0, 0.1, 0.05), aralik=0.5)


@kare("mama-kabi-standi-4")
def _():
    # Kedi: pencere önünde, minderin yanında
    mama_yeri("orta", "gul", 0.42)
    yumusak(kutu("minder", (0.42, 0.34, 0.09), V((0.33, 0.14, 0.045)), -0.2, mat_kumas("minder", "#cbbfa8", 900, 1.0), 0.042))
    u = mama(4).koy(don=-14)
    mama_doldur(u)
    cek(u, -7, 26, 85, 0.66, (-0.05, 0.0), 8)
    p = ekran(0.14, 0.86)
    oyuncak_top(p.x, p.y, 0.02, "#f2c21a")
    isik(24, 8.5, 0.06, 0.32, olc=1.2)
    gunes(1.9, orta=(0, 0.1, 0.05), aralik=0.5)


@kare("mama-kabi-standi-5")
def _():
    mama_yeri("karo", "tas", 0.55)
    dolap(0.42, "#3f5563")
    u = mama(5).koy(don=12)
    mama_doldur(u)
    cek(u, 6, 20, 85, 0.66, (0, 0.0), 8)
    p = ekran(0.86, 0.90)
    ip_oyuncak(p.x - 0.01, p.y, -0.4)
    isik(22, 8, 0.08, 0.3, olc=1.2)


# ---------------------------------------------------------------- EKLEMLİ EJDERHA
def ejder(n, don=0):
    return Urun(f"eklemli-ejderha-{n}").koy(don=don)


@kare("eklemli-ejderha")
def _():
    masa("ceviz", 0.6)
    duvar("krem", 0.7)
    u = ejder(2, 14)
    cek(u, 6, 32, 85, 0.82, (0, 0.0), 9)
    p = ekran(0.15, 0.22)
    kupa(p.x, p.y + 0.02, 2.5)
    isik(20, 7, 0.02, olc=1.1)
    gunes(1.8, orta=(0, 0, 0))


@kare("eklemli-ejderha-2")
def _():
    # Kitap yığınına tırmanır gibi değil, açık renk masada yakından
    masa("mese", 0.6)
    pencere_onu(0.7, tur="mese", x=0.2)
    u = ejder(2, 96)
    cek(u, -6, 26, 85, 0.80, (0, -0.02), 7)
    bitki(arkada(0.86, 0.22).x, 0.22, 0.17, "zamia", "#e2d9c8", r=0.05)
    pencere_isigi(0.85, 1.3)


@kare("eklemli-ejderha-3")
def _():
    masa("koyu", 0.6)
    duvar("koyu", 0.7)
    u = ejder(3, 8)
    cek(u, 6, 32, 85, 0.84, (0, 0.0), 9)
    p = ekran(0.10, 0.20)
    mum(p.x, p.y + 0.03, 0.07, 0.03)
    isik(30, 9, 0.02, 0.26, olc=1.15)


@kare("eklemli-ejderha-4")
def _():
    masa("kayin", 0.6)
    duvar("mavi", 0.7)
    u = ejder(4, 24)
    cek(u, -6, 32, 85, 0.82, (0, 0.0), 9)
    oyuncak_kup(arkada(0.12, 0.20).x, 0.20, s=0.036)
    p = ekran(0.90, 0.86)
    KL.kalem(V((p.x - 0.05, p.y - 0.02, 0.004)), V((p.x + 0.05, p.y + 0.03, 0.004)), "#d9a72e", 1, 0.12)
    isik(19, 7, 0.02, olc=1.1, sag=True)
    gunes(1.6, (0.75, -0.62, 0.62), orta=(0, 0, 0))


@kare("eklemli-ejderha-5")
def _():
    # Saksının dibinde, güneşlenir gibi
    masa("orta", 0.6)
    pencere_onu(0.7, tur="orta", x=-0.2)
    u = ejder(5, 122)
    cek(u, 6, 28, 85, 0.80, (0, -0.06), 7)
    bitki(arkada(0.86, 0.12).x, 0.12, 0.18, "pilea", "#b98d62", r=0.055)
    p = ekran(0.16, 0.84)
    for i, (a, b, r, c) in enumerate(((0, 0, 0.013, "#8d8577"), (0.028, 0.012, 0.010, "#b3a893"), (-0.02, 0.02, 0.009, "#6f6a60"))):
        AL.cakil(p.x + a, p.y + b, r, c)
    pencere_isigi(0.9, 1.2)


# ---------------------------------------------------------------- ÜRETİCİ DAMGASI
def damga(ad):
    """Döner: (baş + kabartma, sap); dökümde yan yana dururlar"""
    return Urun(f"uretici-damgasi-{ad}", sec="bas|kabartma"), Urun(f"uretici-damgasi-{ad}", sec="sap")


def damga_kur(ad, x, y, z=0.0, don=0.0, ayakta=True):
    """Damga takılı: baş ters (kabartma altta), sap üstünde"""
    b, s = damga(ad)
    b.koy(x, y, z, don, R=Matrix.Rotation(math.pi, 3, "Y"), capa="alt")
    s.koy(x, y, z + b.boy.z - 0.0005, don, capa="kok")
    return b, s


def damga_yatik(ad, x, y, don=0.0, z=0.0, egim=62):
    """Damga yan yatmış: kabartma yüzü kameraya bakar"""
    b, s = damga(ad)
    r = b.boy.y / 2
    T = Matrix.Rotation(math.radians(don), 3, "Z") @ Matrix.Rotation(math.radians(90), 3, "X")
    b.koy(x, y, z, 0, R=T, capa="alt")
    y_ = T @ V((0, 0, 1))
    s.koy(0, 0, 0, 0, R=T @ Matrix.Rotation(math.pi, 3, "X"), capa="alt")
    c = (b.mn + b.mx) / 2 - y_ * (b.boy.z / 2 + s.boy.z / 2 - 0.0005)
    cs = (s.mn + s.mx) / 2
    s.koy(c.x, c.y, c.z - s.boy.x / 2 + 0.0, 0, R=T @ Matrix.Rotation(math.pi, 3, "X"), capa="alt")
    return b, s


def lavanta(x, y, don=0.0, n=9, boy=0.12):
    """Kuru lavanta demeti, masada"""
    q = random.Random(3)
    s, c = mat_duz("lavSap", "#7d8a60", 0.8), mat_duz("lavanta", "#7a6a9e", 0.85)
    R = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(don, 4, "Z")
    k = Y.kure_agi("lav", 0.0028, c, 10)
    for i in range(n):
        a = (i - n / 2) * 0.05 + q.uniform(-0.03, 0.03)
        h = 0.004 + 0.004 * (i % 3)
        p0, p1 = V((0, 0, h)), V((boy * math.cos(a), boy * math.sin(a), h + 0.004))
        cubuk("lavSap", R @ p0, R @ p1, 0.0007, s, 6)
        for j in range(26):
            t = 0.68 + 0.34 * j / 26
            w = q.uniform(0, 6)
            kopya("lav", k, R @ Matrix.Translation(p0.lerp(p1, t) + V((0, math.cos(w) * 0.0028, math.sin(w) * 0.0028))))
    kurdele_ip([R @ V((0.02 + 0.001 * i, 0.006 * math.cos(i * 1.2), 0.007 + 0.006 * math.sin(i * 1.2))) for i in range(18)], 0.0008, "#c9b48a")


@kare("uretici-damgasi")
def _():
    masa("mese", 0.6)
    duvar("tas", 0.8)
    kutu("kagitA", (0.24, 0.18, 0.0004), V((0, 0.0, 0.0002)), 0.1, mat_duz("kraft", "#b9946a", 0.85), 0)
    iz = Urun("uretici-damgasi-sabun-iz").koy(-0.032, -0.012, 0.0005, 12)
    b, s = damga_yatik("sabun", 0.055, 0.004, 22, 0.0005)
    cek([iz, b, s], 6, 30, 85, 0.68, (0, 0.0), 8)
    p = ekran(0.14, 0.16)
    for i in range(3):
        yumusak(kutu("sabun", (0.084, 0.056, 0.024), V((p.x + 0.004 * i, p.y + 0.03, 0.012 + 0.0243 * i)), 0.2 - 0.12 * i, mat_duz(f"sb{i}", ("#d8c7a0", "#b9c0a6", "#e2d3c0")[i], 0.55, **{"Subsurface Weight": 0.15}), 0.004), 4)
    p = ekran(0.80, 0.18)
    lavanta(p.x - 0.03, p.y + 0.01, 0.2)
    isik(13, 5, 0.02, olc=0.85)
    gunes(1.6, orta=(0, 0, 0))


@kare("uretici-damgasi-2")
def _():
    # Çömlekçi tezgâhı
    masa("koyu", 0.6)
    duvar("kil", 0.9)
    kutu("tahta", (0.34, 0.24, 0.014), V((0, 0.01, 0.007)), 0.05, masa_mat("kayin"), 0.002)
    iz = Urun("uretici-damgasi-seramik-iz").koy(-0.034, -0.006, 0.0142, 10)
    b, s = damga_yatik("seramik", 0.05, 0.002, 20, 0.0142)
    cek([iz, b, s], 6, 32, 85, 0.68, (0, 0.0), 8)
    p = ekran(0.16, 0.12)
    doner("comlek", [(0, 0), (0.03, 0), (0.042, 0.02), (0.046, 0.045), (0.043, 0.06), (0.040, 0.06), (0.043, 0.045), (0.038, 0.02), (0.027, 0.004), (0, 0.004)], V((p.x, p.y + 0.05, 0)), mat_duz("kilC", "#b7714f", 0.8))
    p = ekran(0.86, 0.14)
    for i, (a, c) in enumerate(((0.0, "#d9b48a"), (0.18, "#8a5a36"))):
        y_ = V((math.cos(a - 0.4), math.sin(a - 0.4), 0))
        q0 = V((p.x - 0.05, p.y + 0.03 + 0.018 * i, 0.005))
        cubuk("alet", q0, q0 + y_ * 0.13, 0.0042, mat_duz(f"alet{i}", c, 0.6), 16)
    isik(14, 5, 0.03, olc=0.85, sag=True)
    gunes(1.5, (0.75, -0.62, 0.62), orta=(0, 0, 0))


@kare("uretici-damgasi-3")
def _():
    ortu("#cfc4ae", 0.6)
    duvar("adacayi", 0.8)
    iz = Urun("uretici-damgasi-mum-iz").koy(-0.034, 0.0, 0, 15)
    b, s = damga_yatik("mum", 0.045, -0.006, 20)
    cek([iz, b, s], 6, 32, 85, 0.68, (0, 0.0), 8)
    mum(arkada(0.13, 0.12).x, 0.12, 0.06, 0.03)
    p = ekran(0.84, 0.16)
    lavanta(p.x - 0.04, p.y + 0.01, 0.1)
    isik(13, 5, 0.02, olc=0.85)


@kare("uretici-damgasi-4")
def _():
    # Farklı başlar ve saplar
    masa("ceviz", 0.6)
    duvar("krem", 0.8)
    A = damga_kur("sabun", -0.08, 0.045, 0, 15)
    B = damga_kur("seramik", 0.0, 0.055, 0, -10)
    C = damga_kur("mum", 0.08, 0.045, 0, 20)
    D, F = damga("muhur")
    D.koy(-0.058, -0.030, 0, 20)
    F.koy(0.0, -0.038, 0, 10)
    E1 = Urun("uretici-damgasi-sabun", sec="bas|kabartma").koy(0.060, -0.030, 0, -14)
    cek([*A, *B, *C, D, E1, F], 5, 30, 85, 0.88, (0, 0.0), 10)
    p = ekran(0.92, 0.10)
    bitki(p.x + 0.01, p.y + 0.05, 0.12, "pilea", "#e2d9c8", r=0.04)
    isik(15, 5.5, 0.02, olc=0.95)
    gunes(1.6, orta=(0, 0, 0))
