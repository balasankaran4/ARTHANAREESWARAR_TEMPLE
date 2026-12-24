import bpy,bmesh,json,math
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parents[1];pre=base/'previews'/'meshy';pre.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(base/'sources'/'Rajagopuram_Meshy_Master.blend'))
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH'); bpy.context.view_layer.objects.active=mesh;mesh.select_set(True)
bm=bmesh.new();bm.from_mesh(mesh.data);boundary=sum(e.is_boundary for e in bm.edges);nonmanifold=sum(not e.is_manifold for e in bm.edges);zero=sum(f.calc_area()<1e-12 for f in bm.faces);bm.free()
corners=[mesh.matrix_world @ Vector(c) for c in mesh.bound_box];lo=Vector([min(v[i] for v in corners) for i in range(3)]);hi=Vector([max(v[i] for v in corners) for i in range(3)])
print('INSPECTION',json.dumps({'vertices':len(mesh.data.vertices),'triangles':sum(len(p.vertices)-2 for p in mesh.data.polygons),'boundary_edges':boundary,'nonmanifold_edges':nonmanifold,'zero_area_faces':zero,'rotation':list(mesh.rotation_euler),'bounds_min':list(lo),'bounds_max':list(hi),'uv_maps':len(mesh.data.uv_layers)}),flush=True)
# Translate all geometry together, preserving the original mesh and all islands.
shift=Vector((-(lo.x+hi.x)/2,-(lo.y+hi.y)/2,-lo.z));mesh.location+=shift;bpy.context.scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
mat=bpy.data.materials.new('Neutral sandstone inspection');mat.use_nodes=True;n=mat.node_tree.nodes;l=mat.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.48,.34,.22,1);bs.inputs['Roughness'].default_value=.88;noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=75;bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.14;bump.inputs['Distance'].default_value=.005;l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal']);mesh.data.materials.append(mat)
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Inspection world');scene.world.color=(.08,.08,.08);scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
try:
 prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.get_devices();scene.cycles.device='GPU';print('DEVICE OPTIX',flush=True)
except Exception as e:scene.cycles.device='CPU';print('DEVICE CPU',str(e),flush=True)
scene.render.resolution_x=900;scene.render.resolution_y=900;scene.render.resolution_percentage=100
def camera(name,pos,target,lens=50):
 d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=lens;return o
def light(name,pos,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler();o.hide_set(True)
light('Key',(3,-4,6),500,4);light('Fill',(-4,-1,4),300,5);light('Rim',(0,4,5),450,3)
views={'front':((0,-6,1.3),2.4),'rear':((0,6,1.3),2.4),'side':((6,0,1.3),2.4),'isometric':((4,-5,3),2.8),'entrance':((0,-5,.55),1.05),'sculpture-detail':((2,-4,1.8),.6)}
for name,(pos,scale) in views.items():
 cam=camera('Camera_'+name,pos,(0,0,.9 if name!='sculpture-detail' else 1.35),scale);cam.hide_set(True);scene.camera=cam;scene.render.filepath=str(pre/(name+'.png'))
 try:bpy.ops.render.render(write_still=True)
 except RuntimeError:
  scene.cycles.device='CPU';print('RENDER_FALLBACK CPU',flush=True);bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(base/'sources'/'Rajagopuram_Meshy_Working.blend'),compress=True)
for name,target in [('Desktop',150000),('Mobile',50000)]:
 modifier=mesh.modifiers.new(name+'_test_decimation','DECIMATE');modifier.ratio=target/947688
 evaluated=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get());em=evaluated.to_mesh();em.calc_loop_triangles();print('OPTIMIZATION',name,len(em.loop_triangles),flush=True);evaluated.to_mesh_clear()
 bpy.ops.wm.save_as_mainfile(filepath=str(base/'sources'/('Rajagopuram_Meshy_'+name+'_Test.blend')),compress=True);mesh.modifiers.remove(modifier)
