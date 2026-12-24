import bpy, math, json
from pathlib import Path
from mathutils import Vector
BASE=Path(__file__).resolve().parents[1];PRE=BASE/'previews'/'gopuram-v2';SRC=BASE/'sources';PRE.mkdir(parents=True,exist_ok=True)
exec(compile((BASE/'scripts'/'create_rajagopuram_v1.py').read_text(),str(BASE/'scripts'/'create_rajagopuram_v1.py'),'exec'))
PRE=BASE/'previews'/'gopuram-v2';PRE.mkdir(parents=True,exist_ok=True);root=bpy.data.collections['GopuramRoot'];cs={c.name:c for c in root.children}
stone=bpy.data.materials['WeatheredStone'];accent=bpy.data.materials['MutedOchre'];metal=bpy.data.materials['AgedMetal']
def link(o,c):
 for x in list(o.users_collection):x.objects.unlink(o)
 c.objects.link(o);return o
def arch(name,x,y,z,w,h,mat):
 curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.bevel_depth=.045;curve.bevel_resolution=3;sp=curve.splines.new('BEZIER');sp.bezier_points.add(3)
 pts=[(x-w/2,y,z),(x-w*.32,y,z+h*.68),(x+w*.32,y,z+h*.68),(x+w/2,y,z)]
 for p,q in zip(sp.bezier_points,pts):p.co=q;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
 o=bpy.data.objects.new(name,curve);cs['07_SculpturalReliefs'].objects.link(o);curve.materials.append(mat)
for i,(w,d,z) in enumerate([(2.05,1.95,2.35),(1.82,1.3,2.82),(1.57,.78,3.25),(1.3,.45,3.63)]):
 for side in (-1,1):
  for j in range(3):arch(f'FloralArch_{i}_{side}_{j}',(j-1)*w*.42,side*(d+.05),z-.08,.22,.26,stone)
# full-depth entrance arch and carved column modules
for side in (-1,1):
 x=side*1.12
 for z in (.55,.78,1.01):
  bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.13,depth=.19,location=(x,-.78,z),rotation=(math.pi/2,0,0));o=link(bpy.context.object,cs['03_MainPillars']);o.name='CarvedPillarBand';o.data.materials.append(stone)
arch('EntranceArchitecturalArch',0,-.79,1.42,1.55,.45,stone)
# lathed finials with a pointed upper profile
for x in (-.55,0,.55):
 prof=[(0,0),(.1,0),(.14,.06),(.1,.16),(.07,.25),(.055,.34),(0,.44)]
 cu=bpy.data.curves.new('KalasamProfile','CURVE');cu.dimensions='2D';cu.resolution_u=2;sp=cu.splines.new('POLY');sp.points.add(len(prof)-1)
 for p,(r,z) in zip(sp.points,prof):p.co=(r,0,z,1)
 cu.resolution_u=2
 o=bpy.data.objects.new('DetailedKalasam',cu);cs['09_Kalasams'].objects.link(o);cu.materials.append(metal);o.rotation_euler[1]=math.pi/2;o.location=(x,0,4.25);mod=o.modifiers.new('Lathed finial','SCREW');mod.axis='Z';mod.steps=24;mod.render_steps=24
scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=70;scene.display.shading.type='SOLID'
for name,cam in [('front','front'),('rear','rear'),('left','left'),('right','right'),('isometric','isometric'),('entrance','entrance'),('pillar-detail','ornament-closeup'),('tier-detail','ornament-closeup'),('roof-detail','roof-closeup'),('kalasam-detail','roof-closeup')]:
 scene.camera=bpy.data.objects[cam];scene.render.filepath=str(PRE/f'{name}.png');bpy.ops.render.render(write_still=True)
scene.display.shading.type='WIREFRAME';scene.render.filepath=str(PRE/'wireframe.png');bpy.ops.render.render(write_still=True);scene.display.shading.type='SOLID'
meshes=[o for o in root.all_objects if o.type=='MESH'];tri=sum(len(p.vertices)-2 for o in meshes for p in o.data.polygons);print('GOPURAM_V2_VALIDATION',json.dumps({'objects':len(root.all_objects),'meshes':len(meshes),'triangles':tri,'materials':len(bpy.data.materials)}),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'Rajagopuram_V2.blend'),compress=True)
