# -*- coding: utf-8 -*-
"""Işıklı ürünlerin ev sahneleri: sarkıt avize ve litofan lamba (bkz. ev_kareler.py).

Avizenin ağı urun-renderleri.py'nin dökümünden, litofanınki ../litofan-sahne.py çıktısından
gelir; ikincisi <sahneler dizini>/litofan-sahne klasöründe aranır."""
import bmesh

from ev_ortak import *  # noqa: F401,F403
from ev_ortak import LT, _al
from ev_yilbasi import isik_gecir
from ev_duvar import ayicik, oyuncak_kup


# ---------------------------------------------------------------- SARKIT AVİZE
def avize(n, z, yaw=0, egim=6, lens=55, dol=0.5, kay=(0, 0.1), guc=9.0, oran=0.3, f=5.6, x=0.0, don=0):
    """Tavandan sarkan avize; gövde tabanı z'de. Kadraj yalnız gövdeye göre kurulur."""
    u = Urun(f"avize-{n}", haric="bulb").koy(x, 0, z, don)
    govde = max(u.p, key=lambda a: len(u.v[a]))
    isik_gecir(u, govde, oran)
    kr = u.v[govde]
    alt, ust = float(kr[:, 2].min()) + z, float(kr[:, 2].max()) + z
    cubuk("kablo", V((x, 0, u.mx.z - 0.004)), V((x, 0, 3.2)), 0.003, mat_duz("kabloA", "#1c1b1a", 0.7), 24)
    if guc:
        m = alt + (ust - alt) * 0.52
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.026, location=(x, 0, m))
        a = bpy.context.active_object
        for g in a.data.polygons:
            g.use_smooth = True
        a.data.materials.append(mat_isik("ampulA", "#ffd9a4", 14))
        a.visible_shadow = False
        isik_nokta(V((x, 0, m)), guc, (1.0, 0.78, 0.52), 0.026)
    P = u.dunya[(u.dunya[:, 2] <= ust + 0.001)][::40]
    cek([P], yaw, egim, lens, dol, kay, f, net=V((x, -(ust - alt) * 0.4, (alt + ust) / 2)))
    return u


@kare("avize")
def _():
    # Akşam, yemek masasının üstünde
    masa("ceviz", 0.55, 0.9, 2.6)
    salon(2.4, "krem")
    avize(5, 0.36, 6, 10, 50, 0.5, (0.0, 0.18), guc=3.6, oran=0.2)
    kase_meyve(arkada(0.56, 0.40).x, 0.40)
    isik_alan("ana", V((-1.5, -1.2, 1.5)), V((0, 0, 0.3)), 0.9, 34, (1.0, 0.9, 0.78))
    isik_alan("dolgu", V((1.6, -1.2, 0.9)), V((0, 0, 0.3)), 1.1, 9, (0.88, 0.93, 1.0))
    dunya_isigi(0.16, 0.6)


def kase_meyve(x, y, r=0.12):
    """Ahşap kâsede limon ve elma"""
    m = mat_ahsap("kaseA", "#6b4427", "#a9764a", 0)
    doner("kaseA", [(0, 0), (r * 0.42, 0), (r * 0.8, 0.022), (r, 0.062), (r - 0.006, 0.063), (r * 0.76, 0.028), (0, 0.010)], V((x, y, 0)), m)
    elma(V((x - 0.045, y - 0.01, 0.052)), 0.036)
    elma(V((x + 0.04, y + 0.03, 0.052)), 0.036, yesil=True)
    limon(V((x + 0.035, y - 0.045, 0.048)), 0.026)
    limon(V((x - 0.02, y - 0.065, 0.047)), 0.026, 1.0)
    elma(V((x - 0.01, y + 0.055, 0.056)), 0.036)


@kare("avize-2")
def _():
    # Gündüz mutfağı: tezgâhın üstünde
    mutfak("mermer", ("#5f7f86", "#587780", "#68888e"), y=0.62, tahta=True, tx=-0.40)
    avize(2, 0.36, -8, 8, 50, 0.55, (0.02, 0.14), guc=2.2, oran=0.16)
    bitki(arkada(0.84, 0.40).x, 0.40, 0.22, "feslegen", "#d8d3c8")
    isik_alan("ana", V((-1.4, -1.1, 1.3)), V((0, 0, 0.3)), 0.8, 40, (1.0, 0.95, 0.88))
    isik_alan("dolgu", V((1.5, -1.0, 0.7)), V((0, 0, 0.3)), 1.1, 13, (0.92, 0.96, 1.0))
    dunya_isigi(0.26, 0.6)


@kare("avize-3")
def _():
    # Gece, komodinin üstünde başucu ışığı
    duvar("yesil", 0.42)
    masa("ceviz", 0.42, 0.5, 2.4)
    avize(3, 0.20, 7, 7, 60, 0.56, (0.03, 0.14), guc=2.6, oran=0.24)
    zz = kitaplar(arkada(0.84, 0.16).x, 0.16, -0.12, 4)
    gozluk(arkada(0.84, 0.14).x, 0.14, 2.7, zz)
    dallar(vazo_yer(arkada(0.14, 0.20).x, 0.20), 0.24, 6, 0.012, 3)
    isik_alan("ana", V((-1.2, -1.1, 1.1)), V((0, 0, 0.25)), 0.7, 13, (1.0, 0.88, 0.74))
    isik_alan("ay", V((1.3, -0.4, 0.9)), V((0, 0, 0.25)), 0.6, 5, (0.62, 0.75, 1.0))
    dunya_isigi(0.10, 0.6)


def vazo_yer(x, y, renk="#d6cbb8"):
    """Küçük vazo; dalların çıkacağı ağzı döndürür"""
    doner("vazoI", [(0, 0), (0.034, 0), (0.046, 0.03), (0.042, 0.065), (0.019, 0.10), (0.021, 0.118), (0.016, 0.118), (0.014, 0.10), (0, 0.09)], V((x, y, 0)), mat_duz("vazoI", renk, 0.6))
    return V((x, y, 0.116))


@kare("avize-4")
def _():
    # Pencere önü kahvaltı masası, ışık sönük
    pencere_onu(on=0.7, y=0.55)
    avize(4, 0.20, 5, 6, 60, 0.52, (0.0, 0.16), guc=0, oran=0.12)
    kupa(arkada(0.8, 0.12).x, 0.12, 0.5)
    bitki(arkada(0.15, 0.24).x, 0.24, 0.17, "pilea", "#e4ded2")
    pencere_isigi(0.8, 1.1)


@kare("avize-5")
def _():
    # Yakından, akşam: ışık dilimlerin arasından süzülür
    duvar("lacivert", 0.55)
    kutu("konsol", (3, 0.5, 0.034), V((0, 0.3, -0.017)), 0, masa_mat("orta"), 0.004)
    avize(5, 0.24, -10, 2, 70, 0.62, (0.0, 0.1), guc=3.2, oran=0.24)
    dik_kitap(arkada(0.95, 0.34).x, 0.36, 5, 3, -1)
    isik_alan("ana", V((-1.2, -1.1, 1.0)), V((0, 0, 0.34)), 0.6, 15, (1.0, 0.9, 0.78))
    isik_alan("dolgu", V((1.3, -0.8, 0.5)), V((0, 0, 0.3)), 0.9, 5, (0.7, 0.82, 1.0))
    dunya_isigi(0.12, 0.6)


# ---------------------------------------------------------------- LİTOFAN LAMBA
LF = _al("litofan_blender", "bin_oku", "ag", "katman", "mat_govde", "mat_pla", "isiyan", "Lamba", "haric", "fotograf", "foto_cerceve", "kablo")
LF.ad.update(LED=(1.0, 0.72, 0.40), SOGURMA=(0.98, 1.38, 2.05), bmesh=bmesh, FOTO=os.path.join(BURASI, "..", "..", "public", "tasarim-araclari", "litofan-lamba", "assets", "photos"))


def lamba(ad, x=0.0, y=0.0, don=0.0, isik_=1.0, **k):
    LF.ad["KLASOR"] = os.path.join(SAHNELER[0], "litofan-sahne")
    l = LF.Lamba(ad, (x, y, 0), math.radians(don), **k)
    l.isik(isik_ * 0.8)
    r, h = l.spec["en"] / 2000, l.spec["boy"] / 1000
    d = l.spec["derin"] / 2000
    l.nokta = [V((x + r * math.cos(t), y + d * math.sin(t), z)) for z in (0, h * 0.5, h) for t in (i * math.tau / 24 for i in range(24))]
    return l


def gece(lambalar, ana=8, ay=5, dolgu=3, sag=False, dunya=0.015, olc=1.0):
    """Loş oda; soğuk ve yan ışıklar yanan fotoğrafı soldurmasın diye gövdeye vurmaz"""
    s = -1 if sag else 1
    isik_alan("ana", V((-1.1 * s, -1.0, 0.9)) * olc, V((0, 0, 0.08)), 0.7, ana, (1.0, 0.85, 0.68))
    isik_alan("ay", V((1.2 * s, -0.4, 0.9)) * olc, V((0, 0, 0.08)), 0.6, ay, (0.58, 0.72, 1.0))
    isik_alan("dolgu", V((0.3 * s, -1.6, 0.5)) * olc, V((0, 0, 0.08)), 1.1, dolgu, (1.0, 0.86, 0.72))
    for i in ("ana", "ay", "dolgu"):
        LF.haric(i, *[l.govde for l in lambalar])
    dunya_isigi(dunya, 0.6)
    poz(-0.2)


@kare("litofan-lamba")
def _():
    # Gece, yatak başucu
    l = lamba("portre", don=4)
    LT.komodin()
    duvar((0.33, 0.27, 0.22, 1), 0.27)
    LT.baslik(0.235, 1.95, 0.215, 0.44, mat_kumas("dosek", "#8a7f6c", 1900))
    LT.yatak(0.25)
    cek([l.nokta], -8, 17, 75, 0.54, (0.06, 0.04), 5.6)
    LF.foto_cerceve(V((-0.128, -0.05, 0)), 0.105, 0.135, math.radians(20), "rembrandt_portrait.jpg")
    kitaplar(0.135, 0.10, 0.1, 5)
    gozluk(0.115, -0.10, 2.7)
    LF.kablo([(0, 0.05, 0.004), (0, 0.075, 0.003), (-0.03, 0.12, 0.003), (-0.12, 0.165, 0.003), (-0.262, 0.17, 0.003), (-0.284, 0.17, -0.01), (-0.286, 0.17, -0.3)])
    gece([l], 18, 8, 9)


@kare("litofan-lamba-2")
def _():
    # Aynı lamba: solda sönük, sağda yanık
    a, b = lamba("portre", -0.098, 0, 12, 0), lamba("portre", 0.098, 0, -6, 1)
    masa("orta", 0.4, 0.9)
    duvar("adacayi", 0.4)
    cek([a.nokta + b.nokta], 0, 11, 85, 0.74, (0, 0.02), 9)
    isik_alan("gun", V((-1.3, -0.6, 0.8)), V((-0.09, 0, 0.09)), 0.4, 19, (1.0, 0.96, 0.9))
    isik_alan("dolgu", V((0.9, -1.6, 0.8)), V((0, 0, 0.08)), 1.1, 9, (1.0, 0.88, 0.74))
    for i in ("gun", "dolgu"):
        LF.haric(i, b.govde)
    dunya_isigi(0.02, 0.6)
    poz(-0.2)


@kare("litofan-lamba-3")
def _():
    # Pencere önü, şehir ışıkları
    l = lamba("altigen", don=-14)
    kutu("denizlik", (2.6, 1.3, 0.035), V((0, -0.35, -0.0175)), 0, masa_mat("ceviz"), 0.005)
    dm = mat_duvar("duvar", (0.34, 0.29, 0.24, 1))
    for x in (-1.2, 1.2):
        kutu("duvar", (1.4, 0.12, 3), V((x * 0.98, 0.33, 0.8)), 0, dm, 0)
    kutu("duvarAlt", (3, 0.12, 0.6), V((0, 0.33, -0.31)), 0, dm, 0)
    LT.gece_penceresi(0, 0.33, 1.0, 1.25, 0.02)
    cek([l.nokta], 5, 10, 85, 0.58, (0.02, 0.02), 5)
    dallar(vazo_yer(arkada(0.12, 0.10).x, 0.10, "#a9775a"), 0.26, 6, 0.012, 3)
    kupa(ekran(0.87, 0.74).x, -0.03, -0.35)
    LF.kablo([(0, 0.05, 0.004), (0.0, 0.085, 0.003), (0.05, 0.15, 0.003), (0.2, 0.19, 0.003), (0.6, 0.2, 0.003)])
    gece([l], 14, 7, 8)


@kare("litofan-lamba-4")
def _():
    # Çalışma odası konsolu, yanında fotoğrafın aslı
    l = lamba("panel", don=8)
    masa("orta", 0.36, 0.9)
    duvar("lacivert", 0.36)
    cek([l.nokta], -4, 12, 85, 0.6, (-0.04, 0.0), 6)
    LF.foto_cerceve(V((arkada(0.9, 0.10).x, 0.10, 0)), 0.17, 0.13, math.radians(-14), "kackar_alpine.jpg")
    dik_kitap(arkada(0.03, 0.2).x, 0.22, 4, 5, 1, boy=(0.15, 0.19))
    LF.kablo([(0, 0.05, 0.004), (0, 0.09, 0.003), (0.05, 0.17, 0.003), (0.3, 0.22, 0.003), (0.8, 0.2, 0.003)], 0.0019)
    gece([l], 20, 8, 9)


@kare("litofan-lamba-5")
def _():
    # Çocuk odası, uyku vakti
    l = lamba("ay", don=-42, isik_=1.15)
    masa("ceviz", 0.36, 0.9)
    duvar("mavi", 0.36)
    cek([l.nokta], -6, 13, 85, 0.56, (0.0, 0.0), 5.6)
    ayicik(arkada(0.17, 0.10).x, 0.10)
    p = ekran(0.90, 0.72)
    oyuncak_kup(p.x, p.y + 0.02)
    dik_kitap(arkada(0.98, 0.2).x, 0.22, 5, 2, -1, boy=(0.15, 0.2))
    gece([l], 9, 4, 3)


@kare("litofan-lamba-6")
def _():
    # Yakından: kabartma yazı ve siyah taban
    l = lamba("portre", don=-6, isik_=0.9, yakin=0.35)
    masa("ceviz", 0.4, 0.9)
    duvar((0.33, 0.27, 0.22, 1), 0.4)
    kitaplar(0.14, 0.10, 0.1, 5)
    r = l.spec["en"] / 2000
    cek([[V((x, y, z)) for x in (-r, r) for y in (-r, 0) for z in (0, 0.105)]], 10, 12, 95, 0.78, (0, 0.0), 8, net=V((0, -r, 0.045)))
    gece([l], 11, 4, 6)
    isik_alan("yalayan", V((-0.42, -0.2, 0.2)), V((0, -0.05, 0.05)), 0.12, 0.35, (1.0, 0.74, 0.46))


@kare("litofan-lamba-7")
def _():
    # Kutudan çıkanlar, keten örtüde
    a = lamba("portre", isik_=0, parcali=True)
    ortu("#cfc4ae", 0.7, 0.9)
    a.govde.location = V((-0.098, 0.03, 0))
    a.govde.rotation_euler.z = math.radians(18)
    a.taban.location = V((0.085, 0.045, 0))
    a.taban.rotation_euler.z = math.radians(150)
    duy, somun, vida, boyun, top = a.duy
    for o in (duy, somun):
        o.location += V((0.05, -0.095, -0.0072))
    for o in (vida, boyun, top):
        o.location += V((0.115, -0.085, -0.0432))
    LF.kablo([(0.05, -0.095, 0.003), (0.03, -0.105, 0.003), (-0.03, -0.13, 0.003), (-0.12, -0.12, 0.003), (-0.17, -0.085, 0.003), (-0.235, -0.1, 0.003), (-0.5, -0.02, 0.003)],
             anahtar=((-0.1125, -0.1165, 0), math.radians(-12)))
    cek([[V(q) for q in ((-0.165, 0.03, 0), (-0.165, 0.03, 0.165), (0.155, 0.05, 0), (0.12, -0.11, 0), (-0.12, -0.13, 0))]], 0, 32, 100, 0.8, (0, 0.02), 11)
    duvar("krem", 0.7)
    isik(18, 6, 0.05, olc=1.0)
