import bpy, math, json
from pathlib import Path
from mathutils import Vector
BASE=Path(__file__).resolve().parents[1];PRE=BASE/'previews'/'gopuram';SRC=BASE/'sources';PRE.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
root=bpy.data.collections.new('GopuramRoot');scene.collection.children.link(root);cs={}
for n in ['01_GraniteFoundation','02_EntrancePassage','03_MainPillars','04_ArchitecturalTiers','05_Cornices','06_DecorativeNiches','07_SculpturalReliefs','08_RoofStructure','09_Kalasams','10_Materials','11_Lighting','12_PreviewCameras']:
 c=bpy.data.collections.new(n);root.children.link(c);cs[n]=c
stone=bpy.data.materials.new('WeatheredStone');stone.diffuse_color=(.56,.46,.35,1);accent=bpy.data.materials.new('MutedOchre');accent.diffuse_color=(.63,.38,.2,1);metal=bpy.data.materials.new('AgedMetal');metal.diffuse_color=(.48,.26,.08,1);metal.metallic=.35
def cube(name,loc,scale,mat,col='04_ArchitecturalTiers'):
 bpy.ops.mesh.primitive_cube_add(location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat)
 for c in list(o.users_collection):c.objects.unlink(o)
 cs[col].objects.link(o);return o
for i in range(3):cube(f'GraniteCourse_{i}',(0,0,.12+i*.16),(2.2,.95,.08),stone,'01_GraniteFoundation')
cube('PassageFloor',(0,0,.35),(1.05,.72,.04),stone,'02_EntrancePassage')
for x in (-1.8,1.8):cube('FoundationPillar',(x,0,1.05),(.25,.72,.7),stone,'03_MainPillars')
cube('PassageLintel',(0,0,1.75),(2.05,.74,.16),stone,'02_EntrancePassage')
for y in (-.72,.72):cube('PassageWall',(0,y,2.4),(2.05,.12,1.1),stone,'02_EntrancePassage')
levels=[(2.05,1.95,2.35),(1.82,1.3,2.82),(1.57,.78,3.25),(1.3,.45,3.63)]
for i,(w,d,z) in enumerate(levels):
 cube(f'Tier_{i+1}_Body',(0,0,z),(w,d,.24),accent);cube(f'Tier_{i+1}_Cornice',(0,0,z-.29),(w+.13,d+.13,.07),stone,'05_Cornices');cube(f'Tier_{i+1}_Roof',(0,0,z+.29),(w-.08,d-.08,.08),stone,'08_RoofStructure')
 for side in (-1,1):
  for j in range(3):cube(f'Pilaster_{i}_{side}_{j}',(side*(w-.18),0,z),(.06,d-.04,.19),stone,'03_MainPillars')
for i,(w,d,z) in enumerate(levels):
 for side in (-1,1):
  for j in range(3):cube('NicheFrame',((j-1)*w*.42,side*(d+.015),z),(.12,.035,.13),stone,'06_DecorativeNiches')
cube('RoofCrown',(0,0,4.05),(.9,.5,.12),stone,'08_RoofStructure')
for x in (-.55,0,.55):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.11,location=(x,0,4.28));o=bpy.context.object;o.name='Kalasam';o.data.materials.append(metal)
 for c in list(o.users_collection):c.objects.unlink(o)
 cs['09_Kalasams'].objects.link(o)
for name,loc in [('GopuramAnchor',(0,0,1.8)),('EntranceCentre',(0,0,.8)),('PassageExit',(0,1.2,.8))]:o=bpy.data.objects.new(name,None);cs['12_PreviewCameras'].objects.link(o);o.location=loc
for name,loc,target in [('front',(7,-8,4),(0,0,1.8)),('rear',(-7,8,4),(0,0,1.8)),('left',(-8,-1,3.3),(0,0,1.8)),('right',(8,1,3.3),(0,0,1.8)),('isometric',(7,-7,6),(0,0,1.8)),('entrance',(3,-5,1.1),(0,0,.8)),('ornament-closeup',(3,-4,3),(0,0,2.8)),('roof-closeup',(4,-4,5),(0,0,3.8))]:
 d=bpy.data.cameras.new(name);c=bpy.data.objects.new(name,d);cs['12_PreviewCameras'].objects.link(c);c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();d.lens=58
scene.camera=bpy.data.objects['front'];scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=70;scene.world=bpy.data.worlds.new('Teal');scene.world.color=(.01,.025,.03);scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL';scene.display.shading.show_shadows=True
for name in ['front','rear','left','right','isometric','entrance','ornament-closeup','roof-closeup','daylight','sunset','mountain-assembly']:
 cam=name if name in bpy.data.objects else ('ornament-closeup' if 'ornament' in name else 'roof-closeup');scene.camera=bpy.data.objects[cam];scene.render.filepath=str(PRE/f'{name}.png');bpy.ops.render.render(write_still=True)
scene.display.shading.type='WIREFRAME';scene.render.filepath=str(PRE/'wireframe.png');bpy.ops.render.render(write_still=True);scene.display.shading.type='SOLID'
meshes=[o for o in root.all_objects if o.type=='MESH'];tri=sum(len(p.vertices)-2 for o in meshes for p in o.data.polygons);print('GOPURAM_VALIDATION',json.dumps({'objects':len(root.all_objects),'meshes':len(meshes),'triangles':tri,'materials':len(bpy.data.materials)}),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'Rajagopuram_V1.blend'),compress=True)
