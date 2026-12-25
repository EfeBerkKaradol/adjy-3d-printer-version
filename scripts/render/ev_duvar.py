# -*- coding: utf-8 -*-
"""Ev sahneleri (bkz. ev_kareler.py)"""
from ev_ortak import *  # noqa: F401,F403
from ev_ortak import DS, DV, HK, LT, MS, SK
from ev_yilbasi import ic_isik, kapi_boyali, silme


def asili(u, renk="kum", tur="ceviz", bos=0.05, yaw=8, egim=4, dol=0.6, kay=(0, 0.06), f=8, z=None, on=0.34, rul=0.0, zemin=None):
    """Ürün duvarda (y = 0), altında konsol (z = 0). zemin: duvarı kuran işlev (tuğla, çıta…)"""
    (zemin or (lambda: duvar(renk, 0.0)))()
    if tur:
        masa(tur, 0.0, on)
    u.koy(0, 0, z if z is not None else u.boy.y / 2 + bos, 0, "duvar", rul=rul)
    return cek(u, yaw, egim, 85, dol, kay, f)


def yalayan(ana=11, dolgu=2.6, orta=0.12, sag=False, dunya=0.24, olc=0.85, gun=1.8, aralik=0.36):
    """Duvarı yandan yalayan pencere ışığı: kabartma ve gölge okunur"""
    s = -1 if sag else 1
    h = V((0, 0, orta))
    isik_alan("ana", V((-1.25 * s, -0.42, 0.55 + orta)) * olc, h, 0.42 * olc, ana * olc * olc, (1.0, 0.955, 0.89))
    isik_alan("dolgu", V((1.0 * s, -1.2, 0.4)) * olc, h, 1.1 * olc, dolgu * olc * olc, (0.94, 0.965, 1.0))
    dunya_isigi(dunya, 0.6)
    if gun:
        gunes(gun, (-0.8 * s, -0.62, 0.5), orta=(0, 0, orta), aralik=aralik)


def kuru_vazo(x, y, renk="#cbb79c", olc=1.0, z=0.0, tohum=6, n=5, boy=0.26):
    """Küçük şişe vazo ve pampas"""
    m = mat_duz("vazoS", renk, 0.75)
    pr = [(0, 0), (0.026, 0), (0.036, 0.012), (0.040, 0.035), (0.034, 0.062), (0.016, 0.084), (0.011, 0.10), (0.0125, 0.112), (0.0105, 0.112), (0.009, 0.10), (0.012, 0.085)]
    doner("vazo", [(a * olc, b * olc) for a, b in pr], V((x, y, z)), m)
    pampas(V((x, y, z + 0.108 * olc)), n, boy * olc, 0.009 * olc, tohum=tohum)


def okaliptus(x, y, renk="#e2d9c8", olc=1.0, z=0.0, tohum=2, boy=0.2, n=6):
    m = mat_duz("vazoS", renk, 0.5)
    pr = [(0, 0), (0.028, 0), (0.034, 0.01), (0.036, 0.05), (0.032, 0.095), (0.024, 0.118), (0.025, 0.128), (0.0225, 0.128), (0.021, 0.118), (0.028, 0.095)]
    doner("vazo", [(a * olc, b * olc) for a, b in pr], V((x, y, z)), m)
    dallar(V((x, y, z + 0.122 * olc)), boy * olc, n, 0.02 * olc, tohum)


def seramik(x, y, r=0.05, renk="#8f9a86", z=0.0):
    DV.kase(x, y, z, renk, r / 0.09)


def yastikli(renk="#cfc6b6", kir=("#b5673f", "#e6ddc9"), z=0.0, y=-0.22):
    """Duvarın önünde koltuk sırtı ve kırlentler; üst kenar z"""
    k = mat_kumas("kanepe", renk, 1500, 0.9, 0.5)
    yumusak(kutu("sirt", (2.2, 0.2, 0.5), V((0, y, z - 0.25)), 0, k, 0.08))
    for i, c in enumerate(kir):
        s = -1 if i % 2 == 0 else 1
        yastik("kirlent", V((s * 0.30, y - 0.20, z - 0.10)), (0.42, 0.42, 0.15), Euler((math.radians(74), 0, s * 0.2)), mat_kumas(f"kir{i}", c, 1500, 0.8), i * 3.0)


# ---------------------------------------------------------------- KUM TEPESİ PANOSU
@kare("kum-tepesi-pano")
def _():
    u = Urun("kum-tepesi-pano-5")
    asili(u, "kil", "ceviz", 0.045, 9, 5, 0.58, (0.05, 0.14))
    kuru_vazo(-0.122, -0.07, "#d9cbb4", 0.95)
    zz = kitaplar(0.155, -0.09, -0.12, 4, n=2)
    seramik(0.15, -0.09, 0.028, "#8f9a86", zz)
    yalayan(12, 2.6, 0.1)


@kare("kum-tepesi-pano-2")
def _():
    u = Urun("kum-tepesi-pano-2")
    asili(u, "beyaz", "mese", 0.05, -9, 5, 0.6, (0.0, 0.12))
    okaliptus(0.155, -0.075, "#d8cdb9", 0.85, boy=0.15)
    kitaplar(-0.15, -0.10, 0.15, 7, n=1)
    yalayan(9, 2.4, 0.1, True)


@kare("kum-tepesi-pano-3")
def _():
    # Galeri duvarı: çerçeveler arasında
    u = Urun("kum-tepesi-pano-3")
    duvar("krem", 0.0)
    u.koy(0, 0, 0, 0, "duvar")
    cek(u, 10, 0, 85, 0.5, (0, 0), 9)
    tablo(-0.205, 0, 0.03, 0.2, 0.26, 0, ("#8a4b2f", "#e3c79a", "#4b5a5e"))
    tablo(0.205, 0, -0.03, 0.2, 0.28, 1, ("#b5673f", "#d9c9a8", "#41584b"))
    tablo(0.0, 0, 0.198, 0.24, 0.18, 0, ("#41584b", "#d9c9a8", "#c9714d"))
    tablo(0.0, 0, -0.198, 0.24, 0.18, 1, ("#4b5a5e", "#e3c79a", "#8a4b2f"))
    yalayan(11, 2.6, 0.0)


@kare("kum-tepesi-pano-4")
def _():
    u = Urun("kum-tepesi-pano-4")
    asili(u, "yesil", "koyu", 0.075, 10, 5, 0.6, (-0.03, 0.16))
    mum(-0.10, -0.08, 0.05, 0.022)
    mum(-0.145, -0.055, 0.085, 0.022)
    okaliptus(0.142, -0.06, "#b98d62", 0.75, boy=0.10)
    yalayan(15, 3.4, 0.1)


@kare("kum-tepesi-pano-5")
def _():
    # Oturma köşesinde, koltuğun üstünde
    u = Urun("kum-tepesi-pano-5")
    asili(u, "adacayi", None, yaw=-8, egim=3, dol=0.56, kay=(0.0, 0.32), z=0.14)
    yastikli("#d8cfbf", ("#b5673f", "#e6ddc9"), 0.03)
    yalayan(12, 2.8, 0.1, True)


# ---------------------------------------------------------------- ÇÖL UFKU PANOSU
@kare("col-ufku-pano")
def _():
    u = Urun("col-ufku-pano-5")
    asili(u, "mavi", "mese", 0.05, 8, 4, 0.66, (0.06, 0.10))
    kuru_vazo(-0.125, -0.08, "#d9cbb4", 1.0)
    mum(0.115, -0.08, 0.06, 0.026)
    yalayan(13, 3, 0.13)


@kare("col-ufku-pano-2")
def _():
    u = Urun("col-ufku-pano-2")
    asili(u, "krem", "ceviz", 0.055, -9, 5, 0.62, (0.0, 0.12))
    kitaplar(-0.14, -0.10, 0.12, 5, n=2)
    okaliptus(0.145, -0.075, "#cbb79c", 0.8, boy=0.13)
    yalayan(11, 2.6, 0.12, True)


@kare("col-ufku-pano-3")
def _():
    u = Urun("col-ufku-pano-3")
    asili(u, "tas", None, yaw=10, egim=2, dol=0.62, kay=(0, 0.22), z=0.16)
    yastikli("#5f6b66", ("#d98f2e", "#e6ddc9"), 0.045)
    yalayan(12, 2.8, 0.14)


@kare("col-ufku-pano-4")
def _():
    # Yatak başı, komodin ve lamba
    u = Urun("col-ufku-pano-4")
    asili(u, "kil", "ceviz", 0.05, -7, 4, 0.66, (0.03, 0.10))
    p = arkada(0.12, -0.08)
    mum(p.x, -0.07, 0.10, 0.026)
    p = arkada(0.86, -0.1)
    seramik(p.x, -0.10, 0.045, "#e2d9c8")
    yalayan(12, 3, 0.12, True)


@kare("col-ufku-pano-5")
def _():
    # Kitap rafının üstünde
    u = Urun("col-ufku-pano-5")
    asili(u, "adacayi", "koyu", 0.045, 11, 4, 0.66, (0, 0.10))
    dik_kitap(-0.10, -0.10, 4, 5, -1, boy=(0.15, 0.19))
    bitki(0.14, -0.08, 0.10, "pilea", "#cbb79c", r=0.036)
    yalayan(12, 2.8, 0.13)


# ---------------------------------------------------------------- FOTO DUVAR PANOSU
@kare("foto-duvar-panosu")
def _():
    u = Urun("foto-duvar-panosu-5")
    asili(u, "krem", "mese", 0.05, 8, 4, 0.62, (0.0, 0.12))
    okaliptus(-0.17, -0.075, "#e2d9c8", 0.85, boy=0.15)
    kitaplar(0.15, -0.10, -0.15, 8, n=2)
    yalayan(10, 2.6, 0.12)


@kare("foto-duvar-panosu-2")
def _():
    # Koltuğun üstünde üçlü takım
    u = Urun("foto-duvar-panosu-2")
    asili(u, "gri", None, yaw=7, egim=2, dol=0.76, kay=(0, 0.12), z=0.25)
    yastikli("#cfc6b6", ("#6d5a86", "#e6ddc9"), 0.06, -0.3)
    yalayan(17, 4, 0.2, olc=1.1, aralik=0.5)


@kare("foto-duvar-panosu-3")
def _():
    u = Urun("foto-duvar-panosu-3")
    duvar("kum", 0.0)
    u.koy(0, 0, 0, 0, "duvar")
    cek(u, -9, 0, 85, 0.52, (0, 0.05), 9)
    tablo(-0.235, 0, -0.02, 0.22, 0.29, 1, ("#3a3a3c", "#cfc6b6", "#7c7a76"))
    tablo(0.235, 0, 0.03, 0.22, 0.29, 0, ("#7c7a76", "#cfc6b6", "#3a3a3c"))
    kutu("raf", (0.9, 0.12, 0.022), V((0, -0.06, -0.152)), 0, masa_mat("ceviz"), 0.002)
    seramik(0.12, -0.06, 0.035, "#e2d9c8", -0.141)
    yalayan(12, 3, 0.0, True)


@kare("foto-duvar-panosu-4")
def _():
    # Masada, ayağında
    u = Urun("foto-duvar-panosu-4", ayakli=12)
    masa("ceviz", 0.42)
    duvar("bal", 0.42)
    u.koy(0, 0, 0, 10)
    cek(u, 6, 8, 85, 0.68, (0.02, 0.0), 6)
    kitaplar(arkada(0.13, 0.17).x, 0.17, 0.15, 3)
    p = ekran(0.86, 0.72)
    kupa(p.x + 0.01, p.y + 0.02, 0.4, "#e4dac5")
    isik(14, 5, 0.09)
    gunes(1.8)


@kare("foto-duvar-panosu-5")
def _():
    # Çocuk odası rafının üstünde
    u = Urun("foto-duvar-panosu-5")
    asili(u, "mavi", "kayin", 0.045, -10, 4, 0.62, (0, 0.12))
    oyuncak_kup(-0.13, -0.09)
    bitki(0.155, -0.07, 0.09, "feslegen", "#e2d9c8", r=0.034)
    yalayan(12, 3, 0.12, True)


def oyuncak_kup(x, y, z=0.0, don=0.3, s=0.034, renk=("#d9a72e", "#b3322c", "#2f5d86", "#e4dac5")):
    """Ahşap oyun küpleri: iki altta, biri üstte"""
    for i, (dx, dz, d) in enumerate(((-0.55, 0, 0.1), (0.55, 0, -0.25), (0.02, 1, 0.5))):
        kutu("kup", (s, s, s), V((x + dx * s * 1.1, y, z + s / 2 + dz * s)), don + d, mat_duz(f"kup{i}", renk[i], 0.5), 0.002)


# ---------------------------------------------------------------- SES DALGASI PLAKETİ
@kare("ses-dalgasi-plaketi")
def _():
    u = Urun("ses-dalgasi-plaketi-4")
    asili(u, "kum", "mese", 0.085, 8, 5, 0.76, (0, 0.2))
    okaliptus(-0.158, -0.05, "#e2d9c8", 0.6, boy=0.10)
    kitaplar(0.12, -0.09, -0.1, 6, n=2)
    yalayan(12, 3, 0.1)


@kare("ses-dalgasi-plaketi-2")
def _():
    u = Urun("ses-dalgasi-plaketi-2", ayakli=12)
    masa("ceviz", 0.35)
    duvar("adacayi", 0.35)
    u.koy(0, 0, 0, 10)
    cek(u, 6, 9, 85, 0.66, (0, 0.0), 6)
    x = arkada(0.16, 0.13).x
    bitki(x, 0.13, 0.13, "pilea", "#e2d9c8", r=0.045)
    kitaplar(arkada(0.82, 0.16).x, 0.16, -0.1, 4)
    isik(13, 5, 0.05, olc=0.9)
    gunes(1.8, orta=(0, 0.1, 0.08))


@kare("ses-dalgasi-plaketi-3")
def _():
    u = Urun("ses-dalgasi-plaketi-3")
    duvar("gul", 0.0)
    u.koy(0, 0, 0, 0, "duvar")
    cek(u, -10, 0, 85, 0.5, (0, 0.04), 9)
    tablo(0.152, 0, 0.02, 0.14, 0.19, 0, ("#c9714d", "#e3c79a", "#41584b"))
    tablo(-0.152, 0, 0.0, 0.14, 0.19, 1, ("#8a4b2f", "#d9c9a8", "#4b5a5e"))
    kutu("raf", (0.8, 0.1, 0.018), V((0, -0.05, -0.115)), 0, masa_mat("mese"), 0.002)
    seramik(-0.03, -0.05, 0.03, "#e2d9c8", -0.106)
    yalayan(12, 3, 0.0, True)


@kare("ses-dalgasi-plaketi-4")
def _():
    # Yatak başında
    u = Urun("ses-dalgasi-plaketi-4")
    asili(u, "lacivert", None, yaw=-9, egim=2, dol=0.76, kay=(0, 0.24), z=0.115)
    yastikli("#b9ad9b", ("#e6ddc9",), 0.030)
    yalayan(17, 4, 0.12, True)


@kare("ses-dalgasi-plaketi-5")
def _():
    u = Urun("ses-dalgasi-plaketi-5", ayakli=12)
    masa("mese", 0.32)
    duvar("krem", 0.32)
    u.koy(0, 0, 0, -10)
    cek(u, -8, 10, 85, 0.64, (0, 0.0), 6)
    mum(arkada(0.14, 0.09).x, 0.09, 0.055, 0.026)
    vx = arkada(0.84, 0.12).x
    kuru_vazo(vx, 0.12, "#8f9a86", 0.8, boy=0.2)
    p = ekran(0.8, 0.9)
    halka(p.x, p.y, 0.0014, 0.0095, 0.0013, "#c9a35a")
    halka(p.x + 0.013, p.y + 0.005, 0.0014, 0.0085, 0.0013, "#c9a35a")
    isik(13, 5, 0.05, olc=0.9, sag=True)
    gunes(1.7, (0.75, -0.62, 0.62), orta=(0, 0.1, 0.08))


# ---------------------------------------------------------------- NEON SAHİL TABELASI
def neon_isik(sag=False, ana=8, mor=7, turk=5, dunya=0.14):
    """Loş oda: yanlardan renkli dolgu, önden sıcak ışık"""
    s = -1 if sag else 1
    isik_alan("ana", V((-0.7 * s, -0.95, 0.7)), V((0, 0, 0.08)), 0.5, ana, (1.0, 0.92, 0.82))
    isik_alan("mor", V((-1.0 * s, -0.12, 0.25)), V((0, 0.02, 0.1)), 0.35, mor, (0.9, 0.25, 0.75))
    isik_alan("turk", V((1.0 * s, -0.10, 0.3)), V((0, 0.02, 0.1)), 0.35, turk, (0.15, 0.7, 0.95))
    dunya_isigi(dunya, 0.6)


@kare("neon-sahil-tabela")
def _():
    u = Urun("neon-sahil-tabela-3")
    asili(u, "mavi", "mese", 0.06, 8, 5, 0.62, (0, 0.16))
    bitki(-0.142, -0.06, 0.10, "sapli", "#e2d9c8", r=0.033)
    kitaplar(0.12, -0.09, -0.12, 5, n=2)
    yalayan(12, 3, 0.1)


@kare("neon-sahil-tabela-2")
def _():
    # Oyun masası
    u = Urun("neon-sahil-tabela-2", ayakli=15)
    masa("koyu", 0.36)
    duvar("koyu", 0.36)
    u.koy(0, 0, 0, 8)
    cek(u, 4, 12, 85, 0.62, (0, 0.14), 6)
    MS.klavye(0.05, -0.19, 0.0, 0.05)
    bitki(arkada(0.86, 0.16).x, 0.16, 0.14, "zamia", "#26282c", r=0.045)
    neon_isik(ana=15, mor=9, turk=7, dunya=0.2)


@kare("neon-sahil-tabela-3")
def _():
    u = Urun("neon-sahil-tabela-3")
    asili(u, None, None, yaw=-9, egim=1, dol=0.62, kay=(0, 0.08), z=0.12, zemin=lambda: lambri("#c9c6b8", 0.0, 0.07, -1, 1))
    u.koy(0, -0.0065, 0.12, 0, "duvar")
    kutu("raf", (0.9, 0.11, 0.02), V((0, -0.058, 0.02)), 0, masa_mat("kayin"), 0.002)
    seramik(0.06, -0.055, 0.03, "#7f9aa3", 0.03)
    bitki(-0.09, -0.055, 0.07, "pilea", "#e2d9c8", 0.03, r=0.026)
    yalayan(10, 2.6, 0.1, True)


@kare("neon-sahil-tabela-4")
def _():
    u = Urun("neon-sahil-tabela-4", ayakli=15)
    masa("ceviz", 0.35)
    duvar("lacivert", 0.35)
    u.koy(0, 0, 0, -8)
    cek(u, -6, 9, 85, 0.66, (0, 0.02), 6)
    dik_kitap(arkada(0.90, 0.18).x, 0.2, 5, 9, -1)
    p = ekran(0.08, 0.50)
    kupa(p.x, p.y + 0.03, 2.6, "#2f3a48")
    neon_isik(True, 16, 6, 5, 0.24)


@kare("neon-sahil-tabela-5")
def _():
    u = Urun("neon-sahil-tabela-5", ayakli=15)
    masa("orta", 0.5)
    pencere_onu(0.6, tur="orta", x=-0.2)
    u.koy(0, 0, 0, 10)
    cek(u, 6, 10, 85, 0.64, (0, 0.0), 6)
    bitki(arkada(0.12, 0.12).x, 0.12, 0.12, "pilea", "#c9b9a0", r=0.042)
    p = ekran(0.84, 0.92)
    gozluk(p.x, p.y, 0.5)
    pencere_isigi(0.8, 1.15)


# ---------------------------------------------------------------- KAHRAMAN AMBLEMİ
@kare("kahraman-amblemi")
def _():
    u = Urun("kahraman-amblemi-5")
    asili(u, "mavi", "kayin", 0.03, 8, 4, 0.58, (0, 0.14))
    oyuncak_kup(-0.07, -0.055, s=0.024)
    dik_kitap(0.075, -0.06, 4, 7, 1, boy=(0.085, 0.105))
    yalayan(12, 3, 0.07, olc=0.75)


@kare("kahraman-amblemi-2")
def _():
    # Çalışma masasında kitaplara dayalı
    u = Urun("kahraman-amblemi-2")
    masa("mese", 0.3)
    duvar("bal", 0.3)
    u.koy(0, 0, 0, 10, "dik", 12)
    kitap_y = u.mx.y + 0.004
    dik_kitap(-0.09, kitap_y + 0.085, 6, 3, 1, boy=(0.14, 0.17))
    cek(u, 6, 8, 85, 0.6, (0, 0.0), 6)
    p = ekran(0.85, 0.86)
    oyuncak_kup(p.x, p.y + 0.02, s=0.022)
    isik(13, 5, 0.05, olc=0.8)
    gunes(1.7, orta=(0, 0.1, 0.05))


@kare("kahraman-amblemi-3")
def _():
    u = Urun("kahraman-amblemi-3")
    duvar("tas", 0.0)
    u.koy(0, 0, 0, 0, "duvar")
    cek(u, 9, 0, 85, 0.5, (0, 0.05), 9)
    tablo(-0.125, 0, 0.01, 0.12, 0.16, 0, ("#d9a72e", "#2f5d86", "#b3322c"))
    tablo(0.125, 0, 0.0, 0.12, 0.16, 1, ("#6b4a9b", "#d9a72e", "#2f5d86"))
    kutu("raf", (0.8, 0.09, 0.016), V((0, -0.045, -0.092)), 0, masa_mat("kayin"), 0.002)
    yalayan(11, 3, 0.0, olc=0.8)


@kare("kahraman-amblemi-4")
def _():
    # Gece masası: loş duvar, sıcak lamba
    u = Urun("kahraman-amblemi-4")
    asili(u, "adacayi", "ceviz", 0.03, -9, 4, 0.62, (0, 0.12))
    mum(-0.066, -0.05, 0.035, 0.016)
    seramik(0.066, -0.05, 0.022, "#cbb79c")
    yalayan(12, 3, 0.07, True, olc=0.75)


@kare("kahraman-amblemi-5")
def _():
    # Çocuk odası: ahşap rafta, küplerin arasında
    u = Urun("kahraman-amblemi-5")
    raf_goz("kayin", 0.30, 0.16, "#3f5f74", 0.30, -0.4, 0.28)
    u.koy(0, 0, 0, -8, "dik", 12)
    cek(u, -6, 7, 85, 0.6, (0, 0.0), 6)
    dik_kitap(-0.066, 0.07, 5, 4, -1, boy=(0.14, 0.18))
    kutu("dayanak", (0.12, 0.05, 0.075), V((0.01, u.mx.y + 0.028, 0.0375)), 0.05, masa_mat("orta"), 0.003)
    oyuncak_kup(0.085, 0.03, s=0.026)
    isik(14, 5, 0.05, olc=0.8)


# ---------------------------------------------------------------- HARİTA KABARTMA
def harita(sahne, don=8, egim=14):
    return Urun(sahne).koy(0, 0, 0, don, "dik", egim)


@kare("harita-kabartma")
def _():
    raf_goz("ceviz", 0.33, 0.17, "#77806f", 0.34, -0.45, 0.32)
    u = harita("harita-kabartma-2")
    cek(u, 9, 7, 85, 0.62, (0.0, 0.0), 6)
    dik_kitap(-0.098, 0.05, 6, 6, -1)
    kutu("destek", (0.06, 0.04, 0.10), V((0, u.mx.y + 0.03, 0.05)), 0, masa_mat("koyu"), 0.002)
    bitki(0.15, 0.06, 0.13, "pilea", "#cbb79c", r=0.045)
    isik(17, 6, 0.08)


@kare("harita-kabartma-2")
def _():
    masa("mese", 0.5)
    pencere_onu(0.6, tur="mese", x=0.25)
    u = Urun("harita-kabartma-5").koy(0, 0, 0, 14)
    cek(u, 6, 40, 85, 0.80, (0, -0.04), 8)
    p = ekran(0.92, 0.07)
    kupa(p.x, p.y, 0.5, "#e4dac5")
    p = ekran(0.04, 0.06)
    defter(p.x, p.y + 0.02, 0.3, "#3b4f45")
    pencere_isigi(0.85, 1.0)


@kare("harita-kabartma-3")
def _():
    u = Urun("harita-kabartma-2")
    asili(u, "krem", "ceviz", 0.045, -9, 5, 0.62, (0, 0.12))
    mum(-0.11, -0.08, 0.055, 0.024)
    okaliptus(0.14, -0.06, "#cbb79c", 0.65, boy=0.09)
    yalayan(12, 3, 0.1, True)


@kare("harita-kabartma-4")
def _():
    u = harita("harita-kabartma-3", -8, 14)
    masa("ceviz", 0.34)
    duvar("mavi", 0.34)
    kitaplar(0.0, u.mx.y + 0.085, 0.0, 9)
    cek(u, -7, 9, 85, 0.62, (0, 0.0), 6)
    p = ekran(0.12, 0.80)
    anahtar(p.x, p.y, 0.5)
    anahtar(p.x + 0.012, p.y - 0.018, 0.9, 0.0022, "#c9ccd1")
    okaliptus(arkada(0.90, 0.11).x, 0.11, "#e2d9c8", 0.95, boy=0.15)
    isik(14, 5, 0.07)
    gunes(1.6)


@kare("harita-kabartma-5")
def _():
    u = Urun("harita-kabartma-4")
    asili(u, "yesil", "mese", 0.05, 9, 4, 0.62, (0, 0.12))
    kitaplar(-0.135, -0.09, 0.1, 5, n=1)
    seramik(0.115, -0.09, 0.04, "#cbb79c")
    yalayan(12, 3, 0.1)


# ---------------------------------------------------------------- KAPI TABELASI
def vida_basi(x, y, z, r=0.0035, renk="#b9bcc1"):
    silindir("vida", r, 0.0016, V((0, 0, 0)), mat_metal("vida", renk, 0.3)).matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, "X")


@kare("kapi-tabelasi")
def _():
    u = Urun("kapi-tabelasi-5")
    kapi_boyali("#dcd6c8", -0.19, z=-1.0, kaset=((0.60, 0.72, 1.68), (0.60, 0.72, 0.36)))
    u.koy(-0.02, 0, 0.115, 0, "duvar")
    cek(u, 16, 2, 85, 0.5, (-0.14, 0.12), 9)
    yalayan(8, 2.6, 0.0, gun=1.6)


@kare("kapi-tabelasi-2")
def _():
    # Koyu kapı, pirinç tokmak
    u = Urun("kapi-tabelasi-5")
    K = kapi_boyali("#33413a", 0.0, z=-1.50, kaset=(), kol=False)
    silme(0, 0, -0.02, 0.29, 0.36, K)
    u.koy(0, 0, 0.02, 0, "duvar")
    cek(u, -10, 1, 85, 0.52, (0, 0.08), 9)
    p = mat_metal("pirinc", "#b48a45", 0.25)
    silindir("goz", 0.012, 0.004, V((0, 0, 0)), p).matrix_world = Matrix.Translation((0, 0, 0.125)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    silindir("gozCam", 0.006, 0.0046, V((0, 0, 0)), mat_duz("gozCam", "#111111", 0.05)).matrix_world = Matrix.Translation((0, 0, 0.125)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    halka(0, -0.012, -0.135, 0.036, 0.0045, "#b48a45", (math.radians(82), 0, 0))
    kutu("tokmak", (0.03, 0.014, 0.03), V((0, -0.007, -0.096)), 0, p, 0.006)
    yalayan(11, 3, 0.0, True, gun=1.8)


@kare("kapi-tabelasi-3")
def _():
    # Bahçe kapısı: ahşap çit, sarmaşık
    u = Urun("kapi-tabelasi-2")
    ah = [mat_ahsap(f"cit{i}", *c, dik=True) for i, c in enumerate((("#6b4a30", "#b98a5e"), ("#5f4029", "#a87a50"), ("#74523a", "#c49a70")))]
    for i in range(-6, 7):
        kutu("cit", (0.092, 0.022, 1.8), V((i * 0.097 + 0.03, 0.011, 0.0)), 0, ah[i % 3], 0.004)
    u.koy(0, 0, 0, 0, "duvar")
    cek(u, 9, 0, 85, 0.6, (0, 0), 8)
    q = random.Random(4)
    for s in (-1, 1):
        for j in range(3):
            kurdele_ip([V((s * (0.150 + 0.02 * j + 0.012 * math.sin(i * 0.9 + j * 2)), -0.006, -0.26 + 0.052 * i)) for i in range(11)], 0.0012, "#6b5030")
    for i in range(78):
        s = -1 if i % 5 < 3 else 1
        x, z = s * q.uniform(0.132, 0.215), q.uniform(-0.24, 0.24)
        sarmasik(V((x, -0.012, z)), q)
    yalayan(11, 3, 0.0, gun=2.2, aralik=0.6)


def sarmasik(c, q, r=0.02):
    """Beş loplu sarmaşık yaprağı"""
    m = mat_duz("sarm" + str(q.randrange(3)), ("#2f5230", "#40683a", "#274a30")[q.randrange(3)], 0.42)
    R = Matrix.Translation(c) @ Matrix.Rotation(q.uniform(0, math.tau), 4, "Y") @ Matrix.Rotation(q.uniform(-0.5, 0.5), 4, "X") @ Matrix.Rotation(q.uniform(-0.5, 0.5), 4, "Z") @ Matrix.Scale(q.uniform(0.7, 1.4), 4)

    def f(u, v):
        a = math.tau * u
        k = r * (0.70 + 0.30 * abs(math.cos(2.5 * (a - math.pi / 2))) ** 2.2) * (1.18 if abs(a - math.pi / 2) < 0.6 else 1.0)
        return R @ V((k * v * math.cos(a), 0.004 * v * v + 0.002 * math.cos(5 * a) * v, k * v * math.sin(a)))
    yuzey("sarmasik", 50, 6, f, m, True)
    cubuk("sapS", R @ V((0, 0.002, -0.006)), R @ V((0.004, 0.012, -r * 1.9)), 0.0007, mat_duz("sapS", "#6b5030", 0.8), 8)


@kare("kapi-tabelasi-4")
def _():
    # Çocuk odası/yeni ev: açık renkli kapı pervazının yanı
    u = Urun("kapi-tabelasi-3")
    kapi_boyali("#6f8f9e", 0.0, z=-1.50, kaset=((0.27, 0.29, 1.50), (0.27, 0.29, 1.12), (0.27, 0.29, 1.88)), kol=False)
    u.koy(0, 0, 0, 0, "duvar")
    cek(u, 11, 1, 85, 0.5, (0, 0.0), 9)
    yalayan(10, 3, 0.0, gun=1.8)


@kare("kapi-tabelasi-5")
def _():
    # Apartman girişi: tuğla duvar
    u = Urun("kapi-tabelasi-4")
    tugla(y=0.0)
    u.koy(0, -0.002, 0, 0, "duvar")
    cek(u, -12, 1, 85, 0.6, (0, 0.05), 8)
    kutu("zilKutu", (0.05, 0.014, 0.085), V((0.165, -0.007, -0.01)), 0, mat_metal("celik", "#b9bcc1", 0.35), 0.004)
    silindir("zil", 0.011, 0.004, V((0, 0, 0)), mat_duz("dugme", "#e9e3d6", 0.3)).matrix_world = Matrix.Translation((0.165, -0.014, 0.0)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    yalayan(11, 3, 0.0, True, gun=2.0, aralik=0.5)


# ---------------------------------------------------------------- YILDIZ HARİTASI LAMBASI
def yildiz(n, duvar_="koyu", tur="ceviz", don=0, yaw=6, egim=9, dol=0.62, kay=(0, 0), guc=6.0, y=0.3):
    masa(tur, y)
    duvar(duvar_, y)
    u = Urun(f"yildiz-haritasi-lamba-{n}").koy(don=don)
    z = u.boy.z * 0.36
    isik_nokta(V((0, 0, z)), guc, (1.0, 0.74, 0.46), 0.006)
    cek(u, yaw, egim, 85, dol, kay, 6)
    return u


def gece_oda(ana=2.6, dolgu=1.1, sag=False, dunya=0.11, ay=2.4):
    ana, dolgu = ana * 2.3, dolgu * 2.0
    s = -1 if sag else 1
    isik_alan("ana", V((-0.9 * s, -0.9, 0.8)), V((0, 0, 0.06)), 0.6, ana, (1.0, 0.88, 0.74))
    isik_alan("ay", V((1.1 * s, -0.2, 0.7)), V((0, 0, 0.08)), 0.5, ay, (0.6, 0.74, 1.0))
    isik_alan("dolgu", V((0.4 * s, -1.4, 0.3)), V((0, 0, 0.06)), 0.9, dolgu, (0.8, 0.88, 1.0))
    dunya_isigi(dunya, 0.6)


@kare("yildiz-haritasi-lamba")
def _():
    yildiz(5, "lacivert", "ceviz")
    zz = kitaplar(arkada(0.86, 0.12).x, 0.12, -0.15, 3)
    gozluk(arkada(0.86, 0.1).x, 0.1, 2.7, zz)
    p = ekran(0.12, 0.66)
    kadeh_su(p.x, p.y + 0.03)
    gece_oda(3.4, 1.4)


def kadeh_su(x, y, z=0.0, r=0.033, h=0.1):
    """Su bardağı"""
    doner("bardak", [(0, 0), (r * 0.9, 0), (r * 0.94, 0.003), (r, h), (r - 0.0016, h), (r * 0.9 - 0.001, 0.009), (0, 0.009)], V((x, y, z)), cam())
    doner("su", [(0, 0.0092), (r * 0.9 - 0.0014, 0.0092), (r * 0.95 - 0.0012, h * 0.6), (0, h * 0.6)], V((x, y, z)), cam("su", "#f4fbff"))


@kare("yildiz-haritasi-lamba-2")
def _():
    # Yatak odası, kulübe benzeri ahşap duvar
    yildiz(5, "gri", "koyu", 0, -8, 10, 0.62)
    cerceve(arkada(0.13, 0.17).x, 0.18, 0.15, 0.2, 0.15)
    mum(arkada(0.90, 0.06).x, 0.06, 0.06, 0.024)
    gece_oda(4.0, 1.6, True)


@kare("yildiz-haritasi-lamba-3")
def _():
    yildiz(2, "adacayi", "mese", 0, 8, 9, 0.62)
    oyuncak_kup(arkada(0.13, 0.06).x, 0.06, s=0.036)
    bitki(arkada(0.88, 0.1).x, 0.1, 0.12, "pilea", "#e2d9c8", r=0.042)
    gece_oda(4.6, 1.8)


@kare("yildiz-haritasi-lamba-4")
def _():
    yildiz(3, "koyu", "ceviz", 0, -6, 9, 0.62, guc=9.0)
    sx = arkada(0.87, 0.12).x
    okaliptus(sx, 0.12, "#8f7a5c", 1.0)
    p = ekran(0.12, 0.8)
    defter(p.x, p.y + 0.04, -0.3, "#7a2a26", False)
    gece_oda(4.0, 1.6, True)


@kare("yildiz-haritasi-lamba-5")
def _():
    # Çocuk odası
    yildiz(4, "mavi", "kayin", 0, 7, 9, 0.62, guc=8.0)
    dik_kitap(arkada(0.93, 0.16).x, 0.18, 5, 2, -1, boy=(0.15, 0.2))
    ayicik(arkada(0.12, 0.08).x, 0.08)
    gece_oda(4.4, 1.8)


def ayicik(x, y, z=0.0, k=1.0, renk="#a9794e", don=0.2):
    """Oturan peluş ayı"""
    m, a = mat_kumas("pelus", renk, 1100, 1.0, 0.8), mat_kumas("pelusA", "#dcc3a0", 1100, 1.0, 0.8)
    g = mat_duz("goz", "#17110d", 0.15)
    R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(don, 4, "Z") @ Matrix.Scale(k, 4)
    for (c, s, mm) in (((0, 0, 0.042), (0.040, 0.034, 0.044), m), ((0, -0.004, 0.106), (0.034, 0.031, 0.030), m), ((-0.026, 0, 0.133), (0.012, 0.007, 0.012), m), ((0.026, 0, 0.133), (0.012, 0.007, 0.012), m),
                       ((0, -0.029, 0.099), (0.015, 0.011, 0.011), a), ((0, -0.025, 0.042), (0.024, 0.013, 0.027), a), ((-0.03, -0.034, 0.014), (0.016, 0.03, 0.014), m), ((0.03, -0.034, 0.014), (0.016, 0.03, 0.014), m),
                       ((-0.043, -0.012, 0.055), (0.012, 0.014, 0.026), m), ((0.043, -0.012, 0.055), (0.012, 0.014, 0.026), m), ((-0.012, -0.031, 0.113), (0.0033,) * 3, g), ((0.012, -0.031, 0.113), (0.0033,) * 3, g), ((0, -0.039, 0.103), (0.0045, 0.003, 0.0033), g)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=1)
        o = bpy.context.active_object
        for pg in o.data.polygons:
            pg.use_smooth = True
        o.data.materials.append(mm)
        o.matrix_world = R @ Matrix.Translation(c) @ Matrix.Diagonal((*s, 1))
