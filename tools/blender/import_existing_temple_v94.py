#!/usr/bin/env python3
"""
Build a Blender review scene from the EXISTING Quiet Temple v94 production meshes.
No new temple layout is invented: source mesh vertices, asset scale, and statue
anchors are read from the published v94 manifests and runtime placement contract.

Run:
  blender -b -P tools/blender/import_existing_temple_v94.py

The script writes tools/blender/output/quiet-temple-v94-review.blend and a
small camera render. It never edits the game runtime or overwrites production assets.
"""
import bpy, os, json, gzip, urllib.request, math
from pathlib import Path

OWNER = "cyw12344321-a11y"
REPO = "fantasy3d-showcase"
REF = "main"
BASE = f"https://raw.githubusercontent.com/{OWNER}/{REPO}/{REF}/"
ROOT = Path(__file__).resolve().parent
CACHE = ROOT / "cache"
OUT = ROOT / "output"
CACHE.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)

def fetch(rel):
    dst = CACHE / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    if not dst.exists():
        req = urllib.request.Request(BASE + rel, headers={"User-Agent": "QuietTemple-Blender-Asset-Review"})
        with urllib.request.urlopen(req, timeout=60) as r:
            dst.write_bytes(r.read())
    return dst

def decode_mesh(manifest_rel):
    manifest_path = fetch(manifest_rel)
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    binary = gzip.decompress(fetch("assets/" + manifest["file"]).read_bytes())
    attrs = manifest["attributes"]

    def packed(name, size, component="u16", signed=False):
        a = attrs[name]
        if component == "u16":
            import array
            values = array.array("H")
            values.frombytes(binary[a["byteOffset"]:a["byteOffset"] + a["length"] * 2])
            if os.sys.byteorder != "little":
                values.byteswap()
            vals = list(values)
            mins, scales = a["min"], a["scale"]
            return [mins[i % size] + vals[i] / 65535.0 * scales[i % size] for i in range(len(vals))]
        if component == "i8":
            raw = binary[a["byteOffset"]:a["byteOffset"] + a["length"]]
            return [v / 127.0 for v in __import__("array").array("b", raw)]
        raise ValueError("Unsupported component: " + component)

    pos = packed("position", 3)
    uv = packed("uv", 2)
    nrm = packed("normal", 3, "i8")
    ix = attrs["index"]
    import array
    indices = array.array("I")
    indices.frombytes(binary[ix["byteOffset"]:ix["byteOffset"] + ix["length"] * 4])
    if os.sys.byteorder != "little":
        indices.byteswap()
    verts = [tuple(pos[i:i+3]) for i in range(0, len(pos), 3)]
    uvs = [tuple(uv[i:i+2]) for i in range(0, len(uv), 2)]
    normals = [tuple(nrm[i:i+3]) for i in range(0, len(nrm), 3)]
    faces = [tuple(indices[i:i+3]) for i in range(0, len(indices), 3)]
    return manifest, verts, uvs, normals, faces

def make_material(name, image_path, base=(1,1,1,1), metallic=0.0, roughness=.7, bump=.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = base
    mat.use_nodes = True
    nt = mat.node_tree
    bs = nt.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = base
    bs.inputs["Metallic"].default_value = metallic
    bs.inputs["Roughness"].default_value = roughness
    if image_path and image_path.exists():
        img = bpy.data.images.load(str(image_path), check_existing=True)
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        tex.label = "Original v94 production texture"
        nt.links.new(tex.outputs["Color"], bs.inputs["Base Color"])
        if bump > 0:
            bump_node = nt.nodes.new("ShaderNodeBump")
            bump_node.inputs["Strength"].default_value = min(.22, bump * 5)
            bump_node.inputs["Distance"].default_value = bump
            nt.links.new(tex.outputs["Color"], bump_node.inputs["Height"])
            nt.links.new(bump_node.outputs["Normal"], bs.inputs["Normal"])
    return mat

def import_existing_asset(manifest_rel, object_name, collection, material):
    manifest, verts, uvs, normals, faces = decode_mesh(manifest_rel)
    mesh = bpy.data.meshes.new(object_name + "_SOURCE_MESH")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            layer.data[li].uv = uvs[vi]
    try:
        mesh.normals_split_custom_set([normals[loop.vertex_index] for loop in mesh.loops])
    except Exception as exc:
        print("Custom normal import unavailable; Blender recalculated normals:", exc)
    obj = bpy.data.objects.new(object_name, mesh)
    collection.objects.link(obj)
    obj.data.materials.append(material)
    obj["source_manifest"] = manifest_rel
    obj["source_triangles"] = manifest["triangleCount"]
    obj["source_vertices"] = manifest["vertexCount"] if "vertexCount" in manifest else len(verts)
    obj["source_geometry_preserved"] = True
    return obj, manifest

# Clean only the newly-created review scene; no production files are touched.
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name != "Collection":
        bpy.data.collections.remove(c)

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1440
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - High Contrast"

def collection(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

shell_col = collection("01_EXISTING_TEMPLE_SHELL_v94")
altar_col = collection("02_EXISTING_ALTAR_STATUES_v94")
light_col = collection("03_REVIEW_CAMERA_AND_LIGHTS")
source_shell_tex = fetch("assets/temple-shell.jpg")
source_buddha_tex = fetch("assets/buddha-statue.jpg")
source_left_tex = fetch("assets/left-altar-statue.jpg")
source_guanyin_tex = fetch("assets/guanyin-statue.jpg")

shell_mat = make_material("MAT_v94_original_temple_stone", source_shell_tex, roughness=.86, bump=.012)
buddha_mat = make_material("MAT_v94_buddha_gold_review", source_buddha_tex, base=(1.0,.82,.48,1), metallic=.68, roughness=.29, bump=.006)
left_mat = make_material("MAT_v94_left_altar_original", source_left_tex, metallic=.16, roughness=.46, bump=.004)
guanyin_mat = make_material("MAT_v94_guanyin_original", source_guanyin_tex, metallic=.14, roughness=.47, bump=.004)

shell, shell_manifest = import_existing_asset(
    "assets/temple-shell-lowered.json", "EXISTING_TEMPLE_SHELL_v94", shell_col, shell_mat
)
shell.location.y = -.009  # same runtime offset used by v94
# The three anchors below are copied from the existing v94 altar placement contract.
placements = [
    ("EXISTING_LEFT_ALTAR_STATUE_v94", "assets/left-altar-statue.json", left_mat, (-13.2,1.2,-10.7), 4.352320950177604, altar_col),
    ("EXISTING_CENTRE_BUDDHA_v94", "assets/buddha-statue.json", buddha_mat, (0,1.2,-10.7), 3.749251413358737, altar_col),
    ("EXISTING_RIGHT_GUANYIN_v94", "assets/guanyin-statue.json", guanyin_mat, (13.2,1.2,-10.7), 4.354600899925134, altar_col),
]
imported = []
for name, manifest_rel, material, position, scale, col in placements:
    obj, manifest = import_existing_asset(manifest_rel, name, col, material)
    obj.location = position
    obj.scale = (scale, scale, scale)
    obj["runtime_anchor"] = list(position)
    obj["runtime_uniform_scale"] = scale
    obj["semantic_front"] = "+Z"
    imported.append((obj, manifest))

# Camera looks from the original front/approach side toward the sanctuary.
bpy.ops.object.camera_add(location=(0, 34, 15))
cam = bpy.context.object
cam.name = "CAM_v94_SANCTUARY_REVIEW"
cam.rotation_euler = ( __import__("mathutils").Vector((0, -2, 7)) - cam.location ).to_track_quat("-Z", "Y").to_euler()
cam.data.lens = 48
cam.data.clip_end = 180
for c in list(cam.users_collection):
    c.objects.unlink(cam)
light_col.objects.link(cam)
scene.camera = cam

bpy.ops.object.light_add(type="SUN", location=(8, 12, 22))
key = bpy.context.object
key.name = "LGT_review_warm_key"
key.data.energy = 2.0
key.data.angle = math.radians(16)
key.rotation_euler = (math.radians(28), math.radians(-22), math.radians(-28))
for c in list(key.users_collection):
    c.objects.unlink(key)
light_col.objects.link(key)

bpy.ops.object.light_add(type="POINT", location=(0, 0, 12))
fill = bpy.context.object
fill.name = "LGT_review_soft_fill"
fill.data.energy = 700
fill.data.color = (1.0, .78, .53)
fill.data.shadow_soft_size = 8
for c in list(fill.users_collection):
    c.objects.unlink(fill)
light_col.objects.link(fill)

world = bpy.data.worlds.new("WORLD_v94_review") if not bpy.data.worlds else bpy.data.worlds[0]
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (.22,.19,.15,1)
world.node_tree.nodes["Background"].inputs[1].default_value = .32

# Save the editable source before rendering; original geometry remains untouched.
blend_path = OUT / "quiet-temple-v94-review.blend"
scene.render.filepath = str(OUT / "quiet-temple-v94-review.png")
bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
bpy.ops.render.render(write_still=True)

print(json.dumps({
    "blend": str(blend_path),
    "render": scene.render.filepath,
    "shell_triangles": shell_manifest["triangleCount"],
    "statues": [{"name": o.name, "triangles": m["triangleCount"], "position": list(o.location), "scale": o.scale.x} for o,m in imported],
    "note": "Existing v94 production mesh data and anchor transforms imported without changing the live game."
}, ensure_ascii=False, indent=2))
