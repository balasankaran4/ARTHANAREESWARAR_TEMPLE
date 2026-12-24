import bpy, math
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parents[1];pre=base/'previews'/'assembly-v2';pre.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(base/'sources/TempleAssembly_Meshy_V1.blend'))
scene=bpy.context.scene
backup=bpy.data.collections.new('Disabled previous rock and vegetation');scene.collection.children.link(backup)
for obj in list(scene.objects):
 if obj.name.startswith(('GraniteSlab_','Bush_','OutcropV2_')):
  for c in list(obj.users_collection):c.objects.unlink(obj)
  backup.objects.link(obj)
backup.hide_render=True;backup.hide_viewport=True
gate=bpy.data.objects.get('mesh_node');assert gate is not None
terrain=bpy.data.objects.get('TerrainV2_Solid');assert terrain is not None
# Illustrative level platform is positioned beneath the original Meshy mesh.
stone=bpy.data.materials.new('Illustrative warm stone');stone.diffuse_color=(.38,.34,.29,1);stone.use_nodes=True;stone.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9
white=bpy.data.materials.new('Illustrative limewash');white.diffuse_color=(.82,.79,.67,1)
red=bpy.data.materials.new('Illustrative red pigment');red.diffuse_color=(.48,.11,.075,1)
def block(name,loc,scale,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat);return o
center=Vector((1.1,.9,4.9));foundation=block('Illustrative precinct foundation',center,(4.8,3.9,.55),stone)
gate.location=(1.1,-.63,5.175);gate.rotation_euler.z=0;gate.scale=(1.35,)*3
for side in (-1,1):
 block('Illustrative retaining wall',(center.x+side*2.34,center.y,5.48),(.2,3.8,.65),white)
 block('Illustrative retaining wall',(center.x,center.y+side*1.84,5.48),(4.6,.2,.65),white)
 for j in range(7):block('Illustrative red stripe',(center.x-2+j*.67,center.y+side*1.946,5.48),(.28,.018,.64),red)
# south opening for the gateway
for o in list(scene.objects):
 if o.name.startswith('Illustrative retaining wall') and abs(o.location.y-(center.y-1.84))<.01:bpy.data.objects.remove(o,do_unlink=True)
for x in (-.75,2.95):block('Entrance wall segment',(x,center.y-1.84,5.48),(.9,.2,.65),white)
camdata=bpy.data.cameras.new('Assembly V2 overview');cam=bpy.data.objects.new('Assembly V2 overview',camdata);scene.collection.objects.link(cam);cam.location=(19,-22,16);cam.rotation_euler=(Vector((0,0,2.5))-cam.location).to_track_quat('-Z','Y').to_euler();camdata.type='ORTHO';camdata.ortho_scale=19;scene.camera=cam;cam.hide_set(True)
scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
try:
 prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.get_devices();scene.cycles.device='GPU'
except Exception:scene.cycles.device='CPU'
scene.render.resolution_x=960;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.render.filepath=str(pre/'isometric.png')
try:bpy.ops.render.render(write_still=True)
except RuntimeError:scene.cycles.device='CPU';bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(base/'sources/TempleAssembly_Meshy_V2.blend'),compress=True)
print('ASSEMBLY_SAVED',gate.location[:],gate.scale[:],scene.cycles.device,flush=True)
