import bpy
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(base/'sources/Tiruchengode_Mountain_V3.blend'))
for name in ('GopuramAnchor','TempleAnchor','StaircaseEnd'):
 o=bpy.data.objects.get(name);print('ANCHOR',name,tuple(o.matrix_world.translation) if o else None,flush=True)
anchor=bpy.data.objects.get('GopuramAnchor')
with bpy.data.libraries.load(str(base/'sources/Rajagopuram_Meshy_Working.blend'),link=False) as (src,dst):
 dst.objects=[n for n in src.objects if n=='mesh_node']
obj=dst.objects[0];bpy.context.scene.collection.objects.link(obj);obj.scale=(.9,.9,.9);obj.location=anchor.matrix_world.translation if anchor else (0,0,4);obj['placement']='Illustrative approximation; contact and route alignment require review'
scene=bpy.context.scene
data=bpy.data.cameras.new('AssemblyCamera');cam=bpy.data.objects.new('AssemblyCamera',data);scene.collection.objects.link(cam);cam.location=(18,-20,14);cam.rotation_euler=(Vector((0,0,2))-cam.location).to_track_quat('-Z','Y').to_euler();data.type='ORTHO';data.ortho_scale=19;scene.camera=cam;cam.hide_set(True)
scene.render.engine='BLENDER_WORKBENCH';scene.display.shading.color_type='MATERIAL';scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.render.filepath=str(base/'previews/meshy/mountain-assembly.png');bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(base/'sources/TempleAssembly_Meshy_V1.blend'),compress=True)
