import bpy,bmesh,math,random,json
from pathlib import Path
from mathutils import Vector
BASE=Path(__file__).resolve().parents[1];PRE=BASE/'previews'/'v3';SRC=BASE/'sources';PRE.mkdir(parents=True,exist_ok=True)
exec(compile((BASE/'scripts'/'create_mountain_v2.py').read_text(),str(BASE/'scripts'/'create_mountain_v2.py'),'exec'))
PRE=BASE/'previews'/'v3'; PRE.mkdir(parents=True,exist_ok=True)
rng=random.Random(8041);root=bpy.data.collections.get('Tiruchengode_Mountain_V2');vroot=bpy.data.collections.new('V3_Refinement');root.children.link(vroot);cs={}
for n in ['V3_Surface_Detail','V3_Vegetation','V3_Lighting']:
 c=bpy.data.collections.new(n);vroot.children.link(c);cs[n]=c
def link(o,c):
 for old in list(o.users_collection):old.objects.unlink(o)
 c.objects.link(o);return o
g=bpy.data.materials.new('V3_Granite_PBR');g.diffuse_color=(.25,.28,.26,1);g.use_nodes=True;bs=g.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.2,.25,.23,1);bs.inputs['Roughness'].default_value=.92
for o in bpy.data.collections['02_Granite_Formations'].objects:o.data.materials.clear();o.data.materials.append(g)
for k in range(30):
 x=rng.uniform(-5,5);y=rng.uniform(-3.5,3.5);z=height(x,y)+.04;bpy.ops.mesh.primitive_cube_add(location=(x,y,z));o=link(bpy.context.object,cs['V3_Surface_Detail']);o.name=f'GraniteSlab_{k:02d}';o.scale=(rng.uniform(.3,1),rng.uniform(.1,.45),rng.uniform(.06,.22));o.rotation_euler=(rng.uniform(-.4,.4),rng.uniform(-.4,.4),rng.random()*6.28);o.data.materials.append(g);b=o.modifiers.new('Weathered edge','BEVEL');b.width=.12;b.segments=3
veg=bpy.data.collections.new('V3_Vegetation_Instances');vroot.children.link(veg)
for k in range(44):
 x=rng.uniform(-5.2,5.2);y=rng.uniform(-3.6,3.6);z=height(x,y)
 if z<.35 or z>3.8:continue
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(x,y,z+.1));o=link(bpy.context.object,veg);o.name=f'Bush_{k:02d}';s=rng.uniform(.1,.28);o.scale=(s*1.5,s,s*.6);m=bpy.data.materials.new(f'Moss_{k:02d}');m.diffuse_color=(.08,.2,.06,1);o.data.materials.append(m)
for name,energy,color,loc in [('V3_NeutralDay',900,(1,.95,.85),(5,-6,9)),('V3_Sunset',1200,(1,.43,.16),(-5,4,8)),('V3_CoolFill',700,(.45,.62,1),(-6,-2,5))]:
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.size=5;o=bpy.data.objects.new(name,d);cs['V3_Lighting'].objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler();o.hide_viewport=True
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True
try:
 p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices();scene.cycles.device='GPU';print('V3_RENDER_DEVICE OPTIX_GPU')
except Exception as e:scene.cycles.device='CPU';print('V3_RENDER_DEVICE CPU_FALLBACK',str(e))
scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=50
for name,cam in [('front','V2Camera_000'),('rear','V2Camera_180'),('left','V2Camera_090'),('right','V2Camera_270'),('isometric','V2Camera_045'),('summit','V2Camera_045'),('granite-closeup','V2Camera_135'),('vegetation-closeup','V2Camera_315'),('daylight','V2Camera_000'),('sunset','V2Camera_135')]:scene.camera=bpy.data.objects[cam];scene.render.filepath=str(PRE/f'{name}.png');bpy.ops.render.render(write_still=True)
scene.render.engine='BLENDER_WORKBENCH';scene.display.shading.type='WIREFRAME';scene.render.filepath=str(PRE/'wireframe.png');bpy.ops.render.render(write_still=True);scene.display.shading.type='SOLID'
me=bpy.data.objects['TerrainV2_Solid'].data;bm=bmesh.new();bm.from_mesh(me);open_edges=sum(len(e.link_faces)!=2 for e in bm.edges);zero=sum(f.calc_area()<1e-10 for f in bm.faces);bm.free();print('V3_VALIDATION',json.dumps({'vertices':len(me.vertices),'triangles':sum(len(p.vertices)-2 for p in me.polygons),'open_boundary_edges':open_edges,'zero_area_faces':zero,'vegetation_instances':len(veg.objects),'materials':len(bpy.data.materials)}))
bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'Tiruchengode_Mountain_V3.blend'),compress=True)
