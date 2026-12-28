"""Blender 5.3 • run with -b --factory-startup --python blender/scripts/create_olachuvadi.py"""
import bpy, bmesh, random, math, json, struct, shutil, sys
from mathutils import Vector
from math import sin, cos, pi, exp, sqrt
from pathlib import Path
import numpy as np

BASE = Path(__file__).resolve().parents[1]
ART = BASE/'textures'/'olachuvadi'
PRE = BASE/'previews'
for folder in (ART, PRE, BASE/'exports', BASE/'sources'):
    folder.mkdir(exist_ok=True, parents=True)
rng = random.Random(806)
noise = np.random.default_rng(806)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
bpy.context.preferences.filepaths.save_version = 0

def collection(name, parent=scene.collection):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c

root = collection('OlachuvadiRoot')
leaves = collection('PalmLeaves', root)
ropes = collection('BindingRopes', root)
detail = collection('DecorativeDetails', root)
lighting = collection('PreviewLighting')
cameras = collection('PreviewCameras')
assembly = bpy.data.objects.new('Olachuvadi', None)
assembly.empty_display_size = .015
root.objects.link(assembly)

# Bake deterministic grain fields to portable PNGs. Pixel arrays are bottom-up.
W,H = 1536,256
y,x = np.mgrid[0:H,0:W]
def field(nx,ny):
    a = noise.standard_normal((ny+1,nx+1))
    u,v = x*nx/W,y*ny/H
    i,j = u.astype(int),v.astype(int)
    f,g = u-i,v-j
    return ((1-f)*a[j,i]+f*a[j,i+1])*(1-g)+((1-f)*a[j+1,i]+f*a[j+1,i+1])*g

def write(name,rgb,color=False):
    # Encode RGB8 directly, avoiding 16-bit float PNGs and colour conversion.
    import zlib
    def chunk(tag,body):
        return struct.pack('>I',len(body))+tag+body+struct.pack('>I',zlib.crc32(tag+body))
    pixels = (np.clip(rgb,0,1)*255+.5).astype(np.uint8)
    raw = b''.join(bytes([0])+row.tobytes() for row in pixels[::-1])
    path = ART/(name+'.png')
    path.write_bytes(bytes.fromhex('89504e470d0a1a0a')+
        chunk(b'IHDR',struct.pack('>IIBBBBB',W,H,8,2,0,0,0))+
        chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
    loaded = bpy.data.images.load(str(path))
    loaded.colorspace_settings.name = 'sRGB' if color else 'Non-Color'
    loaded.pack()

    return loaded

fibre = .56*field(8,221)+.35*field(57,245)+.25*field(245,250)
fine = noise.standard_normal((H,W))
stain = field(16,5)*.093+field(43,16)*.047+field(140,75)*.034
scratches = np.maximum(0,field(42,244)-1.45)
pits = (fine>2.36)*noise.random((H,W))
edge = np.minimum(np.minimum(y,H-1-y),np.minimum(x,W-1-x))
tone = 1+stain+.168*fibre+.087*fine-.28*pits+.105*scratches-.33*np.exp(-edge/7)
# Binding contact and a pair of incised borders framing interlaced petal motifs.
tone -= .23*np.exp(-((x/W-.205)/.047)**4)
line = np.zeros_like(tone)
for d in (19,24,231,236):
    line += np.exp(-((y-d)/.95)**2)
for d in (48,207):
    for side in (-1,1):
        line += .92*np.exp(-((y-d+side*10*np.sin(x*pi/42))/1.22)**2)
    line += .95*(np.abs(np.abs((x+21)%42-21)+np.abs(y-d)-4)<1.2)
line = np.minimum(1,line)
base = np.array([195,145,89])/255
palm = write('Palm',tone[:,:,None]*base,True)
engraved = write('DecorativeSurface',(tone-.52*line)[:,:,None]*base,True)
def normals(height):
    dy,dx = np.gradient(height)
    n = np.stack([-dx,-dy,np.ones_like(dx)],axis=2)
    return n/np.linalg.norm(n,axis=2,keepdims=True)*.5+.5
normal = write('FibreNormal',normals(fibre*.21+fine*.058+.19*scratches-.18*pits))
rough = write('DryRoughness',np.repeat((.78+.07*fibre+.04*fine+.1*stain)[:,:,None],3,axis=2))
def material(name,tex,factor):
    m = bpy.data.materials.new(name)
    m.use_nodes=True
    m["tint"]=factor
    nodes, link = m.node_tree.nodes,m.node_tree.links.new
    bs=nodes.get('Principled BSDF')
    bs.inputs['Metallic'].default_value=0
    bs.inputs['Specular IOR Level'].default_value=.22
    def image(im,yy):
        n=nodes.new('ShaderNodeTexImage')
        n.image=im
        n.location=(-740,yy)
        return n.outputs[0]
    mix=nodes.new('ShaderNodeMixRGB')
    mix.location=(-360,320)
    mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=1
    mix.inputs[2].default_value=(*factor,1)
    link(image(tex,400),mix.inputs[1])
    link(mix.outputs[0],bs.inputs['Base Color'])
    sep=nodes.new('ShaderNodeSeparateColor')
    sep.location=(-360,20)
    link(image(rough,50),sep.inputs[0])
    link(sep.outputs[1],bs.inputs['Roughness'])
    nm=nodes.new('ShaderNodeNormalMap')
    nm.location=(-360,-240)
    link(image(normal,-260),nm.inputs['Color'])
    link(nm.outputs[0],bs.inputs['Normal'])
    return m

mats = [material('Natural palm',palm,(.8,.69,.57)),
        material('Aged palm',palm,(.53,.42,.36)),
        material('Dark edges',palm,(.44,.36,.3)),
        material('DecorativeSurface',engraved,(1,.96,.91)),
        material('Jute honey',palm,(.5,.57,.65)),
        material('Jute umber',palm,(.24,.23,.26)),
        material('Jute flax',palm,(.79,.89,1))]

class Mesh:
    def __init__(self):
        self.v,self.f,self.mi,self.uv=[],[],[],[]
    def face(self,ids,mat,uv):
        self.f.append(ids)
        self.mi.append(mat)
        self.uv.extend(uv)
    def finish(self,name,col):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        slots=sorted(set(self.mi))
        for k in slots: mesh.materials.append(mats[k])
        mesh.polygons.foreach_set('material_index',[slots.index(i) for i in self.mi])
        mesh.polygons.foreach_set('use_smooth',[True]*len(self.f))
        uv=mesh.uv_layers.new(name='FibreUV')
        uv.data.foreach_set('uv',np.array(self.uv,dtype=np.float32).ravel())
        mesh.update()
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        obj=bpy.data.objects.new(name,mesh)
        obj.parent=assembly
        col.objects.link(obj)
        return obj

# Cross-section rings include fine edge chamfers. All layers share the same
# principal warp so small variations cannot accumulate into divergent sheets.
bind=-.124
stack=Mesh()
for layer in range(40):
    objmesh=stack if layer<37 else Mesh()
    half=.21+rng.uniform(-.0028,.0028)
    offset=rng.uniform(-.0018,.0018)
    drift=rng.uniform(-.001,.001)
    wide=.0275+rng.uniform(-.0007,.0007)
    tilt=rng.uniform(-.0022,.0022)
    phase=rng.random()*6.28
    thickness=rng.uniform(.000252,.000284)
    mat=3 if layer==39 else rng.choice([0,0,1])
    first=len(objmesh.v)
    stations=[-1,-.998,-.993]+[i/11 for i in range(-10,11)]+[.963,.993,.998,1]
    for i,u in enumerate(stations):
        xx=half*u+offset if abs(u)>.99 else .21*u
        free=min(1,abs(xx-bind)/.065)
        pressure=1-.054*exp(-((xx-bind)/.028)**2)
        width=wide-.00035*(1-free)+rng.uniform(-.00056,.00056)-max(0,abs(u)-.993)**2*62
        yy=free*(drift+tilt*u)+.00053*sin(30*xx)
        h=thickness*pressure
        # Clockwise in the YZ section when seen down the long axis.
        ring=[(-1,-.52),(-.992,-1),(0,-1),(.992,-1),(1,-.52),
              (1,.52),(.992,1),(0,1),(-.992,1),(-1,.52)]
        for j,(v,w) in enumerate(ring):
            Y=yy+width*v
            z=(layer-19.5)*.000701*pressure
            z+=.00066*sin(21*(xx-bind))+.00028*sin(45*(xx-bind))
            z+=.00020*(Y/.0275)**2+.00031*u*(Y/.0275)+.000014*sin(50*xx+phase+v)
            z+=max(0,abs(xx)-.155)**2*(.29+.07*Y/.0275)*(.75+layer/80)
            z+=free*.000052*sin(layer*.51+u*4+v)
            objmesh.v.append((xx,Y,z+w*h))
        if not i: continue
        n=first+i*10
        for j in range(10):
            k=(j+1)%10
            ids=(n-10+j,n-10+k,n+k,n+j)
            side=j in (4,9)
            material_id=2 if side else mat if j in (6,7) else 1 if j in (1,2) else 0
            def uv(ii,jj):
                return ((stations[ii]+1)/2,.5+.495*ring[jj][0])
            coords=[uv(i-1,j),uv(i-1,k),uv(i,k),uv(i,j)]
            if side: coords=[(a,.035 if b in (0,3) else .075) for b,(a,_) in enumerate(coords)]
            objmesh.face(ids,material_id,coords)
    for n in (first,n):
        objmesh.face(tuple(range(n,n+10)),2,[(.5+v*.45,.5+w*.45) for v,w in ring])
    from mathutils.bvhtree import BVHTree
    last=(len(stations)-1)*10+2
    tree=BVHTree.FromPolygons(objmesh.v,objmesh.f[-last:])
    if layer:
        assert not tree.overlap(previous), f'Contact at leaf {layer}'
    previous=tree
    if layer>=37:
        obj=objmesh.finish('TopLeaf%02d'%(40-layer),detail if layer==39 else leaves)
        obj.shape_key_add(name='Basis')
        lift=obj.shape_key_add(name='FreeEndLift')
        lift.value=0
        for pt in lift.data:
            t=max(0,(pt.co.x-bind-.025)/.31)
            pt.co.z+=(layer-36)*.0038*t*t*(1+pt.co.y*2)
        if layer==39: obj['replaceable_material']='DecorativeSurface'
stack.finish('ManuscriptBase',leaves)

# Sample a rounded rectangular cord centreline at constant arc length.
rope=Mesh()
def perimeter(t):
    a,b,r=.02968,.01546,.00264
    L=4*(a+b-2*r)+2*pi*r
    s=(t%1)*L
    for i in range(4):
        q=i*pi/2
        Y,Z=[(a,-b+r),(a-r,b),(-a,b-r),(-a+r,-b)][i]
        d=2*((b if i%2==0 else a)-r)
        if s<d: return Y-s*sin(q),Z+s*cos(q),q
        s-=d
        if s<pi*r/2:
            p=q+s/r
            return Y-d*sin(q)+r*(cos(p)-cos(q)), Z+d*cos(q)+r*(sin(p)-sin(q)),p
        s-=pi*r/2

def tube(points,radius,mat,sides=6,closed=False):
    start=len(rope.v)
    last=len(points)-1
    side=Vector((1,0,0))
    for i,p in enumerate(points):
        tangent=(points[min(i+1,last)]-points[max(i-1,0)]).normalized()
        if abs(side.dot(tangent))>.995: side=Vector((0,0,1))
        side=(side-tangent*side.dot(tangent)).normalized()
        bit=tangent.cross(side)
        rad=radius*(1+.074*sin(i*.93)+.034*sin(i*2.8))
        if not closed: rad*=min(1,.15+(last-i)*.28)
        for j in range(sides):
            a=2*pi*j/sides
            rope.v.append(p+rad*(cos(a)*side+sin(a)*bit))
        if not i: continue
        base=start+i*sides
        for j in range(sides):
            k=(j+1)%sides
            u,v=i/last,j/sides
            rope.face((base-sides+j,base-sides+k,base+k,base+j),mat,
                      [(u-1/last,v),(u-1/last,v+1/sides),(u,v+1/sides),(u,v)])

for wrap in range(5):
    for strand in range(3):
        path=[]
        for i in range(117):
            t=i/116
            Y,Z,q=perimeter(t)
            a=t*2*pi*14+strand*2*pi/3+wrap*.85+.15*sin(38*pi*t)
            X=bind+(wrap-2)*.00485+Y*.17+.00072*sin(t*4*pi+wrap)
            X+=.00119*cos(a)
            Z+=.00066*sin(21*(X-bind))+.00028*sin(45*(X-bind))
            path.append(Vector((X,Y+.00119*sin(a)*cos(q),Z+.00119*sin(a)*sin(q))))
        tube(path,.00114,[4,5,4 if wrap%2 else 6][strand],5,True)
        for hair in range(8):
            i=rng.randrange(108)
            direction=Vector([rng.uniform(-1,1) for _ in range(3)]).normalized()
            tube([path[i+j]+direction*(.00112+.00175*sin(j*pi/7)) for j in range(8)],.000095,6,3)

# A tucked loop across the upper wraps and a fraying tail.
def knot(t):
    a=t*2*pi
    return Vector((bind+.010*cos(a),.012+.006*sin(2*a),.0184+.00165*sin(a)))
def tail(t):
    return Vector((bind+.01-.055*t,.012+.012*sin(t*4)+.023*t,.0184-.0029*t+.00145*sin(2*pi*t)))
for fn in (knot,tail):
    for j in range(3):
        path=[]
        for i in range(61):
            t=i/60
            tang=(fn(t+.001)-fn(t-.001)).normalized()
            u=tang.cross(Vector((0,0,1))).normalized()
            a=2*pi*(6*t+j/3)
            path.append(fn(t)+.0011*(u*cos(a)+tang.cross(u)*sin(a)))
        tube(path,.00106,[5,4,6][j],6)
        if fn==tail:
            for k in range(4):
                d=Vector((-.009,rng.uniform(-.004,.004),rng.uniform(-.002,.004)))
                tube([path[-2]+d*j/7+Vector((0,.00054*sin(j),0)) for j in range(8)],.00017,4,3)
rope.finish('BindingRope',ropes)

# Only asset collections enter the GLB.
for o in root.all_objects: o.select_set(True)
bpy.context.view_layer.objects.active=assembly
out=BASE/'exports'/'olachuvadi.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,
    export_yup=True,export_cameras=False,export_lights=False,export_animations=False,
    export_morph=True,export_morph_normal=False,export_image_format='AUTO')
data=out.read_bytes()
doc=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
# Blender does not always serialize MixRGB factors. Explicitly preserve
# authored linear multipliers and the rest pose. Reuse texture handles.
for record in doc['materials']:
    record['pbrMetallicRoughness']['baseColorFactor']=[min(1,float(v)) for v in bpy.data.materials[record['name']]['tint']]+[1]
for mesh in doc['meshes']:
    if mesh.get('weights'): mesh['weights']=[0]
for n in doc['nodes']:
    if n.get('weights'): n['weights']=[0]
for record in doc['materials']:
    pbr=record['pbrMetallicRoughness']
    for item in (record['normalTexture'],pbr['baseColorTexture'],pbr['metallicRoughnessTexture']):
        index=item['index']
        item['index']=next(i for i,t in enumerate(doc['textures']) if t['source']==doc['textures'][index]['source'])
used=sorted({i['index'] for m in doc['materials'] for i in (m['normalTexture'],m['pbrMetallicRoughness']['baseColorTexture'],m['pbrMetallicRoughness']['metallicRoughnessTexture'])})
for m in doc['materials']:
    for item in (m['normalTexture'],m['pbrMetallicRoughness']['baseColorTexture'],m['pbrMetallicRoughness']['metallicRoughnessTexture']):
        item['index']=used.index(item['index'])
doc['textures']=[doc['textures'][i] for i in used]
binary=data[20+struct.unpack_from('<I',data,12)[0]:]
text=json.dumps(doc,separators=(',',':')).encode()
text+=b' '*(-len(text)%4)
out.write_bytes(struct.pack('<4sIII4s',b'glTF',2,20+len(text)+len(binary),len(text),b'JSON')+text+binary)
tri=sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives'])
print('ASSET',tri,'triangles',out.stat().st_size,'bytes',len(doc['materials']),'materials',len(doc['images']),'images',flush=True)
assert not doc.get('cameras') and len(doc['meshes'])==5
shutil.copyfile(out,BASE.parent/'public'/'models'/out.name)

scene.world=bpy.data.worlds.new('Teal studio')
scene.world.color=(.065,.083,.1)
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=10
scene.cycles.max_bounces=3
scene.cycles.use_denoising=True
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
def aim(obj,location,target):
    obj.location=location
    obj.rotation_euler=(Vector(target)-Vector(location)).to_track_quat('-Z','Y').to_euler()

def light(name,xyz,watts,size,color):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=watts
    data.color=color
    data.size=size
    obj=bpy.data.objects.new(name,data)
    lighting.objects.link(obj)
    aim(obj,xyz,(0,0,0))
light('Amber key',(-.18,-.24,.37),3.4,.23,(1,.8,.58))
light('Blue fill',(.28,-.21,.18),3.2,.28,(.62,.81,1))
light('Sunset rim',(.02,.22,.17),3.4,.25,(1,.61,.29))
bpy.ops.mesh.primitive_plane_add(size=50,location=(0,0,-.0183))
floor=bpy.context.object
# The rope is thicker than the palm bundle. Support the free end with
# a slight incline in the studio ground, leaving the exported mesh untouched.
floor.rotation_euler.y=-.0105
floor.location.z=-.0169
floor.name='Teal infinity'
for c in list(floor.users_collection): c.objects.unlink(floor)
lighting.objects.link(floor)
m=bpy.data.materials.new('Studio teal')
m.use_nodes=True
m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.002,.018,.022,1)
m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=1
m.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.06
floor.data.materials.append(m)
views=[
 ('front',(.26,-.7,.35),(0,0,0),.467,1440,640),
 ('rope',(-.16,-.19,.135),(bind,0,0),.105,1080,800),
 ('top',(0,0,.6),(0,0,0),.464,1440,470),
 ('side',(0,-.6,.018),(0,0,0),.455,1536,400),
 ('homepage',(0,-.7,.365),(0,0,0),.437,1536,510)]
for name,pos,target,width,w,h in views:
    camera=bpy.data.cameras.new(name)
    camera.type='ORTHO'
    camera.ortho_scale=width
    camera.clip_start=.001
    cam=bpy.data.objects.new(name,camera)
    cameras.objects.link(cam)
    aim(cam,pos,target)
    if name=='homepage': cam.rotation_euler.rotate_axis('Z',.092)
scene.camera=cameras.objects['front']
scene.render.resolution_x,scene.render.resolution_y=1440,640
bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'sources'/'olachuvadi.blend'),compress=True)
for name,_,_,_,w,h in views:
    scene.camera=cameras.objects[name]
    scene.render.resolution_x,scene.render.resolution_y=w,h
    scene.render.filepath=str(PRE/('olachuvadi-'+name+'.png'))
    bpy.ops.render.render(write_still=True)
