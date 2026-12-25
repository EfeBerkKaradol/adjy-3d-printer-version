# -*- coding: utf-8 -*-
"""Kendin Tasarla araçlarının ev sahneleri: her kare bir işlev (ürün aracın kendi ağıdır).

    blender -b -P ev_kareler.py -- <sahneler dizini> <çıktı dizini> <kare,kare…|ürün> [boy=1100] [örnek=112] [film kareleri=0]

Film kareleri verilirse kamera aynı sahnede ağır ağır döner ve yaklaşır: <çıktı>/<kare>/000.jpg …
Kare adı dosya adıdır: "saksi" → saksi.jpg, "saksi-2" → saksi-2.jpg. Yalnız ürün adı bütün kareleri çizer;
ilk kare tek başına istenirse "saksi-1" yazılır (dosya adı yine saksi.jpg).
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ev_ortak import *  # noqa: F401,F403,E402
import ev_ortak as EV  # noqa: E402

import ev_yilbasi  # noqa: E402,F401
import ev_masa  # noqa: E402,F401
import ev_duvar  # noqa: E402,F401
import ev_buyuk  # noqa: E402,F401
import ev_isik  # noqa: E402,F401


def cek_film(klasor, n, aci=3.2, yakin=0.93):
    """Aynı sahnede ağır kamera: ürünün çevresinde −aci…+aci derece döner, biraz yaklaşır"""
    os.makedirs(klasor, exist_ok=True)
    sc.render.use_persistent_data = True
    k = sc.camera
    M, d = k.matrix_world.copy(), k.data.dof.focus_distance
    h = M @ V((0, 0, -d))
    for i in range(n):
        t = i / (n - 1)
        o = 1.0 + (yakin - 1.0) * t
        k.matrix_world = Matrix.Translation(h) @ Matrix.Rotation(math.radians(aci * (2 * t - 1)), 4, "Z") @ Matrix.Translation((M.translation - h) * (o - 1) - h) @ M
        k.data.dof.focus_distance = d * o
        sc.render.filepath = os.path.join(klasor, f"{i:03d}.jpg")
        bpy.ops.render.render(write_still=True)


def ana():
    a = sys.argv[sys.argv.index("--") + 1:]
    EV.SAHNELER[0], cikti, ist = a[0], a[1], a[2].split(",")
    boy, ornek, film = [int(x) for x in a[3:6]] + [1100, 112, 0][len(a[3:6]):]
    os.makedirs(cikti, exist_ok=True)
    if ist[0].startswith("@"):  # @: dökümlerin küçük kataloğu
        return EV.katalog([d for d in sorted(os.listdir(a[0])) if d.startswith(ist[0][1:])], cikti)
    adlar = [k for i in ist for k, (u, _) in KARE.items() if k == i or u == i or (k == u and i == k + "-1")]
    for ad in dict.fromkeys(adlar):
        t = time.time()
        temizle(sum(map(ord, ad)))
        try:
            KARE[ad][1]()
            ayar(boy, ornek)
            if film:
                cek_film(os.path.join(cikti, ad), film)
            else:
                sc.render.filepath = os.path.join(cikti, ad + ".jpg")
                bpy.ops.render.render(write_still=True)
            print(f"OLCU {ad} {time.time() - t:.1f} sn f/{sc.camera.data.dof.aperture_fstop:.1f}", flush=True)
        except Exception:
            import traceback
            print("HATA", ad, "|", " | ".join(traceback.format_exc().splitlines()[-5:]), flush=True)


ana()
