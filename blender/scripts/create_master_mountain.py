import bpy, bmesh, math, random, json, struct, zlib, shutil
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi,sqrt

BASE=Path(__file__).resolve().parents[1]
PRE=BASE/'previews'; OUT=BASE/'exports'; SRC=BASE/'sources'
for p in (PRE,OUT,SRC): p.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'; scene.unit_settings.scale_length=1
rng=random.Random(2407)
root=bpy.data.collections.new('TempleMountainRoot');scene.collection.children.link(root)
cols={}
for n in ['Terrain','SummitPlateau','RockFormations','RouteGuides','TempleAnchors','FutureVegetation','PreviewLighting','PreviewCameras']:
 c=bpy.data.collections.new(n);root.children.link(c);cols[n]=c
def obj(name,collection,mesh=None):
 o=bpy.data.objects.new(name,mesh);collection.objects.link(o);return o
# deterministic irregular ridge
NX,NY=72,56; W,D=12.0,9.0
def height(x,y):
 r=sqrt((x/6.0)**2+(y/4.5)**2); q=max(0,1-r)
 n=.35*sin(x*1.7+y*.75)+.18*sin(x*3.9-y*2.3)+.09*sin(x*8.1+y*5.2)
 ridge=.22*sin(y*2.1+x*.45)+.14*sin(y*4.8-x*1.2)
 h=max(0,q)**.72*4.6 + n*q*.55 + ridge*q*.28
 if x>2.5 and y>1.0: h+=.32*q
 return max(.05,h)
verts=[];faces=[]
for j in range(NY+1):
 y=-D/2+D*j/NY
 for i in range(NX+1):
  x=-W/2+W*i/NX; verts.append((x,y,height(x,y)))
for j in range(NY):
 for i in range(NX):
  a=j*(NX+1)+i;b=a+1;c=a+NX+2;d=a+NX+1
  faces.append((a,b,c,d))
# perimeter bottom ring and cap
per=[]
for i in range(NX+1):per.append(i)
for j in range(1,NY+1):per.append(j*(NX+1)+NX)
for i in range(NX-1,-1,-1):per.append(NY*(NX+1)+i)
for j in range(NY-1,0,-1):per.append(j*(NX+1))
bot=[]
for v in per: bot.append(len(verts));x,y,_=verts[v];verts.append((x,y,-.35))
for a,b in zip(per,per[1:]+per[:1]):
 ia=bot[per.index(a)];ib=bot[per.index(b)];faces.append((a,b,ib,ia))
faces.append(tuple(reversed(bot)))
me=bpy.data.meshes.new('WatertightTerrain');me.from_pydata(verts,[],faces);me.update()
terrain=obj('MountainTerrain',cols['Terrain'],me)
mat=bpy.data.materials.new('Granite PBR');mat.diffuse_color=(.24,.27,.25,1);mat.use_nodes=True
bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.24,.28,.27,1);bs.inputs['Roughness'].default_value=.88
terrain.data.materials.append(mat)
# summit plateau
bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=1.25,depth=.18,location=(1.35,.85,height(1.35,.85)+.08))
plate=bpy.context.object;plate.name='SummitPlateau';plate.data.materials.append(mat)
for c in list(plate.users_collection):c.objects.unlink(plate)
cols['SummitPlateau'].objects.link(plate)
# rocks embedded by sampled terrain
rockmat=bpy.data.materials.new('Warm Granite');rockmat.diffuse_color=(.31,.28,.23,1);rockmat.use_nodes=True
rbs=rockmat.node_tree.nodes.get('Principled BSDF');rbs.inputs['Base Color'].default_value=(.31,.29,.26,1);rbs.inputs['Roughness'].default_value=.93
for k in range(42):
 x=rng.uniform(-4.7,4.7);y=rng.uniform(-3.3,3.3)
 if (x/6)**2+(y/4.5)**2>.78:continue
 z=height(x,y)-.12
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(x,y,z))
 r=bpy.context.object;r.name=f'GraniteRock_{k:02d}';r.scale=(rng.uniform(.25,.7),rng.uniform(.2,.55),rng.uniform(.18,.6));r.rotation_euler=(rng.random(),rng.random(),rng.random());r.data.materials.append(rockmat)
 for c in list(r.users_collection):c.objects.unlink(r)
 cols['RockFormations'].objects.link(r)
# route guide sampled against terrain
curve=bpy.data.curves.new('TerrainFollowingRoute','CURVE');curve.dimensions='3D';curve.bevel_depth=.018;curve.bevel_resolution=2
sp=curve.splines.new('POLY');pts=[(-4,-3.2),(-2,-2.1),(-.8,-1),(1,-.2),(1.5,.8),(1.35,1.35)]
sp.points.add(len(pts)-1)
for p,(x,y) in zip(sp.points,pts):p.co=(x,y,height(x,y)+.08,1)
route=obj('StaircaseRouteGuide',cols['RouteGuides'],curve);curve.materials.append(rockmat)
# anchors
for name,loc in [('TempleAnchor',(1.35,.85,height(1.35,.85)+.2)),('GopuramAnchor',(1.35,.85,height(1.35,.85)+.2)),('StaircaseStart',(-4,-3.2,height(-4,-3.2)+.1)),('StaircaseEnd',(1.35,1.35,height(1.35,1.35)+.1)),('ExplorerCameraTarget',(0,0,1.4))]:
 o=obj(name,cols['TempleAnchors']);o.empty_display_type='PLAIN_AXES';o.location=loc
# lighting and cameras outside export selection
world=bpy.data.worlds.new('PreviewWorld');scene.world=world;world.color=(.015,.03,.035)
for angle in range(0,360,45):
 data=bpy.data.cameras.new(f'Preview{angle:03d}');cam=bpy.data.objects.new(f'Preview{angle:03d}',data);cols['PreviewCameras'].objects.link(cam);cam.location=(11*sin(math.radians(angle)),11*cos(math.radians(angle)),6);cam.rotation_euler=(Vector((0,0,1.4))-cam.location).to_track_quat('-Z','Y').to_euler();data.lens=52
scene.camera=bpy.data.objects['Preview000'];scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=700;scene.render.resolution_y=520;scene.render.resolution_percentage=100
scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL'
# export only asset collections
bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'TempleMountain_Master.blend'),compress=True)
for angle in range(0,360,45):
 scene.camera=bpy.data.objects[f'Preview{angle:03d}'];scene.render.filepath=str(PRE/f'mountain-{angle:03d}.png');bpy.ops.render.render(write_still=True)
scene.camera=bpy.data.objects['Preview000'];scene.render.filepath=str(PRE/'mountain-top.png');bpy.ops.render.render(write_still=True)
for c in cols['PreviewLighting'].objects: c.select_set(False)
bpy.ops.object.select_all(action='DESELECT')
for n in ['MountainTerrain','SummitPlateau','StaircaseRouteGuide']+[f'GraniteRock_{k:02d}' for k in range(42)]:
 o=bpy.data.objects.get(n)
 if o:o.select_set(True)
bpy.context.view_layer.objects.active=terrain
out=OUT/'mountain.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_cameras=False,export_lights=False)
shutil.copy2(out,BASE.parent/'public'/'models'/out.name)
# validation
bm=bmesh.new();bm.from_mesh(me);open_edges=sum(1 for e in bm.edges if len(e.link_faces)!=2);zero=sum(1 for f in bm.faces if f.calc_area()<1e-10);bm.free()
print('MOUNTAIN_VALIDATION',json.dumps({'vertices':len(me.vertices),'faces':len(me.polygons),'open_boundary_edges':open_edges,'zero_area_faces':zero,'glb_bytes':out.stat().st_size,'dimensions':tuple(round(v,3) for v in terrain.dimensions)},default=str),flush=True)
