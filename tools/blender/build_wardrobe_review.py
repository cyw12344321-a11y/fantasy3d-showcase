#!/usr/bin/env python3
"""Build an editable Blender review of the ORIGINAL Quiet Temple monk outfits.
This is a garment/accessory-only review: no character head/body/rig or game files are changed.
Run with Blender 3.6+:
  blender -b -P tools/blender/build_wardrobe_review.py
"""
import bpy, os, json, urllib.request, math, struct
from pathlib import Path
from mathutils import Vector
BASE="https://raw.githubusercontent.com/cyw12344321-a11y/fantasy3d-showcase/main/"
ROOT=Path(__file__).resolve().parent
CACHE=ROOT/"cache"; OUT=ROOT/"output"
CACHE.mkdir(parents=True,exist_ok=True); OUT.mkdir(parents=True,exist_ok=True)
OUTFITS=["lotus","cloud","moon","moss","plum"]
BONE_FALLBACK=["Torso","Left upper arm","Right upper arm","Left forearm","Right forearm","Left thigh","Right thigh"]
def fetch(rel):
 p=CACHE/rel;p.parent.mkdir(parents=True,exist_ok=True)
 if not p.exists():
  req=urllib.request.Request(BASE+rel,headers={"User-Agent":"QuietTemple-Wardrobe-Blender"})
  with urllib.request.urlopen(req,timeout=90) as r:p.write_bytes(r.read())
 return p
def material(name,color,metal=0.0,rough=.65):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 bs=m.node_tree.nodes.get("Principled BSDF");bs.inputs["Base Color"].default_value=(*color,1);bs.inputs["Metallic"].default_value=metal;bs.inputs["Roughness"].default_value=rough
 return m
def image_material(name,tex,rough=.78):
 m=material(name,(.8,.8,.8),0,rough)
 img=bpy.data.images.load(str(fetch(tex)),check_existing=True)
 texnode=m.node_tree.nodes.new("ShaderNodeTexImage");texnode.image=img;texnode.label="Original game wardrobe texture"
 m.node_tree.links.new(texnode.outputs["Color"],m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
 return m
def decode(rel):
 meta=json.loads(fetch(rel).read_text(encoding="utf-8"))
 raw=fetch("assets/"+meta["file"]).read_bytes()
 if len(raw)!=meta["byteLength"]:raise RuntimeError(f"{rel}: byte length mismatch {len(raw)} != {meta['byteLength']}")
 a=meta["attributes"]
 def u16(name,n):
  q=a[name];vals=struct.unpack_from("<"+"H"*q["length"],raw,q["byteOffset"])
  return [q["min"][i%n]+vals[i]/65535.0*q["scale"][i%n] for i in range(len(vals))]
 pos=u16("position",3);uv=u16("uv",2)
 idx=struct.unpack_from("<"+"I"*a["index"]["length"],raw,a["index"]["byteOffset"])
 verts=[(pos[i],-pos[i+2],pos[i+1]) for i in range(0,len(pos),3)]
 uvs=[(uv[i],uv[i+1]) for i in range(0,len(uv),2)]
 faces=[tuple(idx[i:i+3]) for i in range(0,len(idx),3)]
 skin_ids=skin_weights=None
 if "skinIndex" in a and "skinWeight" in a:
  q=a["skinIndex"];skin_ids=raw[q["byteOffset"]:q["byteOffset"]+q["length"]]
  q=a["skinWeight"];skin_weights=raw[q["byteOffset"]:q["byteOffset"]+q["length"]]
 return meta,verts,uvs,faces,skin_ids,skin_weights
def import_outfit(outfit,collection,xoff,materials):
 rel=f"assets/{outfit}-outfit.json"
 # Lotus is the original first robe; other four are complete uploaded clothing scans.
 meta,verts,uvs,faces,skin_ids,skin_weights=decode(rel)
 mesh=bpy.data.meshes.new(f"SOURCE_{outfit.upper()}_MESH")
 mesh.from_pydata(verts,[],faces);mesh.update()
 uv_layer=mesh.uv_layers.new(name="OriginalGameUV")
 for poly in mesh.polygons:
  poly.use_smooth=True
  for li in poly.loop_indices:
   uv_layer.data[li].uv=uvs[mesh.loops[li].vertex_index]
 obj=bpy.data.objects.new(f"ORIGINAL_OUTFIT_{outfit.upper()}",mesh);collection.objects.link(obj)
 obj.location.x=xoff;obj.data.materials.append(materials[outfit])
 obj["source_manifest"]=rel;obj["source_triangles"]=meta["triangleCount"];obj["source_mesh_preserved"]=True
 obj["character_body_or_head_modified"]=False;obj["rig_replaced"]=False
 if skin_ids is not None:
  names=meta.get("boneNames",BONE_FALLBACK)
  groups=[obj.vertex_groups.new(name=n) for n in names]
  for vi in range(len(verts)):
   for k in range(4):
    bi=skin_ids[vi*4+k];w=skin_weights[vi*4+k]/255.0
    if bi<len(groups) and w>0.0001:groups[bi].add([vi],w,"ADD")
  obj["original_skin_weights_preserved"]=True
 return obj,meta
def curve_obj(name,points,bevel,mat,collection,cyclic=False):
 cu=bpy.data.curves.new(name,"CURVE");cu.dimensions="3D";cu.resolution_u=16;cu.bevel_depth=bevel;cu.bevel_resolution=3
 sp=cu.splines.new("POLY");sp.points.add(len(points)-1)
 for p,co in zip(sp.points,points):p.co=(co[0],co[1],co[2],1)
 sp.use_cyclic_u=cyclic
 ob=bpy.data.objects.new(name,cu);collection.objects.link(ob);ob.data.materials.append(mat);return ob
def uv_sphere(name,loc,scale,mat,collection,seg=20,rings=12):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat)
 for p in o.data.polygons:p.use_smooth=True
 for c in list(o.users_collection):c.objects.unlink(o)
 collection.objects.link(o);return o
def add_accessories(label,x,props,gold,wood,jade,cloth):
 # Neck beads, following the existing character's neck/chest anchor in source coordinates.
 pts=[]
 for i in range(64):
  a=2*math.pi*i/64
  pts.append((x+.175*math.sin(a),-.12*math.cos(a),.76-.12*max(0,math.cos(a))))
 curve_obj(label+"_BEAD_CORD",pts,.004,wood,props,True)
 for i in range(40):
  a=2*math.pi*i/40
  px=x+.175*math.sin(a);py=-.12*math.cos(a);pz=.76-.12*max(0,math.cos(a))
  uv_sphere(label+f"_BEAD_{i:02d}",(px,py,pz),(.014,.014,.014),gold if i%4==0 else wood,props,12,8)
 # Waist pouch with folded body, rim and drawstring.
 uv_sphere(label+"_POUCH_BODY",(x+.255,-.17,.39),(.075,.045,.105),cloth,props,24,16)
 curve_obj(label+"_POUCH_RIM",[(x+.19,-.19,.43),(x+.22,-.215,.47),(x+.29,-.215,.47),(x+.32,-.19,.43)],.006,gold,props)
 curve_obj(label+"_POUCH_CORD",[(x+.20,-.19,.49),(x+.255,-.205,.52),(x+.31,-.19,.49)],.004,gold,props)
 # Jade pendant and short tassel.
 uv_sphere(label+"_JADE_PENDANT",(x-.255,-.205,.39),(.045,.018,.065),jade,props,24,16)
 curve_obj(label+"_JADE_LOOP",[(x-.29,-.205,.46),(x-.255,-.22,.49),(x-.22,-.205,.46)],.004,gold,props)
 for j in range(5):
  curve_obj(label+f"_JADE_TASSEL_{j}",[(x-.255+(j-2)*.009,-.21,.34),(x-.255+(j-2)*.012,-.21,.28)],.0025,wood,props)
 # A pair of fitted cloth slippers. Geometry is accessory-only; the game's foot rig remains untouched.
 for side in [-1,1]:
  uv_sphere(label+f"_SLIPPER_{side}",(x+side*.13,-.045,.018),(.105,.19,.052),cloth,props,24,12)
  curve_obj(label+f"_SLIPPER_STRAP_{side}",[(x+side*.13-.06,-.08,.055),(x+side*.13,-.015,.08),(x+side*.13+.06,-.08,.055)],.009,gold,props)
def add_hem_trim(label,x,props,gold):
 # A removable visual trim guide only; never welded to or edited into the source garment.
 pts=[]
 for i in range(128):
  a=2*math.pi*i/128
  pts.append((x+.34*math.cos(a),.25*math.sin(a),-.39))
 curve_obj(label+"_HEM_TRIM_GUIDE",pts,.0028,gold,props,True)
# Start from a clean, review-only file.
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
 if c.name!="Collection":bpy.data.collections.remove(c)
scene=bpy.context.scene;scene.render.engine="BLENDER_EEVEE"
scene.render.resolution_x=1800;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.view_settings.view_transform="Standard"
scene.world=bpy.data.worlds.new("WARDROBE_REVIEW_WORLD");scene.world.use_nodes=True;scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.17,.20,.18,1);scene.world.node_tree.nodes["Background"].inputs[1].default_value=.55
garments=bpy.data.collections.new("01_ORIGINAL_GAME_GARMENTS");scene.collection.children.link(garments)
props=bpy.data.collections.new("02_REMOVABLE_ACCESSORY_DESIGNS");scene.collection.children.link(props)
stage=bpy.data.collections.new("03_REVIEW_STAGE");scene.collection.children.link(stage)
gold=material("MAT_ACCESSORY_BRUSHED_GOLD",(.68,.43,.16),.72,.28)
wood=material("MAT_SANDALWOOD",(.28,.13,.055),.02,.65)
jade=material("MAT_JADE",(.12,.38,.29),.22,.22)
pouch=material("MAT_LOTUS_POUCH",(.48,.12,.09),.03,.78)
texture_files={"lotus":"assets/lotus-outfit.jpg","cloud":"assets/cloud-outfit.jpg","moon":"assets/robe-moon.webp","moss":"assets/robe-moss.webp","plum":"assets/robe-plum.webp"}
materials={k:image_material("MAT_ORIGINAL_"+k.upper(),v) for k,v in texture_files.items()}
spacing=1.55
reports=[]
for i,outfit in enumerate(OUTFITS):
 x=(i-(len(OUTFITS)-1)/2)*spacing
 obj,meta=import_outfit(outfit,garments,x,materials)
 add_accessories(outfit,x,props,gold,wood,jade,pouch)
 add_hem_trim(outfit,x,props,gold)
 reports.append({"outfit":outfit,"triangles":meta["triangleCount"],"vertices":len(obj.data.vertices),"uvs":len(obj.data.uv_layers),"weighted":bool(obj.vertex_groups),"sourceGeometryPreserved":True})
# Neutral studio floor and labels.
floor=material("MAT_STAGE_WARM_CHARCOAL",(.055,.075,.066),.08,.82)
bpy.ops.mesh.primitive_plane_add(size=18,location=(0,0,-.53));pl=bpy.context.object;pl.name="STAGE_FLOOR";pl.data.materials.append(floor)
for c in list(pl.users_collection):c.objects.unlink(pl)
stage.objects.link(pl)
for i,outfit in enumerate(OUTFITS):
 x=(i-(len(OUTFITS)-1)/2)*spacing
 cu=bpy.data.curves.new("LABEL_"+outfit,"FONT");cu.body=outfit.upper();cu.size=.12;cu.align_x="CENTER"
 ob=bpy.data.objects.new("LABEL_"+outfit,cu);stage.objects.link(ob);ob.location=(x,-.35,-.48);ob.data.materials.append(gold)
# Lighting, camera.
bpy.ops.object.light_add(type="AREA",location=(0,-4,5));key=bpy.context.object;key.name="LGT_SOFT_KEY";key.data.energy=1300;key.data.shape="DISK";key.data.size=6;key.rotation_euler=(math.radians(22),0,0)
bpy.ops.object.light_add(type="AREA",location=(-5,1,3));fill=bpy.context.object;fill.name="LGT_FILL";fill.data.energy=700;fill.data.size=5;fill.rotation_euler=(math.radians(35),0,math.radians(-35))
bpy.ops.object.light_add(type="AREA",location=(4,2,4));rim=bpy.context.object;rim.name="LGT_RIM";rim.data.energy=1000;rim.data.size=4;rim.rotation_euler=(math.radians(25),0,math.radians(140))
for o in [key,fill,rim]:
 for c in list(o.users_collection):c.objects.unlink(o)
 stage.objects.link(o)
bpy.ops.object.camera_add(location=(0,-7.8,2.2));cam=bpy.context.object;cam.name="CAM_WARDROBE_REVIEW";cam.rotation_euler=(Vector((0,0,.35))-cam.location).to_track_quat("-Z","Y").to_euler();cam.data.lens=42;scene.camera=cam
for c in list(cam.users_collection):c.objects.unlink(cam)
stage.objects.link(cam)
scene.render.image_settings.file_format="PNG";scene.render.filepath=str(OUT/"quiet-temple-wardrobe-review.png")
scene.camera.data.dof.use_dof=False
blend=OUT/"quiet-temple-wardrobe-review.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(blend))
bpy.ops.render.render(write_still=True)
(OUT/"wardrobe-report.json").write_text(json.dumps({"source":"fantasy3d-showcase/main","rule":"Garment meshes and original vertex weights are imported; no monk body, head, face, or game rig is modified. Accessory designs are separate removable objects for visual review only.","assets":reports},ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps({"blend":str(blend),"render":scene.render.filepath,"assets":reports},ensure_ascii=False))
