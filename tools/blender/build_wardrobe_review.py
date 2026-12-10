#!/usr/bin/env python3
"""Build an editable Blender review scene from the original Quiet Temple v94 outfit meshes.
Review-only: source garments, skin weights and runtime files are never modified.
Run: blender -b -P tools/blender/build_wardrobe_review.py
"""
import bpy, json, gzip, zlib, urllib.request, math, struct, hashlib, sys
from pathlib import Path
from mathutils import Vector

BASE = "https://raw.githubusercontent.com/cyw12344321-a11y/fantasy3d-showcase/main/"
ROOT = Path(__file__).resolve().parent
CACHE, OUT = ROOT / "cache", ROOT / "output"
CACHE.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
OUTFITS = ["lotus", "cloud", "moon", "moss", "plum"]

def fetch(rel):
    p = CACHE / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    if not p.exists():
        req = urllib.request.Request(BASE + rel, headers={"User-Agent": "QuietTemple-Blender-Review/2"})
        with urllib.request.urlopen(req, timeout=90) as response:
            p.write_bytes(response.read())
    return p

def material(name, color, metallic=0.0, roughness=.7):
    m = bpy.data.materials.new(name); m.diffuse_color = (*color, 1); m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Metallic"].default_value = metallic; bs.inputs["Roughness"].default_value = roughness
    return m

def texture_material(name, texture_rel):
    m = material(name, (.75,.75,.75), 0, .78)
    img = bpy.data.images.load(str(fetch("assets/" + texture_rel)), check_existing=True)
    node = m.node_tree.nodes.new("ShaderNodeTexImage"); node.image = img
    m.node_tree.links.new(node.outputs["Color"], m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
    return m

def decode(manifest_rel):
    meta = json.loads(fetch(manifest_rel).read_text(encoding="utf-8"))
    compressed = fetch("assets/" + meta["file"]).read_bytes()
    try:
        raw = gzip.decompress(compressed)
    except gzip.BadGzipFile:
        # Production payloads are raw DEFLATE streams despite the .gz suffix.
        raw = zlib.decompress(compressed, -zlib.MAX_WBITS)
    if len(raw) != meta["byteLength"]:
        raise RuntimeError(f"{manifest_rel}: decompressed byte length {len(raw)} != {meta['byteLength']}")
    a = meta["attributes"]
    def u16(name, components):
        q = a[name]
        vals = struct.unpack_from("<" + "H"*q["length"], raw, q["byteOffset"])
        return [q["min"][i % components] + vals[i]/65535.0*q["scale"][i % components] for i in range(len(vals))]
    pos, uv = u16("position",3), u16("uv",2)
    ids = struct.unpack_from("<" + "I"*a["index"]["length"], raw, a["index"]["byteOffset"])
    verts = [(pos[i], -pos[i+2], pos[i+1]) for i in range(0,len(pos),3)]
    uvs = [(uv[i],uv[i+1]) for i in range(0,len(uv),2)]
    faces = [tuple(ids[i:i+3]) for i in range(0,len(ids),3)]
    q=a["skinIndex"]; skin_ids=raw[q["byteOffset"]:q["byteOffset"]+q["length"]]
    q=a["skinWeight"]; skin_weights=raw[q["byteOffset"]:q["byteOffset"]+q["length"]]
    return meta, verts, uvs, faces, skin_ids, skin_weights

def curve_obj(name, points, bevel, mat, parent, cyclic=False):
    cu=bpy.data.curves.new(name,"CURVE"); cu.dimensions="3D"; cu.resolution_u=16
    cu.bevel_depth=bevel; cu.bevel_resolution=3
    sp=cu.splines.new("POLY"); sp.points.add(len(points)-1)
    for p,co in zip(sp.points,points): p.co=(*co,1)
    sp.use_cyclic_u=cyclic
    ob=bpy.data.objects.new(name,cu); parent.objects.link(ob); ob.data.materials.append(mat)
    return ob

def sphere(name, loc, scale, mat, parent):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=loc)
    ob=bpy.context.object; ob.name=name; ob.scale=scale; ob.data.materials.append(mat)
    for poly in ob.data.polygons: poly.use_smooth=True
    for c in list(ob.users_collection): c.objects.unlink(ob)
    parent.objects.link(ob)
    return ob

def add_accessories(label, x, collection, gold, wood, jade, cloth):
    # Accessories remain separate objects in their own collection for later rig attachment.
    pts=[]
    for i in range(64):
        a=2*math.pi*i/64; pts.append((x+.175*math.sin(a),-.12*math.cos(a),.76-.12*max(0,math.cos(a))))
    curve_obj(label+"_NECKLACE_CORD",pts,.004,wood,collection,True)
    for i in range(40):
        a=2*math.pi*i/40; px=x+.175*math.sin(a); py=-.12*math.cos(a); pz=.76-.12*max(0,math.cos(a))
        sphere(label+f"_BEAD_{i:02d}",(px,py,pz),(.014,)*3,gold if i%4==0 else wood,collection)
    sphere(label+"_WAIST_POUCH",(x+.255,-.17,.39),(.075,.045,.105),cloth,collection)
    curve_obj(label+"_POUCH_RIM",[(x+.19,-.19,.43),(x+.22,-.215,.47),(x+.29,-.215,.47),(x+.32,-.19,.43)],.006,gold,collection)
    sphere(label+"_JADE_PENDANT",(x-.255,-.205,.39),(.045,.018,.065),jade,collection)
    curve_obj(label+"_JADE_LOOP",[(x-.29,-.205,.46),(x-.255,-.22,.49),(x-.22,-.205,.46)],.004,gold,collection)
    for j in range(5):
        curve_obj(label+f"_JADE_TASSEL_{j}",[(x-.255+(j-2)*.009,-.21,.34),(x-.255+(j-2)*.012,-.21,.28)],.0025,wood,collection)
    for side in [-1,1]:
        sphere(label+f"_SLIPPER_{side}",(x+side*.13,-.045,.018),(.105,.19,.052),cloth,collection)
        curve_obj(label+f"_SLIPPER_STRAP_{side}",[(x+side*.13-.06,-.08,.055),(x+side*.13,-.015,.08),(x+side*.13+.06,-.08,.055)],.009,gold,collection)

def look_at(obj, point):
    obj.rotation_euler = (Vector(point)-obj.location).to_track_quat("-Z","Y").to_euler()

# Clean only this newly-created review scene.
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name != "Collection": bpy.data.collections.remove(c)
scene=bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x=1800; scene.render.resolution_y=1100; scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.view_settings.view_transform="AgX" if bpy.app.version >= (4,0,0) else "Standard"
scene.render.film_transparent=False
scene.world=bpy.data.worlds.new("WARDROBE_REVIEW_WORLD")
scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.17,.20,.18,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.55

def collection(name):
    c=bpy.data.collections.new(name); scene.collection.children.link(c); return c
garments=collection("01_ORIGINAL_GAME_GARMENTS_SKIN_WEIGHTS_PRESERVED")
accessories=collection("02_SEPARATE_REMOVABLE_ACCESSORY_DESIGNS")
stage=collection("03_REVIEW_STAGE_CAMERAS_LIGHTS")
gold=material("MAT_ACCESSORY_BRUSHED_GOLD",(.68,.43,.16),.72,.28)
wood=material("MAT_SANDALWOOD",(.28,.13,.055),.02,.65)
jade=material("MAT_JADE",(.12,.38,.29),.22,.22)
pouch=material("MAT_LOTUS_POUCH",(.48,.12,.09),.03,.78)
reports=[]; spacing=1.7
for i,outfit in enumerate(OUTFITS):
    x=(i-(len(OUTFITS)-1)/2)*spacing
    meta,verts,uvs,faces,skin_ids,skin_weights=decode(f"assets/{outfit}-outfit.json")
    mesh=bpy.data.meshes.new(f"SOURCE_{outfit.upper()}_MESH")
    mesh.from_pydata(verts,[],faces); mesh.update()
    uv_layer=mesh.uv_layers.new(name="OriginalGameUV")
    for poly in mesh.polygons:
        poly.use_smooth=True
        for li in poly.loop_indices: uv_layer.data[li].uv=uvs[mesh.loops[li].vertex_index]
    obj=bpy.data.objects.new(f"ORIGINAL_OUTFIT_{outfit.upper()}",mesh); garments.objects.link(obj)
    obj.location.x=x; obj.data.materials.append(texture_material("MAT_ORIGINAL_"+outfit.upper(),meta["texture"]))
    names=meta.get("boneNames",["Torso","Left upper arm","Right upper arm","Left forearm","Right forearm","Left thigh","Right thigh"])
    groups=[obj.vertex_groups.new(name=n) for n in names]
    for vi in range(len(verts)):
        for k in range(4):
            bi=skin_ids[vi*4+k]; w=skin_weights[vi*4+k]/255.0
            if bi<len(groups) and w>0.0001: groups[bi].add([vi],w,"ADD")
    obj["source_manifest"]=f"assets/{outfit}-outfit.json"
    obj["source_triangles"]=meta["triangleCount"]; obj["original_skin_weights_preserved"]=True
    obj["character_body_head_and_runtime_rig_modified"]=False
    add_accessories(outfit,x,accessories,gold,wood,jade,pouch)
    reports.append({"outfit":outfit,"triangles":meta["triangleCount"],"vertices":len(verts),
                    "uv_layers":len(mesh.uv_layers),"bone_groups":len(groups),
                    "weighted":True,"source_geometry_preserved":True,
                    "texture":meta["texture"],"manifest_sha256":hashlib.sha256(fetch(f"assets/{outfit}-outfit.json").read_bytes()).hexdigest()})

floor=material("MAT_STAGE_WARM_CHARCOAL",(.055,.075,.066),.08,.82)
bpy.ops.mesh.primitive_plane_add(size=18,location=(0,0,-.53))
pl=bpy.context.object; pl.name="STAGE_FLOOR"; pl.data.materials.append(floor)
for c in list(pl.users_collection): c.objects.unlink(pl)
stage.objects.link(pl)
for i,outfit in enumerate(OUTFITS):
    x=(i-(len(OUTFITS)-1)/2)*spacing
    cu=bpy.data.curves.new("LABEL_"+outfit,"FONT"); cu.body=outfit.upper(); cu.size=.12; cu.align_x="CENTER"
    ob=bpy.data.objects.new("LABEL_"+outfit,cu); stage.objects.link(ob); ob.location=(x,-.35,-.48); ob.data.materials.append(gold)

for name,loc,energy,size in [("KEY",(0,-4,5),1300,6),("FILL",(-5,1,3),700,5),("RIM",(4,2,4),1000,4)]:
    bpy.ops.object.light_add(type="AREA",location=loc); light=bpy.context.object; light.name="LGT_"+name
    light.data.energy=energy; light.data.shape="DISK"; light.data.size=size
    look_at(light,(0,0,.35))
    for c in list(light.users_collection): c.objects.unlink(light)
    stage.objects.link(light)

def camera(name, loc, target):
    bpy.ops.object.camera_add(location=loc); cam=bpy.context.object; cam.name=name; cam.data.lens=48
    look_at(cam,target)
    for c in list(cam.users_collection): c.objects.unlink(cam)
    stage.objects.link(cam); return cam

views={
 "front":camera("CAM_FRONT",(0,-10,2.2),(0,0,.45)),
 "back":camera("CAM_BACK",(0,10,2.2),(0,0,.45)),
 "left":camera("CAM_LEFT",(-10,0,2.2),(0,0,.45)),
 "right":camera("CAM_RIGHT",(10,0,2.2),(0,0,.45)),
 "hero":camera("CAM_HERO",(0,-8,3.1),(0,0,.55))
}
blend=OUT/"quiet-temple-wardrobe-review.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(blend))
for name,cam in views.items():
    scene.camera=cam; scene.render.filepath=str(OUT/f"wardrobe-{name}.png")
    bpy.ops.render.render(write_still=True)
report={"source_repository":"cyw12344321-a11y/fantasy3d-showcase","source_branch":"main",
 "purpose":"Blender review only; no production assets or live game files modified.",
 "limits":"Accessories are separate review meshes and are not yet bound to the live runtime armature. Final fit/animation/penetration checks require the actual runtime rig and poses.",
 "assets":reports,"renders":[f"wardrobe-{v}.png" for v in views],"blender_version":bpy.app.version_string}
(OUT/"wardrobe-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps({"blend":str(blend),"assets":reports,"renders":report["renders"],"blender":bpy.app.version_string},ensure_ascii=False))
