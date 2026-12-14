# Le gobelet d'Esther en 3D : gobelet transparent bas et large, liquide, glaçons, paille noire, autocollant.
# D'après la photo public/photos/esther-3.jpg. Les couleurs se posent dans le site (components/Gobelet3D.tsx).
# Lancer : /Applications/Blender.app/Contents/MacOS/Blender -b -P blender/gobelet.py
import bpy, bmesh, math, os, random
from mathutils import Vector, Euler

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, "..", "public", "3d", "gobelet.glb")
os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
random.seed(7)

H = 1.0          # hauteur du gobelet
R_BAS = 0.355    # rayon au fond
R_HAUT = 0.45    # rayon au bord
EP = 0.012       # épaisseur du plastique
NIVEAU = 0.80    # hauteur du liquide
PAS = 72         # segments autour


def rayon(z):
    return R_BAS + (R_HAUT - R_BAS) * z / H


def tourner(profil, nom, mat):
    """Fait tourner un profil (r, z) autour de l'axe Z et pose des UV : u autour, v le long du profil."""
    bm = bmesh.new()
    anneaux = []
    for i in range(PAS + 1):
        a = 2 * math.pi * i / PAS
        anneaux.append([bm.verts.new((r * math.sin(a), -r * math.cos(a), z)) for r, z in profil])
    uv = bm.loops.layers.uv.new("UVMap")
    # longueur cumulée du profil pour v
    long = [0.0]
    for (r1, z1), (r2, z2) in zip(profil, profil[1:]):
        long.append(long[-1] + math.hypot(r2 - r1, z2 - z1))
    total = long[-1] or 1
    for i in range(PAS):
        for j in range(len(profil) - 1):
            vs = [anneaux[i][j], anneaux[i + 1][j], anneaux[i + 1][j + 1], anneaux[i][j + 1]]
            try:
                f = bm.faces.new(vs)
            except ValueError:
                continue
            coords = [(i / PAS, long[j] / total), ((i + 1) / PAS, long[j] / total),
                      ((i + 1) / PAS, long[j + 1] / total), (i / PAS, long[j + 1] / total)]
            for l, c in zip(f.loops, coords):
                l[uv].uv = c
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nom)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(bpy.data.materials.new(mat))
    return o


bpy.ops.wm.read_factory_settings(use_empty=True)

# 1. Le gobelet : extérieur du fond au bord, bourrelet roulé, intérieur jusqu'au fond.
coin = [(R_BAS - 0.03 + 0.03 * math.sin(t * math.pi / 2), 0.03 - 0.03 * math.cos(t * math.pi / 2)) for t in (0, 0.33, 0.66, 1)]
exterieur = [(0.0, 0.0)] + [(r, z) for r, z in coin] + [(rayon(z), z) for z in (0.25, 0.5, 0.75, H - 0.01)]
bourrelet = [(R_HAUT + 0.012 + 0.014 * math.cos(a), H + 0.014 * math.sin(a))
             for a in [math.radians(d) for d in range(-90, 271, 30)]]
interieur = [(rayon(z) - EP, z) for z in (H - 0.01, 0.75, 0.5, 0.25, 0.04)] + [(0.0, EP + 0.01)]
tourner(exterieur + bourrelet + interieur, "gobelet", "verre")

# 2. Le liquide : le côté (dégradé du fond vers le haut) et la surface.
cote = [(0.0, 0.03)] + [(rayon(z) - EP - 0.004, z) for z in (0.035, 0.2, 0.4, 0.6, NIVEAU)]
tourner(cote[1:], "liquide", "liquide")
tourner([(0.0, NIVEAU), (rayon(NIVEAU) - EP - 0.004, NIVEAU)], "surface", "surface")
tourner([(0.0, 0.035), (rayon(0.035) - EP - 0.004, 0.035)], "fond", "liquide")

# 3. Les glaçons : des cubes arrondis qui sortent un peu du liquide.
bm = bmesh.new()
for n in range(7):
    c = bmesh.ops.create_cube(bm, size=0.17 + random.uniform(-0.02, 0.03))
    vs = c["verts"]
    a = 2 * math.pi * n / 7 + random.uniform(-0.3, 0.3)
    d = 0.13 if n else 0.0
    d = 0.20 + random.uniform(-0.03, 0.03) if n else 0.02
    rot = Euler((random.uniform(-0.6, 0.6), random.uniform(-0.6, 0.6), random.uniform(0, 3.1))).to_matrix()
    for v in vs:
        v.co = rot @ v.co + Vector((d * math.cos(a), d * math.sin(a), NIVEAU - 0.02 + random.uniform(-0.03, 0.05)))
me = bpy.data.meshes.new("glacons")
bm.to_mesh(me)
bm.free()
gl = bpy.data.objects.new("glacons", me)
bpy.context.scene.collection.objects.link(gl)
b = gl.modifiers.new("arrondi", "BEVEL")
b.width = 0.03
b.segments = 4
for p in me.polygons:
    p.use_smooth = True
me.materials.append(bpy.data.materials.new("glace"))

# 4. La paille noire, penchée.
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.021, radius2=0.021, depth=1.25)
me = bpy.data.meshes.new("paille")
bm.to_mesh(me)
bm.free()
pa = bpy.data.objects.new("paille", me)
bpy.context.scene.collection.objects.link(pa)
pa.rotation_euler = (math.radians(-9), math.radians(7), 0)
pa.location = (0.07, 0.07, 0.62)
for p in me.polygons:
    p.use_smooth = True
me.materials.append(bpy.data.materials.new("paille"))

# 5. L'autocollant rond, collé sur le devant et courbé comme le gobelet.
Z0, Z1 = 0.22, 0.60
ZC = (Z0 + Z1) / 2
DEMI = (Z1 - Z0) / 2 / rayon(ZC)  # demi-angle pour que l'autocollant reste rond
bm = bmesh.new()
uv = bm.loops.layers.uv.new("UVMap")
N = 24
grille = []
for j in range(N + 1):
    z = Z0 + (Z1 - Z0) * j / N
    ligne = []
    for i in range(N + 1):
        t = -DEMI + 2 * DEMI * i / N
        r = rayon(z) + 0.0035
        ligne.append(bm.verts.new((r * math.sin(t), -r * math.cos(t), z)))
    grille.append(ligne)
for j in range(N):
    for i in range(N):
        f = bm.faces.new([grille[j][i], grille[j][i + 1], grille[j + 1][i + 1], grille[j + 1][i]])
        for l, c in zip(f.loops, [(i / N, j / N), ((i + 1) / N, j / N), ((i + 1) / N, (j + 1) / N), (i / N, (j + 1) / N)]):
            l[uv].uv = c
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("autocollant")
bm.to_mesh(me)
bm.free()
# les normales doivent regarder vers l'extérieur (vers -Y au centre)
if me.polygons[N * N // 2].normal.y > 0:
    me.flip_normals()
for p in me.polygons:
    p.use_smooth = True
au = bpy.data.objects.new("autocollant", me)
bpy.context.scene.collection.objects.link(au)
me.materials.append(bpy.data.materials.new("autocollant"))

# Centrer en hauteur : l'origine au milieu du gobelet, pour qu'il tourne sur lui-même.
for o in bpy.context.scene.objects:
    o.location.z -= H / 2

bpy.ops.export_scene.gltf(filepath=SORTIE, export_format="GLB", export_apply=True, export_yup=True,
                          export_materials="PLACEHOLDER")
print("ÉCRIT", SORTIE, os.path.getsize(SORTIE))
