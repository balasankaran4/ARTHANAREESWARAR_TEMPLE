import bpy, json
from pathlib import Path
from mathutils import Vector

base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base/'imports/meshy/Rajagopuram_Meshy_V1.glb'))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
vertices=sum(len(o.data.vertices) for o in meshes)
triangles=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
print('MESHY_INSPECTION',json.dumps({'vertices':vertices,'triangles':triangles,'meshes':len(meshes),'materials':len(bpy.data.materials),'objects':[{'name':o.name,'vertices':len(o.data.vertices),'uv_maps':[u.name for u in o.data.uv_layers],'dimensions':list(o.dimensions)} for o in meshes]}),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(base/'sources/Rajagopuram_Meshy_Master.blend'),compress=True)
