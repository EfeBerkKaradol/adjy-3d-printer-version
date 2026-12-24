"""Kalıp parçalarının yönetim panelindeki önizlemesi: blender -b -P … -- <kalıp klasörü>"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector

K = sys.argv[sys.argv.index("--") + 1]
for slug in sorted(os.listdir(K)):
    b = os.path.join(K, slug, "bilgi.json")
    if not os.path.exists(b):
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    x = y = sira = en = yuk = ilk = 0
    genis = 620 if slug.startswith("boyan") else 460
    for d in json.load(open(b, encoding="utf-8"))["dosyalar"]:
        bpy.ops.wm.stl_import(filepath=os.path.join(K, slug, d["dosya"]), forward_axis="Y", up_axis="Z")
        o = bpy.context.selected_objects[0]
        w, h = o.dimensions.x, o.dimensions.y
        if x and x + w > genis:
            x, y, sira = 0, y - sira - 26 - yuk * 0.8, 0
            yuk = 0
        o.location = (x + w / 2, y - h / 2, 0)
        x += w + 22
        sira, en, yuk = max(sira, h), max(en, x - 22), max(yuk, o.dimensions.z)
        ilk = yuk if y == 0 else ilk
        o.color = (0.93, 0.62, 0.30, 1) if "yarim" in d["dosya"] or slug[:3] in ("amf", "bes", "san") else (0.62, 0.68, 0.74, 1)
    alt = y - sira
    cam = bpy.data.objects.new("k", bpy.data.cameras.new("k"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type, cam.data.clip_end = "ORTHO", 9000
    egim = math.radians(38)
    # Ekranda dikey aralık: üstte ilk sıranın arka üst kenarı, altta son sıranın ön alt kenarı
    ust_e, alt_e = ilk * math.sin(egim), alt * math.cos(egim)
    m = Vector((en / 2, (ust_e + alt_e) / 2 / math.cos(egim), 0))
    cam.location = m + Vector((0, -math.sin(egim), math.cos(egim))) * 2000
    cam.rotation_euler = (egim, 0, 0)
    gx, gy = en + 40, ust_e - alt_e + 40
    sc.render.resolution_x, sc.render.resolution_y = 1100, int(1100 * gy / gx)
    cam.data.ortho_scale = max(gx, gy)
    sc.render.engine = "BLENDER_WORKBENCH"
    s = sc.display.shading
    s.light, s.color_type, s.show_cavity, s.cavity_type, s.show_shadows = "MATCAP", "OBJECT", True, "BOTH", False
    s.studio_light = "basic_1.exr"
    sc.render.film_transparent = False
    sc.world = bpy.data.worlds.new("w")
    sc.world.color = (0.9, 0.89, 0.86)
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format, sc.render.image_settings.quality = "WEBP", 86
    sc.render.filepath = os.path.join(K, slug, "onizleme.webp")
    bpy.ops.render.render(write_still=True)
    print("OLCU", slug, sc.render.resolution_y)
