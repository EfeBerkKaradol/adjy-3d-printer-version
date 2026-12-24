"""Alçı ürünlerin silikon kalıbını bastırılabilir STL olarak üretir.

  blender -b -P scripts/alci-kalip.py -- <glb klasörü> <çıktı klasörü> [slug …]

Yöntem: basılan kutunun içinde ürünün kendisi durur; araya silikon dökülür, silikon
çıkınca alçı ürünün düz tabanından dökülür.
  tek   → alçak tablalar: kutu + model tek baskı, silikon tek parça
  iki   → ters açılı ürünler: iki yarım kutu (kilit yarım küreleri), silikon iki parça,
          alçı dökerken yarımları bir arada tutan sıkma kasası
Ölçüler mm. Her parça baskı yönünde, tablaya oturmuş hâlde yazılır (en çok 240 mm).
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

GLB, CIKTI, *YALNIZ = sys.argv[sys.argv.index("--") + 1:]
DUVAR, TABAN, PAY = 2.4, 2.4, 8.0  # kutu duvarı, kutu tabanı, silikon kalınlığı
PLAKA, PAY2, KILIT = 5.4, 8.0, 2.8  # iki parçalı kalıpta ayırma plakası, silikon payı, kilit yarıçapı
KASA_BOSLUK = 0.35
TABLA = 240.0


# ---------------------------------------------------------------- AĞ
def nesne(ad, bm):
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(ad, me)
    bpy.context.collection.objects.link(o)
    return o


def prizma(ad, cokgen, a, b, eksen="z"):
    """Çokgeni (saat yönünün tersi) a→b arasında uzatır. eksen y ise çokgen (x, z) düzleminde"""
    bm = bmesh.new()
    k = (lambda p, t: (p[0], p[1], t)) if eksen == "z" else (lambda p, t: (p[0], t, p[1]))
    alt = [bm.verts.new(k(p, a)) for p in cokgen]
    ust = [bm.verts.new(k(p, b)) for p in cokgen]
    bm.faces.new(alt)
    bm.faces.new(ust)
    n = len(cokgen)
    for i in range(n):
        bm.faces.new((alt[i], alt[(i + 1) % n], ust[(i + 1) % n], ust[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return nesne(ad, bm)


def silindir(ad, a, b, r, n=32):
    a, b = Vector(a), Vector(b)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=(b - a).length)
    bm.transform(Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4())
    return nesne(ad, bm)


def kure(ad, m, r):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=r)
    # Eğik çevir: ekvator köşeleri düz yüzeyle çakışırsa boole açık kenar bırakıyor
    bm.transform(Matrix.Translation(m) @ Matrix.Rotation(0.37, 4, Vector((0.6, 0.3, 0.74)).normalized()))
    return nesne(ad, bm)


def islem(a, b, tur, kendi=False):
    """a ⟵ a (UNION | DIFFERENCE | INTERSECT) b; b silinir"""
    m = a.modifiers.new("b", "BOOLEAN")
    m.object, m.operation, m.solver, m.use_self = b, tur, "EXACT", kendi
    with bpy.context.temp_override(object=a, active_object=a, selected_objects=[a]):
        bpy.ops.object.modifier_apply(modifier="b")
    bpy.data.objects.remove(b)
    return a


def kopya(o, ad):
    y = o.copy()
    y.data = o.data.copy()
    y.name = ad
    bpy.context.collection.objects.link(y)
    return y


def nokta(o):
    v = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get("co", v)
    return v.reshape(-1, 3)


def donustur(o, m):
    o.data.transform(m)
    o.data.update()
    return o


def temizle(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    acik = sum(1 for e in bm.edges if len(e.link_faces) != 2)
    # Kopuk kırıntılar (boole artığı): en büyük kabuk dışındaki 15 mm³ altı adalar ve kapalı kabarcıklar
    gor, ada = set(), []
    for f in bm.faces:
        if f in gor:
            continue
        yig, q = [f], []
        gor.add(f)
        while yig:
            x = yig.pop()
            q.append(x)
            for e in x.edges:
                for y in e.link_faces:
                    if y not in gor:
                        gor.add(y)
                        yig.append(y)
        ada.append(q)
    hac = [abs(sum(f.verts[0].co.dot(f.verts[1].co.cross(f.verts[2].co)) for f in q) / 6) for q in ada]
    for q, h in zip(ada, hac):
        if h < 15:
            bmesh.ops.delete(bm, geom=q, context="FACES")
    v = bm.calc_volume(signed=True)
    bm.to_mesh(o.data)
    bm.free()
    return acik, sum(1 for h in hac if h >= 15), v / 1000


# ---------------------------------------------------------------- ÇOKGEN
def kabuk(p):
    p = sorted(set((round(float(a), 4), round(float(b), 4)) for a, b in p))
    c = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    r = []
    for s in (p, p[::-1]):
        y = []
        for q in s:
            while len(y) >= 2 and c(y[-2], y[-1], q) <= 1e-6:
                y.pop()
            y.append(q)
        r += y[:-1]
    return r


def genislet(p, d, n=32):
    return kabuk([(x + d * math.cos(math.tau * i / n), y + d * math.sin(math.tau * i / n)) for x, y in p for i in range(n)])


def tabanla(p):
    """z < 0'ı kes, tabana doğru daralmayan taslak (silikon kasaya girip çıkabilsin)"""
    zu = max(y for _, y in p)
    xa, xb = min(x for x, _ in p), max(x for x, _ in p)
    g = (xb - xa) * 0.12
    return kabuk([(x, max(0.0, y)) for x, y in p] + [(x, 0.0) for x, _ in p] + [(xa + g, zu), (xb - g, zu)])


def cevre_noktalari(p, adet, zmin):
    """Çokgen çevresinde eşit aralıklı noktalar (tabana yakın olanlar hariç)"""
    P = [Vector(q) for q in p]
    y = []
    for a, b in zip(P, P[1:] + P[:1]):
        n = max(1, int((b - a).length / 0.5))
        y += [a.lerp(b, i / n) for i in range(n)]
    i0 = max(range(len(y)), key=lambda i: (y[i].y <= zmin, y[i].x))
    y = [q for q in y[i0:] + y[:i0] if q.y > zmin]
    return [y[int((i + 0.5) * len(y) / adet)] for i in range(adet)]


# ---------------------------------------------------------------- MODEL
def yukle(slug):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, slug + ".glb"))
    r = {}
    for o in [o for o in bpy.data.objects if o.type == "MESH"]:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.transform(Matrix.Scale(1000, 4) @ o.matrix_world)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
        print("OLCU", slug, o.name, "girdi acik", sum(1 for e in bm.edges if len(e.link_faces) != 2), "yuz", len(bm.faces))
        r[o.name] = bm
    y = {ad: nesne("m-" + ad, bm) for ad, bm in r.items()}
    for o in list(bpy.data.objects):
        if o not in y.values():
            bpy.data.objects.remove(o)
    return y


def ayak_doldur(o, z0, z1, merkez, r):
    """Bacanın tabladan taşan eteğini tabana indirir (altında ince boşluk kalıyordu)"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    k = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z1), plane_no=(0, 0, 1), clear_inner=True, clear_outer=True)
    ken = [e for e in k["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
    kom = {}
    for e in ken:
        for a, b in (e.verts, reversed(e.verts)):
            kom.setdefault(a, []).append(b)
    gor, dongu = set(), []
    for v in kom:
        if v in gor:
            continue
        d, x, once = [], v, None
        while x not in gor:
            gor.add(x)
            d.append((x.co.x, x.co.y))
            son = [q for q in kom[x] if q is not once]
            once, x = x, son[0]
        dongu.append(d)
    bm.free()
    for d in dongu:
        c = np.mean(d, axis=0)
        if len(d) > 8 and math.hypot(c[0] - merkez[0], c[1] - merkez[1]) < r:
            islem(o, prizma("etek", d, z0, z1 - 0.7), "UNION")
    return o


# ---------------------------------------------------------------- KALIP
RAPOR = {}


def yaz(slug, dosya, ad, o, m):
    """m: baskı yönüne çeviren matris; parça tablaya oturtulur, sığmazsa 45° çevrilir"""
    acik, ada, hacim = temizle(o)
    donustur(o, m)
    v = nokta(o)
    if max(np.ptp(v[:, 0]), np.ptp(v[:, 1])) > TABLA:
        donustur(o, Matrix.Rotation(math.radians(45), 4, "Z"))
        v = nokta(o)
    donustur(o, Matrix.Translation((-(v[:, 0].min() + v[:, 0].max()) / 2, -(v[:, 1].min() + v[:, 1].max()) / 2, -v[:, 2].min())))
    b = np.ptp(v, axis=0)
    d = os.path.join(CIKTI, slug)
    os.makedirs(d, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    yol = os.path.join(d, dosya + ".stl")
    bpy.ops.wm.stl_export(filepath=yol, export_selected_objects=True, apply_modifiers=False, forward_axis="Y", up_axis="Z")
    durum = "OLCU" if acik == 0 and ada == 1 and hacim > 0 and max(b) <= TABLA else "HATA"
    print(durum, slug, dosya, "boyut", b.round(1).tolist(), "hacim", round(hacim, 1), "acik", acik, "ada", ada, "yuz", len(o.data.polygons), flush=True)
    RAPOR[slug]["dosyalar"].append({"ad": ad, "dosya": f"{dosya}.stl", "boyut": os.path.getsize(yol), "olcu": [round(float(x)) for x in b]})
    bpy.data.objects.remove(o)
    return hacim


def olc(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    h = bm.calc_volume(signed=True) / 1000
    bm.free()
    return h


def ekle(slug, silikon, alci):
    RAPOR[slug]["silikonMl"] += silikon
    RAPOR[slug]["alciMl"] += alci


def tek_parca(slug, dosya, ad, o):
    v = nokta(o)
    donustur(o, Matrix.Translation((0, 0, -v[:, 2].min())))
    v = nokta(o)
    H = v[:, 2].max() + PAY
    ic = genislet(kabuk(v[:, :2]), PAY)
    alci = olc(o)
    donustur(o, Matrix.Translation((0, 0, -0.2)))
    k = islem(prizma("kutu", genislet(ic, DUVAR), -TABAN, H), prizma("ic", ic, 0, H + 5), "DIFFERENCE")
    islem(k, o, "UNION")
    alan = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ic, ic[1:] + ic[:1]))) / 2
    ekle(slug, alan * H / 1000 - alci, alci)
    yaz(slug, dosya, ad, k, Matrix())


def iki_parca(slug, on, ad, o, cizgi=None, kanal=None, kilit=8, dolgu=False, kendi=False):
    """cizgi: ayırma yüzünün (x, y) kırık çizgisi, soldan sağa; verilmezse y = 0"""
    v = nokta(o)
    alci = olc(o)
    ic = tabanla(genislet(kabuk(v[:, [0, 2]]), PAY2))
    dis = genislet(ic, DUVAR)
    zu = max(z for _, z in ic)
    xa, xb = min(x for x, _ in dis) - 1, max(x for x, _ in dis) + 1
    cizgi = cizgi or [(0, 0)]
    cizgi = [(xa, cizgi[0][1])] + [p for p in cizgi if xa < p[0] < xb] + [(xb, cizgi[-1][1])]
    f = lambda x: float(np.interp(x, [p[0] for p in cizgi], [p[1] for p in cizgi]))
    orta = genislet(kabuk(v[:, [0, 2]]), PAY2 / 2 + 0.4)
    kil = cevre_noktalari(tabanla(orta), kilit, 9)
    if kanal:  # çubuk yolunun üstüne kilit gelmesin
        kil = [q for q in kil if abs(q.x - kanal["x"]) > 8]
    # Milyemlik kayıklık: simetrik modelin köşeleri tam ayırma yüzüne düşünce boole açık kenar bırakıyor
    donustur(o, Matrix.Translation((0.0071, 0.0137, -0.2)) @ Matrix.Rotation(0.0009, 4, "Z"))
    ys = {1: v[:, 1].max() + PAY2, -1: v[:, 1].min() - PAY2}
    # Dolgu: üst tarafı ince üründe silikon kalınlığı yandan da izlensin
    yan = tabanla(genislet(kabuk(v[:, [1, 2]]), PAY2)) if dolgu else [(ys[-1], 0), (ys[1], 0), (ys[1], zu), (ys[-1], zu)]
    for s, harf in ((1, "a"), (-1, "b")):
        geri = (min if s > 0 else max)(p[1] for p in cizgi) - s * PLAKA
        a, b = sorted((geri, ys[s]))
        k = prizma("kutu", dis, a, b, "y")
        # Kutunun içi: ayırma yüzünden dışa kadar
        ust = ys[s] + s * 5
        kat = cizgi + [(xb, ust), (xa, ust)]
        kat = kat if s > 0 else kat[::-1]
        oda = islem(prizma("oda", ic, *sorted((geri - s * 20, ust)), "y"), prizma("kat", kat, -50, zu + 50), "INTERSECT")
        islem(k, oda, "DIFFERENCE")
        # Yarım model: plakaya 0,3 mm gömülür
        kat2 = [(x, y - s * 0.3) for x, y in cizgi] + [(xb, ust), (xa, ust)]
        yarim = islem(kopya(o, "yarim"), prizma("kat2", kat2 if s > 0 else kat2[::-1], -50, zu + 50), "INTERSECT", kendi)
        islem(k, yarim, "UNION", kendi)
        if kanal:
            islem(k, silindir("yuva", (kanal["x"], kanal["y"], kanal["z"] - 1), (kanal["x"], kanal["y"], zu + DUVAR / 2), kanal["r"]), "UNION")
        for q in kil:
            islem(k, kure("kilit", (q.x, f(q.x) - 0.21, q.y), KILIT), "UNION" if s > 0 else "DIFFERENCE")
        # Baskı yönü: plakanın arkası tablada
        yaz(slug, f"{on}yarim-{harf}", f"{ad}yarım {harf.upper()}", k, Matrix.Rotation(math.radians(90 * s), 4, "X"))
        if dolgu:
            yaz(slug, f"{on}dolgu-{harf}", f"{ad}dolgu kapağı {harf.upper()}", dolgu_kapagi(ic, dis, yan, s, ys[s]), Matrix.Rotation(math.radians(-90 * s), 4, "X"))
    # Sıkma kasası: ağzı yukarı
    ig, iy = genislet(ic, KASA_BOSLUK), genislet(yan, KASA_BOSLUK)
    dg, dy = genislet(ig, DUVAR), genislet(iy, DUVAR)
    kes = lambda p: kabuk([(x, max(z, 0)) for x, z in p])
    uzat = lambda p: kabuk(list(p) + [(x, -5) for x, _ in p])
    kasa = kesisim(kes(dg), kes(dy))
    islem(kasa, kesisim(uzat(ig), uzat(iy)), "DIFFERENCE")
    yaz(slug, f"{on}kasa", f"{ad}sıkma kasası", kasa, Matrix.Rotation(math.pi, 4, "X"))
    blok = kesisim(ic, yan)
    ekle(slug, olc(blok) - alci, alci)
    bpy.data.objects.remove(blok)
    bpy.data.objects.remove(o)


def kesisim(xz, yz):
    """(x, z) ve (y, z) taslaklarının ortak hacmi"""
    ys, xs = [p[0] for p in yz], [p[0] for p in xz]
    a = prizma("a", xz, min(ys) - 1, max(ys) + 1, "y")
    b = prizma("b", yz, min(xs) - 1, max(xs) + 1)  # (y, z, x) → (x, y, z)
    donustur(b, Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    return islem(a, b, "INTERSECT")


def dolgu_kapagi(ic, dis, yan, s, y1):
    """Kutunun ağzına oturur, silikonun dolmayacağı köşeyi kaplar; tabana yakın bölüm dökme ağzı kalır"""
    zu = max(z for _, z in ic)
    # Yan taslağın tam genişlikte kaldığı en üst kot: dökme ağzı buraya kadar açık
    z0 = max(z for y, z in yan if abs(y - y1) < 0.05) + 1
    dar = kabuk([(x * (1 - 0.8 / max(abs(p[0]) for p in ic)), min(z, zu - 0.4)) for x, z in ic])
    g = kesisim(dar, [(y1, z0), (y1, zu), (0, zu), (0, z0)])
    islem(g, kesisim([(-400, -1), (400, -1), (400, zu + 9), (-400, zu + 9)], yan), "DIFFERENCE")
    # Flanş: kutu duvarına oturur
    fl = prizma("flans", kabuk([(x, max(z, z0)) for x, z in dis]), *sorted((y1 - s * 0.02, y1 + s * 3)), "y")
    return islem(fl, g, "UNION")


def delik(o, dip, yon, boy, r=1.6):
    """Tütsü deliği: 3 mm çubuk rahat girsin"""
    dip, yon = Vector(dip), Vector(yon).normalized()
    return islem(o, silindir("delik", dip, dip + yon * boy, r), "DIFFERENCE")


def tasi(o, x, y):
    return donustur(o, Matrix.Translation((x, y, 0)))


def sandik(s):
    m = yukle(s)
    kapak = delik(m["Kapak"], (-108, 0, 41.0), (0.925, 0, 0.379), 40)
    kutu = m["Kutu"]
    tek_parca(s, "kutu", "Kutu", kutu)
    tek_parca(s, "kapak", "Kapak", kapak)


def tabla(s):
    o = list(yukle(s).values())[0]
    if s.startswith("amfi"):
        delik(o, (-113.5, -0.77, 10.85), (0.927, 0, 0.374), 40)
    tek_parca(s, "kalip", "Kalıp", o)


def mantar(s):
    o = list(yukle(s).values())[0]
    delik(o, (33.15, 3.75, 27.2), (0, -0.17, 0.985), 30)
    iki_parca(s, "", "", o, [(-26.9, 1.64), (33.1, 2.0)], kilit=9, dolgu=True)


def peri(s):
    o = list(yukle(s).values())[0]
    x, y = -8.7, 26.7
    for mx, my, r in ((x, y, 25), (-51, 4.7, 20), (46, 22.7, 20)):
        ayak_doldur(o, 9.0, 15.2, (mx, my), r)
    # Kanal alçıya çubukla açılır: modelde dolu, yuvası dışa kadar uzar
    islem(o, silindir("kanal", (x, y, 62.0), (x, y, 124.6), 2.7), "UNION")
    # Pencere: önden kanal merkezine kadar açık kalsın
    islem(o, silindir("pencere", (x + 0.03, y - 30, 65.37), (x + 0.03, y + 0.25, 65.37), 2.62), "DIFFERENCE")
    iki_parca(s, "", "", o, [(-55, 4.8), (x, y), (50, 22.7)], kanal={"x": x, "y": y, "z": 125.0, "r": 2.6}, kilit=11, dolgu=True)
    # Çubuk: ucu, silikon dilin üstüne oturan yarım ay
    zu = RAPOR[s]["zu"]
    c = silindir("cubuk", (0, 0, 0), (0, 0, zu - 63.2), 2.45, 48)
    islem(c, prizma("centik", [(-4, -4), (4, -4), (4, 0), (-4, 0)], -1, 4.9), "DIFFERENCE")
    yaz(s, "kanal-cubugu", "Duman kanalı çubuğu", c, Matrix.Rotation(math.pi, 4, "X"))


def samdan(s):
    iki_parca(s, "", "", list(yukle(s).values())[0], kilit=9)


def cift(s):
    iki_parca(s, "", "", list(yukle(s).values())[0], kilit=11, dolgu=True)


def figur(s):
    for ad, o in yukle(s).items():
        kisa = ad.split("—")[-1].strip()
        v = nokta(o)
        tasi(o, -(v[:, 0].min() + v[:, 0].max()) / 2, 0)
        if kisa == "Kirpi":  # burun doğrultusundan ikiye: dikenler yana açılır
            donustur(o, Matrix.Rotation(math.pi / 2, 4, "Z"))
        dosya = kisa.lower().translate(str.maketrans("şıüöçğ ", "siuocg-")) + "-"
        iki_parca(s, dosya, f"{kisa}: ", o, kilit=7)


ISLER = {
    "sandik-tutsuluk": sandik, "besik-palo-santo-tablasi": tabla, "mantar-tutsuluk": mantar,
    "peri-bacasi-geri-akis-tutsuluk": peri, "amfi-cubuk-tutsuluk": tabla, "heykelsi-samdan": samdan,
    "sarilan-cift-heykeli": cift, "boyanabilir-alci-figur-seti": figur,
}
for slug, f in ISLER.items():
    if YALNIZ and slug not in YALNIZ:
        continue
    RAPOR[slug] = {"silikonMl": 0, "alciMl": 0, "dosyalar": [], "zu": 128.8 + PAY2}
    f(slug)
    RAPOR[slug].pop("zu")
    for k in ("silikonMl", "alciMl"):
        RAPOR[slug][k] = round(RAPOR[slug][k])
    print("OLCU", slug, "silikon", RAPOR[slug]["silikonMl"], "ml, alçı", RAPOR[slug]["alciMl"], "ml", flush=True)
    with open(os.path.join(CIKTI, slug, "bilgi.json"), "w", encoding="utf-8") as d:
        json.dump(RAPOR[slug], d, ensure_ascii=False, indent=2)
