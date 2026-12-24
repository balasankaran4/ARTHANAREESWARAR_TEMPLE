"""Blender background stages -- master, desktop, mobile, previews, verify-desktop, verify-mobile."""
import bpy, numpy as np, sys, json, time, math, hashlib
from pathlib import Path
from mathutils import Vector
B=Path(__file__).resolve().parents[1]
D=B/'previews/final'; C=B/'sources/checkpoints-v5'; E=B.parent/'public/models/temple'
for d in [D,C,E]:d.mkdir(exist_ok=True,parents=True)
master=B/'sources/TempleAssembly_Final_V5.blend'
mode=sys.argv[sys.argv.index('--')+1]
def openfile(path):
    global s,gate,t,groups
    bpy.ops.wm.open_mainfile(filepath=str(path))
    s=bpy.context.scene
    groups=bpy.data.collections
    gate=s.objects['mesh_node'];t=groups['ExistingMountain'].objects[0]
    bpy.context.preferences.filepaths.save_version=0
def save(path):
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
def coords(m):
    a=np.empty(3*len(m.vertices),'f');m.vertices.foreach_get('co',a)
    return a.reshape(-1,3)
def gpu():
    s.render.engine='CYCLES';s.cycles.device='CPU'
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='OPTIX';prefs.get_devices()
    for d in prefs.devices:
        d.use=d.type=='OPTIX'
        if d.use:s.cycles.device='GPU'
def profile():
    v=coords(gate.data);print(gate.matrix_world,v.min(0),v.max(0))
    z=(v[:,2]-v[:,2].min())/np.ptp(v[:,2])
    print([round(float(np.percentile(abs(v[(z>=i/50)&(z<(i+1)/50),0]),98)),3) for i in range(50)])
    print([(o.name,o.matrix_world.translation[:],o.dimensions[:]) for o in groups['ExistingCompound'].objects if 'wall' in o.name])
    print([(o.name,len(o.data.polygons),o.scale[:]) for o in [groups[c].objects[0] for c in ['Trees','Bushes','Grass','NaturalRockDetails']]])
if mode=='profile':
    openfile(B/'sources/TempleAssembly_Meshy_V4.blend');profile()
def mat(name,color,rough=.76,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
    p=m.node_tree.nodes['Principled BSDF']
    for k,v in [('Base Color',m.diffuse_color),('Roughness',rough),('Metallic',metal)]:p.inputs[k].default_value=v
    return m
def assign(o,mats,ids=None):
    m=o.data;m.materials.clear()
    for a in mats:m.materials.append(a)
    if ids is not None:m.polygons.foreach_set('material_index',np.asarray(ids,'i'))
def gatepaint():
    m=gate.data
    pts=np.empty(3*len(m.polygons),'f');m.polygons.foreach_get('center',pts)
    x,y,z=pts.reshape(-1,3).T
    z=z/coords(m)[:,2].max()
    r=np.maximum(abs(x),abs(y));w=np.minimum(abs(x),abs(y))
    palette=[('Granite plinth',(.325,.227,.144)),('Dressed stone pilasters',(.54,.366,.197)),
     ('Oxide moulding',(.49,.115,.066)),('Ochre relief',(.72,.414,.123)),('Turquoise lime stucco',(.075,.362,.366)),
     ('Recessed blue',(.029,.085,.121)),('Coral crest',(.51,.159,.106)),('Finial brass',(.79,.477,.126)),
     ('Chalk trim',(.79,.69,.506)),('Malachite frieze',(.081,.237,.151)),('Dusty blue relief',(.145,.276,.377))]
    mats=[mat(a,b,.34 if i==7 else .73,.68 if i==7 else 0) for i,(a,b) in enumerate(palette)]
    # Coherent architectural masks based on taper, exposed depth and bays.
    shell=.622-.345*z
    u=w/shell
    depth=r-shell
    ids=np.where((u<.21)|(abs(u-.63)<.095),4,10)
    ids=np.where(depth<-.067,5,ids)
    ids=np.where((depth>-.029)&(abs(u-.44)<.145),3,ids)
    ids=np.where((depth>-.045)&(u>.74),9,ids)
    for h in [.245,.361,.461,.56,.663,.748,.825]:
        ids=np.where((z>h-.029)&(z<h-.012),2,ids)
        ids=np.where((z>h-.012)&(z<h+.002),8,ids)
        ids=np.where((z>h+.002)&(z<h+.013),3,ids)
    ids=np.where(z<.216,np.where((w>.112)&(w<.38)&(z>.036),1,0),ids)
    ids=np.where((z>.216)&(r>.59),1,ids)
    ids=np.where(z>.84,6,ids)
    ids=np.where((z>.86)&(z<.939)&(u<.48),4,ids)
    ids=np.where((z>.926)&(z<.946),8,ids)
    ids=np.where(z>.948,7,ids)
    assign(gate,mats,ids)
    print('paint masks',np.bincount(ids),flush=True)
def decorate():
    gatepaint()
    # Preserve the old overlapping mock-up strips in master only.
    for o in list(groups['ExistingCompound'].objects):
        if 'red stripe' in o.name:o.hide_render=True;o.hide_set(True)
    lime=mat('Lime render',(.82,.755,.59))
    oxide=mat('Iron red',(.43,.046,.028))
    coping=mat('Coping',(.334,.289,.226))
    stone=mat('Weathered foundation',(.32,.249,.18))
    paving=mat('Court flagstones',(.548,.432,.296))
    for o in list(groups['ExistingCompound'].objects):
        if o.type!='MESH' or o.hide_render:continue
        if 'wall' in o.name:
            assign(o,[lime])
            axis=int(o.dimensions.y>o.dimensions.x)
            side=1 if (o.location.x>-1.1 if axis else o.location.y>.1) else -1
            if axis:side=1 if o.matrix_world.translation.x>-1.1 else -1
            else:side=1 if o.matrix_world.translation.y>.1 else -1
            n=round(o.dimensions[axis]/.44)
            for j in range(n+1):
                a=o.copy();a.data=o.data.copy();groups['ExistingCompound'].objects.link(a)
                a.name='Exterior pigment' if j<n else 'Coping'
                if j<n:
                    a.location[axis]+=((j+.5)/n-.5)*o.dimensions[axis]
                    a.location[1-axis]+=side*(o.dimensions[1-axis]*.5+.001)
                    a.scale[axis]=.22/o.dimensions[axis];a.scale[1-axis]=.003/o.dimensions[1-axis]
                    assign(a,[oxide])
                else:
                    a.location.z+=.344;a.scale.z=.041/.65;a.scale[1-axis]=1.13
                    assign(a,[coping])
        else:assign(o,[stone,paving],[int(f.normal.z>.9) for f in o.data.polygons])
    riser=mat('Shadow stone',(.247,.184,.126))
    for c in ['StoneStaircase','RestingLandings']:
        for o in groups[c].objects:
            o.data.materials.append(riser)
            for f in o.data.polygons:f.material_index=int(f.normal.z<.8)
    for i,col in enumerate([(.023,.068,.022),(.081,.153,.033),(.177,.266,.058),(.301,.365,.085),(.284,.173,.047),(.082,.173,.057)]):
        m=bpy.data.materials['Canopy '+str(i)];m.diffuse_color=(*col,1)
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=m.diffuse_color
    groups['CinematicPathLighting'].name='PathwayGlow'
    for i,o in enumerate(groups['PathwayGlow'].objects):o.name='PathwayGlow_edge_'+str(i)
    save(C/'paint.blend')
    # Retain V4 mineral, fissure and weathering network with warm, muted stops.
    for n in t.data.materials[0].node_tree.nodes:
        if n.type=='VALTORGB' and len(n.color_ramp.elements)==4:
            for a,c in zip(n.color_ramp.elements,[(.073,.092,.041),(.136,.103,.074),(.295,.234,.18),(.47,.409,.349)]):a.color=(*c,1)
    s['finish']='Illustrative zones. Upper relief, crest and metal are interpretive. Existing geometry retained.'
    save(master)
if mode=='master':
    openfile(B/'sources/TempleAssembly_Meshy_V4.blend');decorate()
def select(o):
    bpy.ops.object.select_all(action='DESELECT');o.hide_set(False);o.select_set(True);bpy.context.view_layer.objects.active=o
def simplify(o,count):
    select(o)
    mod=o.modifiers.new('LOD','DECIMATE');mod.ratio=min(1,count/len(o.data.loop_triangles));mod.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    print(o.name,len(o.data.loop_triangles),flush=True)
def unwrap(o):
    select(o)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.33,island_margin=.0006,area_weight=.2,correct_aspect=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    print('uv done',flush=True)
mobile='mobile' in mode
size=1024 if mobile else 2048
def prepare():
    openfile(master)
    low=gate.copy();low.data=gate.data.copy();s.collection.objects.link(low);low.name='LowGate'
    assign(low,[mat('Baked relief',(.5,.4,.3))])
    simplify(low,41500 if mobile else 116000)
    for f in low.data.polygons:f.use_smooth=True
    unwrap(low)
    save(C/(mode+'-uv.blend'))
if mode in ['uv-desktop','uv-mobile']:prepare()
def bake(o,tag,source=None):
    gpu();s.cycles.samples=3
    select(o)
    if source:source.select_set(True)
    m=o.data.materials[0];nt=m.node_tree
    tex=nt.nodes.new('ShaderNodeTexImage');nt.nodes.active=tex
    images={}
    for role in ['DIFFUSE','NORMAL','ROUGHNESS','AO']:
        print('baking',tag,role,flush=True)
        img=bpy.data.images.new(tag+role,size,size,alpha=False)
        if role!='DIFFUSE':img.colorspace_settings.name='Non-Color'
        tex.image=img
        s.cycles.samples=5 if role=='AO' else 1
        kw={'pass_filter':{'COLOR'}} if role=='DIFFUSE' else {}
        bpy.ops.object.bake(type=role,use_selected_to_active=bool(source),cage_extrusion=.014,max_ray_distance=.036,margin=4,margin_type='EXTEND',**kw)
        images[role]=img
    nt.nodes.remove(tex)
    def pixels(img):
        a=np.empty(size*size*4,'f');img.pixels.foreach_get(a);return a.reshape(-1,4)
    orm=images['ROUGHNESS'];v=pixels(orm);rough=v[:,0].copy()
    v[:,0]=.34+.66*pixels(images['AO'])[:,0]
    v[:,1]=np.where(rough<.08,.78,rough)
    v[:,2]=np.where((rough>.21)&(rough<.49),.64,0) if source else 0
    orm.pixels.foreach_set(v.ravel());orm.update();orm.name=tag+' ORM'
    for im in [images['DIFFUSE'],images['NORMAL'],orm]:
        im.filepath_raw=str(C/(mode+'-'+im.name+'.png'));im.file_format='PNG';im.save();im.pack()
    a=mat(tag+' atlas',(.4,.3,.2));assign(o,[a])
    nt=a.node_tree;p=nt.nodes['Principled BSDF']
    def image(im,y):
        node=nt.nodes.new('ShaderNodeTexImage');node.image=im;node.location=(-730,y);return node.outputs[0]
    nt.links.new(image(images['DIFFUSE'],560),p.inputs['Base Color'])
    normal=nt.nodes.new('ShaderNodeNormalMap');normal.location=(-300,-320)
    nt.links.new(image(images['NORMAL'],-310),normal.inputs['Color'])
    nt.links.new(normal.outputs[0],p.inputs['Normal'])
    sep=nt.nodes.new('ShaderNodeSeparateColor');sep.location=(-360,170)
    nt.links.new(image(orm,130),sep.inputs[0])
    nt.links.new(sep.outputs[1],p.inputs['Roughness']);nt.links.new(sep.outputs[2],p.inputs['Metallic'])
    group=bpy.data.node_groups.get('glTF Material Output')
    if not group:
        group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
        group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
    ao=nt.nodes.new('ShaderNodeGroup');ao.node_tree=group;ao.location=(-100,380)
    nt.links.new(sep.outputs[0],ao.inputs[0])
def bakeall():
    suffix=mode.split('-')[-1]
    openfile(C/('uv-'+suffix+'-uv.blend'))
    low=s.objects['LowGate']
    bake(low,'Rajagopuram',gate)
    save(C/('relief-'+suffix+'.blend'))
    # Partition matching upper and lower V3 triangulations into distinct UV charts.
    m=t.data;uv=m.uv_layers.new(name='Contour')
    ids=np.empty(len(m.loops),'i');m.loops.foreach_get('vertex_index',ids)
    xy=coords(m)[ids,:2];xy=(xy-xy.min(0))/np.ptp(xy,axis=0)
    xy=xy*[.961,.986]+[.006,.007]
    xy[len(xy)//2:,0]=.973+.022*xy[len(xy)//2:,0]
    uv.data.foreach_set('uv',xy.astype('f').ravel())
    # Isolate shared rock material before baking.
    t.data.materials[0]=t.data.materials[0].copy()
    bake(t,'Granite')
    save(C/('baked-'+suffix+'.blend'))
if mode.startswith('bake-'):bakeall()
hero=((.45,-1,.77),(-.28,-2.6,2.02),19.6)
close=((.32,-1,.24),(-1.1,-1.43,5.77),3.97)
def render(views):
    gpu();s.cycles.samples=16;s.cycles.use_denoising=True
    s.render.resolution_x=2080 if mode=='comparison' else 1120;s.render.resolution_y=896;s.render.resolution_percentage=100
    if not s.camera:
        cam=bpy.data.objects.new('Compare',bpy.data.cameras.new('Compare'));s.collection.objects.link(cam);s.camera=cam
        for name in ['Western key','Sky bounce']:
            o=bpy.data.objects.new(name,bpy.data.lights.new(name,'SUN'));s.collection.objects.link(o);o.data.angle=.18
        with bpy.data.libraries.load(str(master)) as (a,b):b.worlds=[a.worlds[0]]
        s.world=b.worlds[0]
    cam=s.camera;cam.data.type='ORTHO'
    for name,(di,pos,size1) in views.items():
        cam.location=Vector(pos)+Vector(di).normalized()*30
        cam.rotation_euler=(-Vector(di)).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=size1
        warm=name=='sunset'
        for key in [True,False]:
            a=s.objects['Western key' if key else 'Sky bounce']
            a.data.energy=(5.3 if key else .98)
            a.data.color=((1,.46,.19) if warm else (1,.83,.64)) if key else (.56,.73,1)
            a.rotation_euler=Vector(((1,.42,-.39) if warm else (.85,.48,-1.12)) if key else (-.74,1,-.57)).to_track_quat('-Z','Y').to_euler()
        s.render.filepath=str(D/(name+'.png'));bpy.ops.render.render(write_still=True)
if mode=='previews':
    openfile(master)
    render({'gopuram-colour':close,'isometric':hero,'staircase':((.46,-1,.77),(-1.12,-7.42,1.92),5.05),
      'daylight':((-.55,-1,.62),(-.55,-2.65,2.28),18.9),'sunset':((.7,-1,.47),(-.33,-2.77,2.53),19.3)})
def primitive(name,vs,fs,colors,shared):
    m=bpy.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update()
    color=m.color_attributes.new('Color','BYTE_COLOR','CORNER')
    rgba=np.repeat(np.array(colors,'f'),[len(a) for a in fs],axis=0)
    color.data.foreach_set('color',rgba.ravel())
    m.materials.append(shared)
    return m
def plantlod(m,kind,shared):
    vs=[];fs=[];cs=[]
    def add(vertices,faces,col):
        start=len(vs);vs.extend(vertices)
        fs.extend(tuple(start+a for a in f) for f in faces);cs.extend([col]*len(faces))
    points=coords(m);colors=[a.diffuse_color[:] for a in m.materials]
    if kind=='Grass':
        for j in range(0,65,22 if mobile else 9):
            a,b,_,_,tip=points[j*5:j*5+5]
            add([a+1.4*(a-b),b+1.4*(b-a),tip],[(0,1,2)],colors[m.polygons[2*j].material_index])
    else:
        shrub=kind=='Bushes'
        # Retain the V4 trunk centreline and sample foliage clusters per secondary branch.
        def wood(i,n):
            a=points[i:i+n];b=points[i+n:i+2*n]
            A=a.mean(0);B1=b.mean(0)
            ring=[0,n//3,2*n//3]
            add([A+(a[j]-A)*1.41 for j in ring]+[B1+(b[j]-B1)*1.41 for j in ring],
                [(0,1,4,3),(1,2,5,4),(2,0,3,5)],colors[0])
        for j in range(6):wood(j*18,9)
        i=108;count=0
        while i<len(points):
            if not shrub:wood(i,6)
            i+=12
            for j in range(3 if shrub else 5):
                if not mobile and not shrub:wood(i,5)
                i+=10
                step=(8+5*(15 if shrub else 24))*(3 if shrub else 4)
                leaf=points[i:i+step];i+=step
                count+=1
                if count%((6 if mobile else 3) if shrub else (2 if mobile else 1)):continue
                center=leaf.mean(0)
                radius=np.maximum(np.ptp(leaf,axis=0)*(.49 if mobile else .407),.083)
                ring=4 if mobile else 7
                pts=[center+[0,0,radius[2]],center-[0,0,radius[2]]]
                for a in range(ring):
                    theta=a*2*math.pi/ring+count
                    pts.append(center+radius*[math.cos(theta),math.sin(theta),.19*(-1)**a])
                faces=[]
                for a in range(ring):
                    b=a+2;d=(a+1)%ring+2
                    faces.extend([(0,b,d),(1,d,b)])
                add(pts,faces,colors[[1,2,3,2,6,2,3,4][(count+count//3)%8]])
    result=primitive(m.name+' lod',vs,fs,cs,shared)
    for f in result.polygons:f.use_smooth=kind!='Grass'
    return result
def empty(name,parent=None):
    o=bpy.data.objects.new(name,None);s.collection.objects.link(o);o.parent=parent;return o
def child(o,parent):
    mw=o.matrix_world.copy();o.parent=parent;o.matrix_world=mw;o.hide_set(False);o.hide_render=False
def combine(name,objects,root,shared):
    vs=[];faces=[];colors=[]
    for o in objects:
        m=o.data;offset=len(vs);vs.extend(o.matrix_world@a.co for a in m.vertices)
        for f in m.polygons:
            faces.append(tuple(offset+i for i in f.vertices))
            colors.append(m.materials[f.material_index].diffuse_color[:])
    o=bpy.data.objects.new(name,primitive(name,vs,faces,colors,shared));s.collection.objects.link(o);o.parent=root
    return o
def export():
    openfile(C/('baked-'+mode+'.blend'))
    root=empty('TempleRoot')
    low=s.objects['LowGate'];low.name='Rajagopuram';child(low,root)
    t.name='Mountain'
    simplify(t,19200 if mobile else 56000);child(t,root)
    shared=mat('Linear vertex pigments',(1,1,1))
    pieces=[o for o in groups['ExistingCompound'].objects if o.type=='MESH' and not o.hide_render]
    court=[o for o in pieces if o.name.startswith(('Gate footing','Illustrative precinct','Threshold'))]
    combine('CompoundWalls',[o for o in pieces if o not in court],root,shared)
    combine('Courtyard',court,root,shared)
    combine('Staircase',[o for name in ['StoneStaircase','StaircaseFoundation','PathwaySidewalls','RestingLandings'] for o in groups[name].objects],root,shared)
    glow=empty('PathwayGlow',root)
    glow['direction']='foothill to gate | ordered segment names'
    amber=mat('Guiding inset',(.53,.274,.07))
    p=amber.node_tree.nodes['Principled BSDF']
    p.inputs['Emission Color'].default_value=(1,.42,.043,1);p.inputs['Emission Strength'].default_value=.18
    paths=list(groups['PathwayGlow'].objects)
    for i in range(0,154,14):
        vs=[];fs=[]
        for o in paths:
            a=np.array([v.co[:3] for v in o.data.splines[0].points])
            for j in range(i,min(i+14,len(a)-1)):
                k=len(vs);v=a[j];w=a[j+1]
                dx,dy,dz=w-v
                u=np.array([-dy,dx,0]) if abs(dx)+abs(dy)>.00001 else np.array([1,0,0])
                u=u*.009/np.linalg.norm(u)
                vs.extend([v-u,w-u,w+u,v+u]);fs.append((k,k+1,k+2,k+3))
        m=bpy.data.meshes.new('Guide');m.from_pydata(vs,[],fs);m.materials.append(amber)
        o=bpy.data.objects.new('Route_%02d'%(i//14),m);s.collection.objects.link(o);o.parent=glow
    anchors=empty('HotspotAnchors',root)
    for name,loc in [('Gate',low.matrix_world.translation),('Start',paths[0].data.splines[0].points[0].co.xyz),
                     ('Midpoint',paths[0].data.splines[0].points[76].co.xyz),('Summit',paths[0].data.splines[0].points[-1].co.xyz)]:
        empty(name,anchors).location=loc
    rockmat=t.data.materials[0]
    for kind in ['Trees','Bushes','Grass','Rocks']:
        if kind in bpy.data.objects:bpy.data.objects[kind].name=kind+' exemplar'
        parent=empty(kind,root);cache={}
        for o in list(groups['NaturalRockDetails' if kind=='Rocks' else kind].objects):
            m=o.data
            if m not in cache:
                if kind=='Rocks':
                    o.data=m.copy();assign(o,[rockmat]);simplify(o,28 if mobile else 86)
                    unwrap(o)
                    for uv in o.data.uv_layers.active.data:
                        uv.uv=(.32+.19*uv.uv.x,.55+.2*uv.uv.y)
                    cache[m]=o.data
                else:cache[m]=plantlod(m,kind,shared)
            o.data=cache[m];child(o,parent)
    bpy.context.view_layer.update()
    select(root)
    for o in root.children_recursive:o.select_set(True)
    print('export triangles',sum(len(o.data.loop_triangles) for o in root.children_recursive if o.type=='MESH'),flush=True)
    save(C/(mode+'-scene.blend'))
    bpy.ops.export_scene.gltf(filepath=str(E/('temple-'+mode+'.glb')),export_format='GLB',use_selection=True,
       export_cameras=False,export_lights=False,export_extras=True,export_yup=True,export_gpu_instances=True,
       export_vertex_color='ACTIVE',export_draco_mesh_compression_enable=True,export_draco_position_quantization=16,
       export_draco_texcoord_quantization=14,export_draco_normal_quantization=12)
if mode in ['desktop','mobile']:export()


def validate():
    global s
    import struct
    from mathutils.bvhtree import BVHTree
    suffix=mode.split('-')[-1]
    path=E/('temple-'+suffix+'.glb')
    f=path.read_bytes();j=json.loads(f[20:20+struct.unpack_from('<I',f,12)[0]])
    nodes=j['nodes'];root=next(a for a in nodes if a['name']=='TempleRoot')
    names=[nodes[i]['name'] for i in root['children']]
    print('ROOT',names,flush=True)
    assert set(names)==set('Mountain Rajagopuram CompoundWalls Courtyard Staircase PathwayGlow Trees Bushes Grass Rocks HotspotAnchors'.split())
    assert all('bufferView' in i for i in j['images'])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    s=bpy.context.scene
    bpy.context.view_layer.update()
    objs=s.objects
    def world(o):return [o.matrix_world@v.co for v in o.data.vertices]
    def bvh(o):return BVHTree.FromPolygons(world(o),[f.vertices[:] for f in o.data.polygons])
    terrain=bvh(objs['Mountain'])
    def height(x,y):
        a=terrain.ray_cast((x,y,12),(0,0,-1))[0]
        return a.z if a is not None else -99
    meshes=[o for o in objs if o.type=='MESH']
    info=dict(file=path.name,bytes=len(f),triangles=sum(len(o.data.loop_triangles) for o in meshes),materials=len(j['materials']),
        gate_triangles=len(objs['Rajagopuram'].data.loop_triangles),textures={i.name:list(i.size) for i in bpy.data.images if i.type=='IMAGE'},
        names=names,extensions=j.get('extensionsUsed'),placements={})
    with bpy.data.libraries.load(str(master)) as (a,b):b.collections=['Trees','StoneStaircase','RestingLandings','ExistingCompound']
    trees,steps,landing,court=b.collections
    roots=[o.matrix_world.translation for o in objs['Trees'].children_recursive if o.type=='MESH']
    info['tree_shift']=max(min((o.location-r).length for r in roots) for o in trees.objects)
    info['max_tree_ground_delta']=max(abs(r.z-height(r.x,r.y)) for r in roots)
    for name in ['Trees','Grass','Bushes','Rocks']:
        info['placements'][name]=len([o for o in objs[name].children_recursive if o.type=='MESH'])
    lanes=[];check=[];obs=[];mesh=bvh(objs['Staircase'])
    dg=bpy.context.evaluated_depsgraph_get()
    for o in list(steps.objects)+list(landing.objects):
        a,b,c,d=[v.co.copy() for v in o.data.vertices[4:]]
        for u in [.05,.27,.5,.73,.95]:
            for v in [.15,.3,.5,.7,.85]:
                p=a.lerp(b,v).lerp(d.lerp(c,v),u)
                h=height(p.x,p.y)
                hit=s.ray_cast(dg,p+Vector((0,0,.006)),(0,0,1),distance=1.45)
                if hit[0]:
                    obs.append(hit[4].name)
                    if .2<=v<=.8:lanes.append(hit[4].name)
                bottom=mesh.ray_cast((p.x,p.y,-1),(0,0,1))[0]
                check.append([p.z-h,bottom.z-h if bottom else 999])
    info.update(samples=len(check),clearance=min(a for a,b in check),max_support_gap=max(0,max(b for a,b in check)),central_lane_hits=len(lanes),hits_including_post_margins={k:obs.count(k) for k in set(obs)})
    info['foundation_delta']=max(abs(height(x,y)-3.981) for x in np.linspace(-3.5,1.3,101) for y in np.linspace(-1.85,2.05,101))
    info['floating_trunks']=sum(min(a.z for a in world(o))>height(*o.matrix_world.translation.xy) for o in objs['Trees'].children_recursive if o.type=='MESH')
    print('VALIDATE',info,flush=True)
    (D/(suffix+'.json')).write_text(json.dumps(info,indent=2))
    if mode.startswith('check'):return
    render({('mobile' if mobile else 'exported-glb'):hero,suffix+'-rear':((-.64,1,.49),(-.3,-2.4,2.45),19.9),suffix+'-gate':close})
if mode.startswith(('verify-','check-')):validate()


if mode=='comparison':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    right=(-Vector(hero[0])).to_track_quat('-Z','Y')@Vector((1,0,0))
    for k,version in enumerate(['desktop','mobile']):
        bpy.ops.import_scene.gltf(filepath=str(E/('temple-'+version+'.glb')))
        root=next(o for o in s.objects if o.parent is None and o.name.startswith('TempleRoot') and o.location.length<.1)
        root.location+=right*((k-.5)*17.3)
    render({'mobile-comparison':(hero[0],hero[1],36.4)})
