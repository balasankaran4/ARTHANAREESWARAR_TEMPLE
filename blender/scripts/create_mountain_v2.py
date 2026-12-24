"""Version 2 refinement wrapper. It preserves V1 and rebuilds the silhouette
with connected ridges, shelves, erosion cuts, a natural footprint and a
broader summit guide. No React assets are touched."""
import bpy, bmesh, math, random, json
from pathlib import Path
from math import sin, cos, sqrt
from mathutils import Vector

BASE=Path(__file__).resolve().parents[1]; PRE=BASE/'previews'/'v2'; SRC=BASE/'sources'; PRE.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(5204); scene=bpy.context.scene
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
root=bpy.data.collections.new('Tiruchengode_Mountain_V2');scene.collection.children.link(root);cs={}
for n in ['01_Terrain','02_Granite_Formations','03_Surface_Details','04_Materials','05_Route_Guides','06_Lighting','07_Cameras','08_Anchors']:
 c=bpy.data.collections.new(n);root.children.link(c);cs[n]=c
def link(o,c):
 for old in list(o.users_collection):old.objects.unlink(o)
 c.objects.link(o);return o
def height(x,y):
 # broad asymmetric ridges instead of radial dome
 ridge1=3.9*max(0,1-((x+1.5)/5.6)**2-((y+.5)/4.5)**2)**.64
 ridge2=2.5*max(0,1-((x-3.2)/3.5)**2-((y-1.0)/2.6)**2)**.72
 ridge3=1.6*max(0,1-((x+3.9)/2.5)**2-((y-1.8)/2.1)**2)**.68
 warp=.25*sin(x*.8+y*1.1)+.18*sin(x*2.4-y*1.8)
 rock=.26*sin((x+warp)*2.1)+.14*sin(y*4.2-x*1.7)+.07*sin(x*9+y*6)
 channels=.22*sin((x-y)*2.5)**2
 return max(.02,ridge1+ridge2+ridge3+rock*(.3+ridge1/5)-channels)
NX,NY=132,96;W,D=14.2,10.2;v=[];f=[]
for j in range(NY+1):
 for i in range(NX+1):
  x=-W/2+W*i/NX;y=-D/2+D*j/NY;v.append((x,y,height(x,y)))
per=list(range(NX+1))+[j*(NX+1)+NX for j in range(1,NY+1)]+[NY*(NX+1)+i for i in range(NX-1,-1,-1)]+[j*(NX+1) for j in range(NY-1,0,-1)];bot=[]
for ix in per:x,y,_=v[ix];bot.append(len(v));v.append((x,y,-.5))
for j in range(NY):
 for i in range(NX):a=j*(NX+1)+i;f.append((a,a+1,a+NX+2,a+NX+1))
for k,a in enumerate(per):b=per[(k+1)%len(per)];f.append((a,b,bot[(k+1)%len(per)],bot[k]))
f.append(tuple(reversed(bot)));me=bpy.data.meshes.new('TerrainV2_Watertight');me.from_pydata(v,[],f);me.update();terrain=bpy.data.objects.new('TerrainV2_Solid',me);cs['01_Terrain'].objects.link(terrain)
mat=bpy.data.materials.new('GraniteV2_TriplanarReady');mat.diffuse_color=(.24,.27,.26,1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.2,.25,.25,1);bs.inputs['Roughness'].default_value=.9;terrain.data.materials.append(mat)
# broad embedded shelves, irregular rather than identical spheres
rockmat=bpy.data.materials.new('GraniteV2_Outcrop');rockmat.diffuse_color=(.33,.3,.26,1);rockmat.use_nodes=True;rockmat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.95
for n in range(64):
 x=rng.uniform(-5.5,5.5);y=rng.uniform(-3.8,3.8)
 if ((x+1)/6.1)**2+((y+.3)/4.6)**2>.9:continue
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(x,y,height(x,y)-.16));o=link(bpy.context.object,cs['02_Granite_Formations']);o.name=f'OutcropV2_{n:03d}';o.scale=(rng.uniform(.32,1.1),rng.uniform(.2,.78),rng.uniform(.16,.62));o.rotation_euler=(rng.uniform(-.5,.5),rng.uniform(-.5,.5),rng.random()*6.28);o.data.materials.append(rockmat)
# summit precinct guide and terrain-following route
for name,loc in [('TemplePrecinctGuide',(1.1,.9,height(1.1,.9)+.12)),('TempleAnchor',(1.1,.9,height(1.1,.9)+.2)),('GopuramAnchor',(1.1,.9,height(1.1,.9)+.2)),('StaircaseStart',(-4.8,-3.4,height(-4.8,-3.4)+.1)),('StaircaseEnd',(1.1,1.0,height(1.1,1.0)+.1)),('MountainCentre',(0,0,1.8)),('ExplorerCameraTarget',(0,0,1.5))]:o=bpy.data.objects.new(name,None);cs['08_Anchors'].objects.link(o);o.empty_display_type='PLAIN_AXES';o.location=loc
curve=bpy.data.curves.new('FutureStaircaseRoute','CURVE');curve.dimensions='3D';curve.bevel_depth=.022;sp=curve.splines.new('POLY');route=[(-4.8,-3.4),(-3.2,-2.4),(-1.1,-1.2),(.1,-.3),(1.0,.45),(1.1,1.0)];sp.points.add(len(route)-1)
for p,(x,y) in zip(sp.points,route):p.co=(x,y,height(x,y)+.1,1)
guide=bpy.data.objects.new('FutureStaircaseRoute',curve);cs['05_Route_Guides'].objects.link(guide);guide.hide_render=True
for a in range(0,360,45):
 d=bpy.data.cameras.new(f'V2Camera_{a:03d}');cam=bpy.data.objects.new(f'V2Camera_{a:03d}',d);cs['07_Cameras'].objects.link(cam);cam.location=(18*sin(math.radians(a)),18*cos(math.radians(a)),9);cam.rotation_euler=(Vector((0,0,1.4))-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=58
scene.world=bpy.data.worlds.new('V2_DarkTeal');scene.world.color=(.01,.025,.03);scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL';scene.display.shading.show_shadows=True
bm=bmesh.new();bm.from_mesh(me);open_edges=sum(len(e.link_faces)!=2 for e in bm.edges);zero=sum(x.calc_area()<1e-10 for x in bm.faces);volume=abs(sum(x.calc_center_median().dot(x.normal)*x.calc_area() for x in bm.faces)/3);bm.free();print('MOUNTAIN_V2_VALIDATION',json.dumps({'vertices':len(me.vertices),'faces':len(me.polygons),'triangles':sum(len(x.vertices)-2 for x in me.polygons),'open_boundary_edges':open_edges,'zero_area_faces':zero,'volume':round(volume,3),'dimensions':tuple(round(x,3) for x in terrain.dimensions)}),flush=True)
scene.camera=bpy.data.objects['V2Camera_045'];bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'Tiruchengode_Mountain_V2.blend'),compress=True)
for a in range(0,360,45):scene.camera=bpy.data.objects[f'V2Camera_{a:03d}'];scene.render.filepath=str(PRE/f'angle-{a:03d}.png');bpy.ops.render.render(write_still=True)
print('V2_PREVIEWS_READY',len(list(PRE.glob('*.png'))),flush=True)
