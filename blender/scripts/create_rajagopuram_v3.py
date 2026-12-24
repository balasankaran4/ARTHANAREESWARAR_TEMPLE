import bpy, math, json
from pathlib import Path
from mathutils import Vector
BASE=Path(__file__).resolve().parents[1];PRE=BASE/'previews'/'gopuram-v3';SRC=BASE/'sources';PRE.mkdir(parents=True,exist_ok=True)
exec(compile((BASE/'scripts'/'create_rajagopuram_v2.py').read_text(),str(BASE/'scripts'/'create_rajagopuram_v2.py'),'exec'))
PRE=BASE/'previews'/'gopuram-v3';PRE.mkdir(parents=True,exist_ok=True)
root=bpy.data.collections['GopuramRoot'];cs={c.name:c for c in root.children}
stone=bpy.data.materials['WeatheredStone'];stone.diffuse_color=(.38,.32,.25,1);stone.roughness=.94
accent=bpy.data.materials['MutedOchre'];accent.diffuse_color=(.72,.45,.28,1);accent.roughness=.86
paint=bpy.data.materials.new('Weathered_Painted_Stucco');paint.diffuse_color=(.58,.42,.34,1);paint.roughness=.88
blue=bpy.data.materials.new('Muted_Painted_Blue');blue.diffuse_color=(.22,.38,.42,1);blue.roughness=.9
def link(o,c):
 for old in list(o.users_collection):old.objects.unlink(o)
 c.objects.link(o);return o
# Distinct painted tier accents and deep niche inserts.
for o in root.all_objects:
 if o.type!='MESH':continue
 if 'Tier_' in o.name and 'Body' in o.name:o.data.materials.clear();o.data.materials.append(paint)
 if 'NicheFrame' in o.name:o.data.materials.clear();o.data.materials.append(blue)
# Deep four-sided arch moulding around the passage.
for side in (-1,1):
 bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=8,location=(0,side*.79,1.42),major_radius=.65,minor_radius=.065,rotation=(math.pi/2,0,0));o=link(bpy.context.object,cs['05_Cornices']);o.name='DeepEntranceMoulding';o.data.materials.append(stone);o.scale=(1,1.25,1)
# Add small lotus-like relief discs as restrained non-figurative ornament.
for level,z in enumerate((2.35,2.82,3.25,3.63)):
 for side in (-1,1):
  for x in (-.42,0,.42):
   bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.07,depth=.035,location=(x,side*.99,z),rotation=(math.pi/2,0,0));o=link(bpy.context.object,cs['07_SculpturalReliefs']);o.name='LotusReliefMount';o.data.materials.append(accent)
scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=70;scene.display.shading.type='SOLID'
for name,cam in [('front','front'),('rear','rear'),('left','left'),('right','right'),('isometric','isometric'),('entrance','entrance'),('ornament-detail','ornament-closeup'),('roof-detail','roof-closeup')]:scene.camera=bpy.data.objects[cam];scene.render.filepath=str(PRE/f'{name}.png');bpy.ops.render.render(write_still=True)
scene.display.shading.type='WIREFRAME';scene.render.filepath=str(PRE/'wireframe.png');bpy.ops.render.render(write_still=True);scene.display.shading.type='SOLID'
meshes=[o for o in root.all_objects if o.type=='MESH'];tri=sum(len(p.vertices)-2 for o in meshes for p in o.data.polygons);print('GOPURAM_V3_VALIDATION',json.dumps({'objects':len(root.all_objects),'meshes':len(meshes),'triangles':tri,'materials':len(bpy.data.materials)}),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'Rajagopuram_V3.blend'),compress=True)
