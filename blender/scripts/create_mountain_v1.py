import bpy, bmesh, math, random, json
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi, sqrt

BASE=Path(__file__).resolve().parents[1]; PRE=BASE/'previews'/'mountain'; SRC=BASE/'sources'
PRE.mkdir(parents=True,exist_ok=True); SRC.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); scene=bpy.context.scene
scene.unit_settings.system='METRIC'; scene.unit_settings.scale_length=1
scene.render.engine='BLENDER_WORKBENCH'; scene.render.resolution_x=1280; scene.render.resolution_y=720; scene.render.resolution_percentage=100
scene.display.shading.light='STUDIO'; scene.display.shading.color_type='MATERIAL'; scene.display.shading.show_shadows=True
rng=random.Random(2412)
root=bpy.data.collections.new('Tiruchengode_Mountain_V1');scene.collection.children.link(root); cs={}
for name in ['01_Terrain','02_Granite_Formations','03_Surface_Details','04_Materials','05_Route_Guides','06_Lighting','07_Cameras','08_Anchors']:
 c=bpy.data.collections.new(name);root.children.link(c);cs[name]=c
def link(o,c):
 for old in list(o.users_collection):old.objects.unlink(o)
 c.objects.link(o);return o
def h(x,y):
 r=sqrt((x/6.8)**2+(y/4.9)**2);q=max(0,1-r);w=.28*sin(y*1.1+x*.42)+.18*sin(x*1.5-y*1.7);x+=w;y+=.18*sin(x*.8)
 n=.38*sin(x*1.35+y*.54)+.17*sin(x*3.4-y*2.2)+.08*sin(x*7.3+y*5.7);ridge=.25*sin(y*2+x*.35)+.11*sin(y*5.1-x*1.2)
 return max(.02,q**.7*4.7+q*(n*.55+ridge*.3-.12*sin((x+y)*3.1)**2))
NX,NY=112,84;W,D=13.6,9.8;v=[];f=[]
for j in range(NY+1):
 for i in range(NX+1):
  x=-W/2+W*i/NX;y=-D/2+D*j/NY;v.append((x,y,h(x,y)))
per=list(range(NX+1))+[j*(NX+1)+NX for j in range(1,NY+1)]+[NY*(NX+1)+i for i in range(NX-1,-1,-1)]+[j*(NX+1) for j in range(NY-1,0,-1)];bot=[]
for ix in per: x,y,_=v[ix];bot.append(len(v));v.append((x,y,-.62))
for j in range(NY):
 for i in range(NX):a=j*(NX+1)+i;f.append((a,a+1,a+NX+2,a+NX+1))
for k,a in enumerate(per):b=per[(k+1)%len(per)];f.append((a,b,bot[(k+1)%len(per)],bot[k]))
f.append(tuple(reversed(bot)));me=bpy.data.meshes.new('ClosedGraniteTerrain');me.from_pydata(v,[],f);me.update();terrain=bpy.data.objects.new('Terrain_Solid_Watertight',me);cs['01_Terrain'].objects.link(terrain)
mat=bpy.data.materials.new('Granite_Procedural_PBR');mat.diffuse_color=(.25,.28,.27,1);terrain.data.materials.append(mat)
bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=1.42,depth=.16,location=(1.25,.88,h(1.25,.88)+.08));plate=link(bpy.context.object,cs['01_Terrain']);plate.name='SummitPlateau_Stable';plate.data.materials.append(mat)
rockmat=bpy.data.materials.new('Granite_Formation_PBR');rockmat.diffuse_color=(.34,.3,.25,1)
for n in range(58):
 x=rng.uniform(-5.2,5.2);y=rng.uniform(-3.6,3.5)
 if (x/6.8)**2+(y/4.9)**2>.78:continue
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(x,y,h(x,y)-.12));r=bpy.context.object;r.name=f'GraniteFormation_{n:03d}';r.scale=(rng.uniform(.28,.84),rng.uniform(.22,.7),rng.uniform(.18,.68));r.rotation_euler=(rng.random(),rng.random(),rng.random());r.data.materials.append(rockmat);link(r,cs['02_Granite_Formations'])
curve=bpy.data.curves.new('FutureStaircaseRoute','CURVE');curve.dimensions='3D';curve.bevel_depth=.025;sp=curve.splines.new('POLY');route=[(-4.8,-3.25),(-3,-2.45),(-1.25,-1.25),(.2,-.25),(1.2,.55),(1.25,1.05)];sp.points.add(len(route)-1)
for p,(x,y) in zip(sp.points,route):p.co=(x,y,h(x,y)+.12,1)
guide=bpy.data.objects.new('FutureStaircaseRoute',curve);cs['05_Route_Guides'].objects.link(guide);guide.hide_render=True
for name,loc in [('TempleAnchor',(1.25,.88,h(1.25,.88)+.2)),('GopuramAnchor',(1.25,.88,h(1.25,.88)+.2)),('StaircaseStart',(-4.8,-3.25,h(-4.8,-3.25)+.1)),('StaircaseEnd',(1.25,1.05,h(1.25,1.05)+.1)),('MountainCentre',(0,0,1.7)),('ExplorerCameraTarget',(0,0,1.5))]:o=bpy.data.objects.new(name,None);cs['08_Anchors'].objects.link(o);o.empty_display_type='PLAIN_AXES';o.location=loc
for angle in range(0,360,45):
 d=bpy.data.cameras.new(f'Camera_{angle:03d}');cam=bpy.data.objects.new(f'Camera_{angle:03d}',d);cs['07_Cameras'].objects.link(cam);cam.location=(18*sin(math.radians(angle)),18*cos(math.radians(angle)),9.5);cam.rotation_euler=(Vector((0,0,1.4))-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=58
world=bpy.data.worlds.new('DarkTeal_World');scene.world=world;world.color=(.01,.025,.03);scene.camera=bpy.data.objects['Camera_000']
bm=bmesh.new();bm.from_mesh(me);open_edges=sum(len(e.link_faces)!=2 for e in bm.edges);zero=sum(x.calc_area()<1e-10 for x in bm.faces);vol=abs(sum(x.calc_center_median().dot(x.normal)*x.calc_area() for x in bm.faces)/3);bm.free();report={'vertices':len(me.vertices),'faces':len(me.polygons),'triangles':sum(len(x.vertices)-2 for x in me.polygons),'open_boundary_edges':open_edges,'zero_area_faces':zero,'volume_estimate':round(vol,3),'dimensions':tuple(round(x,3) for x in terrain.dimensions)};print('MOUNTAIN_V1_VALIDATION',json.dumps(report),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'Tiruchengode_Mountain_V1.blend'),compress=True)
for angle in range(0,360,45):scene.camera=bpy.data.objects[f'Camera_{angle:03d}'];scene.render.filepath=str(PRE/f'angle-{angle:03d}.png');bpy.ops.render.render(write_still=True)
print('PREVIEWS_READY',len(list(PRE.glob('*.png'))),flush=True)
