"""Kuru kafanın fasetli çeşidi: ham ağ az sayıda düz yüzeye indirilir (simetrik).
blender -b -P scripts/render/fasetle_blender.py -- <çalışma klasörü> <yüz sayısı>"""
import glob
import os
import sys

import bpy
import numpy as np

K, YUZ = sys.argv[sys.argv.index("--") + 1:][:2]
for yol in sorted(glob.glob(os.path.join(K, "faset?-kemik.ag"))):
    b = open(yol, "rb").read()
    n, t = np.frombuffer(b, "<u4", 2)
    v = np.frombuffer(b, "<f4", n * 3, 8).reshape(-1, 3)
    f = np.frombuffer(b, "<u4", t * 3, 8 + n * 12).reshape(-1, 3)
    me = bpy.data.meshes.new("m")
    me.from_pydata(v.tolist(), [], f.tolist())
    o = bpy.data.objects.new("o", me)
    bpy.context.collection.objects.link(o)
    d = o.modifiers.new("d", "DECIMATE")
    d.ratio = int(YUZ) / t
    d.use_symmetry, d.symmetry_axis = True, "X"
    d.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    e.calc_loop_triangles()
    V = np.array([p.co[:] for p in e.vertices], "<f4")
    T = np.array([p.vertices[:] for p in e.loop_triangles], "<u4")
    V[:, 2] = np.where(V[:, 2] < 0.45, 0, V[:, 2])
    open(yol[:-3] + "-f.ag", "wb").write(np.array([len(V), len(T)], "<u4").tobytes() + V.tobytes() + T.tobytes())
    print("OLCU", os.path.basename(yol), t, "->", len(T))
