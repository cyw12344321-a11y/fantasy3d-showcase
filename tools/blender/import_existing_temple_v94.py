# Blender 5.x script: import EXISTING Quiet Temple v94 meshes at their runtime anchors.
# Run: blender -b -P import_existing_temple_v94.py
# Review-only: does not modify the live game or production assets.
import bpy, json, gzip, urllib.request, math, array
from pathlib import Path
from mathutils import Vector
BASE="https://raw.githubusercontent.com/cyw12344321-a11y/fantasy3d-showcase/main/"
ROOT=Path(__file__).resolve().parent
CACHE=ROOT/"cache"; OUT=ROOT/"output"
CACHE.mkdir(exist_ok=True,parents=True); OUT.mkdir(exist_ok=True,parents=True)
def get(path):
 p=CACHE/path; p.parent.mkdir(exist_ok=True,parents=True)
 if not p.exists():
  req=urllib.request.Request(BASE+path,headers={"User-Agent":"QuietTemple-Blender-Review"})
  with urllib.request.urlopen(req,timeout=90) as r:p.write_bytes(r.read())
 return p
def unpack_mesh(manifest_path):
 m=json.loads(get(manifest_path).read_text())
 raw=gzip.decompress(get("assets/"+m["file"]).read_bytes()); a=m["attributes"]
 def u16(k,n):
  q=a[k]; v=array.array("H");v.frombytes(raw[q["byteOffset"]:q["byteOffset"]+q["length"]*2])
  if __import__("sys").byteorder!="little":v.byteswap()
  return [q["min"][i%n]+v[i]/65535*q["scale"][i%n] for i in range(len(v))]
 n=a["normal"]; norms=array.array("b");norms.frombytes(raw[n["byteOffset"]:n["byteOffset"]+n["length"]])
 ix=a["index"]; ids=array.array("I");ids.frombytes(raw[ix["byteOffset"]:ix["byteOffset"]+ix["length"]*4])
 if __import__("sys").byteorder!="little":ids.byteswap()
 return m,[tuple(u16("position",3)[i:i+3]) for i in range(0,a["position"]["length"],3)],[tuple(u16("uv",2)[i:i+2]) for i in range(0,a["uv"]["length"],2)],[tuple(norms[i:i+3]) for i in range(0,len(norms),3)],[tuple(ids[i:i+3]) for i in range(0,len(ids),3)]
def mat(name,tex,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get("Principled BSDF");b.inputs["Metallic"].default_value=metal;b.inputs["Roughness"].default_value=rough
 im=bpy.data.images.load(str(get(tex)),check_existing=True);t=m.node_tree.nodes.new("ShaderNodeTexImage");t.image=im;m.node_tree.links.new(t.outputs["Color"],b.inputs["Base Color"]);return m
def import_mesh(path,name,coll,material,loc=(0,0,0),scale=1):
 m,v,uv,norm,faces=unpack_mesh(path);me=bpy.data.meshes.new(name+"_SOURCE");me.from_pydata(v,[],faces);me.update()
 layer=me.uv_layers.new(name="UVMap")
 for p in me.polygons:
  p.use_smooth=True
  for li in p.loop_indices:layer.data[li].uv=uv[me.loops[li].vertex_index]
 ob=bpy.data.objects.new(name,me);coll.objects.link(ob);ob.location=loc;ob.scale=(scale,)*3;ob.data.materials.append(material)
 ob["source_manifest"]=path;ob["source_triangles"]=m["triangleCount"];ob["runtime_anchor"]=list(loc);ob["runtime_uniform_scale"]=scale;ob["source_geometry_preserved"]=True
 return ob,m
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
 if c.name!="Collection":bpy.data.collections.remove(c)
s=bpy.context.scene;s.unit_settings.system="METRIC";s.render.engine="BLENDER_EEVEE";s.render.resolution_x=1280;s.render.resolution_y=800;s.view_settings.view_transform="AgX";s.view_settings.look="AgX - High Contrast"
def col(n):c=bpy.data.collections.new(n);s.collection.children.link(c);return c
shell_c=col("01_EXISTING_SHELL_v94");statue_c=col("02_EXISTING_ALTAR_STATUES_v94");rig_c=col("03_REVIEW_CAMERA_LIGHTS")
shellmat=mat("MAT_original_shell_texture","assets/temple-shell.jpg",0,.86)
goldmat=mat("MAT_original_buddha_gold","assets/buddha-statue.jpg",.68,.29)
leftmat=mat("MAT_original_left_statue","assets/left-altar-statue.jpg",.15,.47)
guanyinmat=mat("MAT_original_guanyin","assets/guanyin-statue.jpg",.15,.47)
shell,sm=import_mesh("assets/temple-shell-lowered.json","EXISTING_TEMPLE_SHELL_v94",shell_c,shellmat,loc=(0,-.009,0))
placements=[
 ("EXISTING_LEFT_ALTAR_STATUE_v94","assets/left-altar-statue.json",leftmat,(-13.2,1.2,-10.7),4.352320950177604),
 ("EXISTING_CENTRE_BUDDHA_v94","assets/buddha-statue.json",goldmat,(0,1.2,-10.7),3.749251413358737),
 ("EXISTING_RIGHT_GUANYIN_v94","assets/guanyin-statue.json",guanyinmat,(13.2,1.2,-10.7),4.354600899925134)]
statues=[]
for args in placements:
 o,m=import_mesh(args[1],args[0],statue_c,args[2],args[3],args[4]);statues.append((o,m))
bpy.ops.object.camera_add(location=(0,34,15));cam=bpy.context.object;cam.name="CAM_v94_SANCTUARY_REVIEW";cam.rotation_euler=(Vector((0,-2,7))-cam.location).to_track_quat("-Z","Y").to_euler();cam.data.lens=48;cam.data.clip_end=180;s.camera=cam
for c in list(cam.users_collection):c.objects.unlink(cam)
rig_c.objects.link(cam)
bpy.ops.object.light_add(type="SUN",location=(8,12,22));key=bpy.context.object;key.name="LGT_warm_review";key.data.energy=2;key.data.angle=math.radians(16);key.rotation_euler=(math.radians(28),math.radians(-22),math.radians(-28))
for c in list(key.users_collection):c.objects.unlink(key)
rig_c.objects.link(key)
bpy.ops.object.light_add(type="POINT",location=(0,0,12));fill=bpy.context.object;fill.name="LGT_soft_fill";fill.data.energy=700;fill.data.color=(1,.78,.53);fill.data.shadow_soft_size=8
for c in list(fill.users_collection):c.objects.unlink(fill)
rig_c.objects.link(fill)
w=bpy.data.worlds.new("WORLD_review") if not bpy.data.worlds else bpy.data.worlds[0];s.world=w;w.use_nodes=True;w.node_tree.nodes["Background"].inputs[0].default_value=(.22,.19,.15,1);w.node_tree.nodes["Background"].inputs[1].default_value=.32
blend=OUT/"quiet-temple-v94-review.blend";render=OUT/"quiet-temple-v94-review.png";s.render.filepath=str(render)
bpy.ops.wm.save_as_mainfile(filepath=str(blend));bpy.ops.render.render(write_still=True)
print(json.dumps({"blend":str(blend),"render":str(render),"shell_triangles":sm["triangleCount"],"statues":[{"name":o.name,"triangles":m["triangleCount"],"position":list(o.location),"scale":o.scale.x} for o,m in statues]},ensure_ascii=False))
