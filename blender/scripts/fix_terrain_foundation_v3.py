"""Run in Blender background mode. All measurements are in world metres."""
import bpy, bmesh, numpy as np, json, hashlib
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import ceil

base=Path(__file__).resolve().parents[1]
out=base/'previews/assembly-v3'
out.mkdir(parents=True,exist_ok=True)
src=base/'sources/TempleAssembly_Meshy_V2.blend'
bpy.ops.wm.open_mainfile(filepath=str(src))
s=bpy.context.scene
objs=s.objects
t=objs['TerrainV2_Solid']
f=objs['Illustrative precinct foundation']
g=objs['mesh_node']
report=dict(scope='Illustrative terrain and placement. World metres, Z up. No survey data.',
            source_sha256=hashlib.sha256(src.read_bytes()).hexdigest(),contact_tolerance_m=.00001)
def checkpoint():
    (out/'measurements.json').write_text(json.dumps(report,indent=2))
def evaluated(o):
    return o.evaluated_get(bpy.context.evaluated_depsgraph_get())
def coords(o):
    e=evaluated(o)
    v=np.empty(len(e.data.vertices)*3,'f')
    e.data.vertices.foreach_get('co',v)
    m=np.array(e.matrix_world)
    return v.reshape(-1,3)@m[:3,:3].T+m[:3,3]
def bounds(o):
    v=coords(o)
    return np.array([v.min(0),v.max(0)])
def tree(o):
    e=evaluated(o)
    return BVHTree.FromPolygons(coords(o).tolist(),[p.vertices[:] for p in e.data.polygons])
def casting(b,x,y):
    hit=b.ray_cast((x,y,10),(0,0,-1))[0]
    assert hit is not None,(x,y)
    return hit.z
def stats(a):
    return dict(zip(['min','p10','p25','median','p75','p90','max'],np.percentile(a,[0,10,25,50,75,90,100]).tolist()))
def sample(b,box,nx=241,ny=197):
    (x0,y0,z),(x1,y1,top)=box
    h=np.array([[casting(b,x,y) for x in np.linspace(x0,x1,nx)] for y in np.linspace(y0,y1,ny)])
    gap=z-h
    edge=np.r_[gap[0],gap[-1],gap[1:-1,0],gap[1:-1,-1]]
    return dict(bounds=box.tolist(),dimensions=(box[1]-box[0]).tolist(),grid=[nx,ny],samples=h.size,
        terrain_z=stats(h),unsupported=int((gap>1e-5).sum()),unsupported_pct=float(100*(gap>1e-5).mean()),
        contact_pct=float(100*(abs(gap)<=1e-5).mean()),max_gap=max(0.,float(gap.max())),
        max_penetration=max(0.,float(-gap.min())),perimeter_samples=edge.size,perimeter_max_abs_error=float(abs(edge).max()),
        corner_signed_gaps_SW_SE_NE_NW=gap[[0,0,-1,-1],[0,-1,-1,0]].tolist(),
        unsupported_pct_SW_SE_NW_NE=[float(100*(a>1e-5).mean()) for row in np.array_split(gap,2) for a in np.array_split(row,2,axis=1)])
def geometry():
    a=bounds(t)
    return dict(bounds=a.tolist(),dimensions=(a[1]-a[0]).tolist(),gate_bounds=bounds(g).tolist(),
                gate_triangles=len(evaluated(g).data.loop_triangles))
old=tree(t)
F,G=bounds(f),bounds(g)
grid=coords(t)[:97*133].reshape(97,133,3)
assert np.allclose(grid[:,:,0],grid[0,:,0]) and np.allclose(grid[:,:,1],grid[:,0,1,None])
report['before']=dict(**geometry(),top_grid_z=stats(grid[:,:,2]),foundation=sample(old,F),gate_overhang=float(F[0,1]-G[0,1]),
    topology='133 x 97 top grid, 456 perimeter skirt quads to rectangular cap at -0.5')
checkpoint()
print('BEFORE',report['before'],flush=True)

# Fit the full court plus projecting gateway to the high ridge. Keep natural flank clearance.
half=(F[1]-F[0])/2
cx,cy=F.mean(0)[:2]
wing=(G[1,0]-G[0,0])/2+.09
nose=cy-G[0,1]+.1
run=.68
def envelope(x,y):
    return np.minimum.reduce([np.maximum(abs(x)-half[0],abs(y)-half[1]),
        np.maximum(abs(x)-wing,abs(y+nose/2)-nose/2),
        np.maximum(abs(x)-.64,abs(y+(nose+run)/2)-(nose+run)/2)])
X,Y,Z=grid.transpose(2,0,1)
fits=[]
for scale in [1,.95,.9,.85,.8,.75]:
    for x in np.arange(-1.7,.81,.1):
        for y in np.arange(-.3,1.01,.1):
            d=envelope((X-x)/scale,(Y-y)/scale)
            a=Z[d<=0]
            if Z[d<.6].min()<.7 or np.percentile(a,5)<2.55: continue
            fits.append((a.mean()+.35*a.min()+scale*2,scale,x,y,a.mean()))
    if fits: break
_,k,x0,y0,mean=max(fits)
level=round(float(mean+.22),3)
root=bpy.data.objects.new('Illustrative precinct | shared placement',None)
s.collection.objects.link(root)
root.location=(cx,cy,F[0,2])
bpy.context.view_layer.update()
for o in list(objs):
    if o==g or o.name.startswith(('Illustrative precinct foundation','Illustrative retaining','Illustrative red','Entrance wall','TempleAnchor','TemplePrecinctGuide','GopuramAnchor')):
        assert not o.parent
        o.parent=root
        o.matrix_parent_inverse=root.matrix_world.inverted()
root.location=(x0,y0,level)
root.scale=(k,)*3
bpy.context.view_layer.update()
report['fit']=dict(scale=k,base_center=list(root.location),original_mean_height=float(mean),
    method='Largest tested scale with 5th percentile >=2.55 and 0.6 local margin above 0.7. Ranked by mean and minimum height.')
print('FIT',report['fit'],flush=True)

# Refine via bilinear interpolation. Clip triangles at the measured contour and share
# intersections across cells. Mirror the triangulation at z=0 for a sealed bottom.
N=3
u=np.linspace(0,132,132*N+1)
v=np.linspace(0,96,96*N+1)
h=np.array([np.interp(u,np.arange(133),row) for row in Z])
h=np.array([np.interp(v,np.arange(97),col) for col in h.T]).T
x,y=np.meshgrid(np.interp(u,np.arange(133),X[0]),np.interp(v,np.arange(97),Y[:,0]))
def smooth(q):
    q=np.clip(q,0,1)
    return q*q*(3-2*q)
contour=.245
assert max(h[0].max(),h[-1].max(),h[:,0].max(),h[:,-1].max())<contour
d=envelope((x-x0)/k,(y-y0)/k)*k
# Gradually round the shoulders outside the exact flat support band.
dx,dy=abs(x-x0),abs(y-y0+.24)
rad=np.hypot(dx/(half[0]*k),dy/(half[1]*k))
w=.24+.12*np.sin(3*x+y)+.07*np.cos(4*y-x)
blend=smooth((d-.13)/(1.55+w))*0.72+smooth((rad-.85)/.95)*.28*smooth((d-.13)/.85)
blend=1-(1-blend)*smooth((h-contour)/1.4)
z=level+(h-level)*blend
z-=contour*(1-smooth((h-contour)/.65))
assert np.min(h[d<.13])>1.645
# Exclude detached low noise islands by flooding the main contour.
valid=set(np.flatnonzero(h.ravel()>contour).tolist())
W=len(u)
stack=[int(h.argmax())]
inside=set()
while stack:
    i=stack.pop()
    if i in valid:
        valid.remove(i);inside.add(i);stack.extend([i-1,i+1,i-W,i+W])
verts=[]; faces=[]; ids={}
P=np.stack([x,y,z],-1).reshape(-1,3)
H=h.ravel()
def vertex(i):
    if i not in ids:
        ids[i]=len(verts);verts.append(tuple(P[i]))
    return ids[i]
def cut(i,j):
    key=tuple(sorted((i,j)))
    if key not in ids:
        p=P[i]+(P[j]-P[i])*((contour-H[i])/(H[j]-H[i]))
        ids[key]=len(verts);verts.append((p[0],p[1],0.))
    return ids[key]
for j in range(len(v)-1):
    for i in range(j*W,(j+1)*W-1):
        for tri in [(i,i+1,i+W+1),(i,i+W+1,i+W)]:
            poly=[]
            for a,b in zip(tri,tri[1:]+tri[:1]):
                if a in inside: poly.append(vertex(a))
                if (a in inside)!=(b in inside): poly.append(cut(a,b))
            if poly:
                faces.append(poly[:3])
                if len(poly)==4: faces.append([poly[0],poly[2],poly[3]])
topcount=len(faces)
bottom={}
for i,(xx,yy,zz) in enumerate(verts[:]):
    bottom[i]=i
    if zz>0:
        bottom[i]=len(verts);verts.append((xx,yy,0))
faces.extend([[bottom[a] for a in reversed(face)] for face in faces[:topcount]])
m=bpy.data.meshes.new('Contour terrace | sealed granite')
m.from_pydata(verts,[],faces);m.update()
assert not m.validate(verbose=True)
m.materials.append(t.data.materials[0])
t.data=m;t.name='Terrain V3 | illustrative'
m.polygons.foreach_set('use_smooth',np.arange(len(faces))<topcount)
bm=bmesh.new();bm.from_mesh(m)
check=dict(boundary_edges=sum(e.is_boundary for e in bm.edges),nonmanifold_edges=sum(not e.is_manifold for e in bm.edges),
    winding_errors=sum(not e.is_contiguous for e in bm.edges),zero_area=sum(p.calc_area()==0 for p in bm.faces),
    volume=bm.calc_volume(signed=True),vertices=len(bm.verts),triangles=len(bm.faces),contour_m=contour,
    mesh_validate_changes=False,top_vertex_z=stats([p[2] for p in verts if p[2]>0]))
bm.free()
print('MESH',check,flush=True)
assert not any(check[a] for a in ('boundary_edges','nonmanifold_edges','winding_errors','zero_area')) and check['volume']>0
# Extend the existing stone footing to the full gateway projection, then step down.
def support(name,width,start,end,height):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object;o.name=name;o.parent=root
    o.location=(0,-(start+end)/2,height/2)
    o.scale=(width,end-start,height)
    o.data.materials.append(f.data.materials[0])
    return o
parts=[support('Gate footing',wing*2,half[1],nose,2*half[2])]
for i in range(4):
    parts.append(support('Threshold course '+str(i+1),1.28,nose+i*run/4,nose+(i+1)*run/4,2*half[2]*(4-i)/5))
bpy.context.view_layer.update()
new=tree(t)
report['after']=dict(**geometry(),mesh=check,foundation=sample(new,bounds(f)),
    extensions={o.name:sample(new,bounds(o),121,31) for o in parts})
checkpoint()
print('AFTER',report['after']['foundation'],flush=True)
for a in [report['after']['foundation'],*report['after']['extensions'].values()]:
    assert max(a['max_gap'],a['max_penetration'])<1e-5
assert abs(bounds(g)[0,2]-bounds(f)[1,2])<1e-5
assert report['before']['gate_triangles']==report['after']['gate_triangles']
s['placement']='Illustrative only | measured fit to modeled terrain'
objs['FutureStaircaseRoute'].hide_set(True)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=root
cam=s.camera
cam.name='V3 structural inspection'
cam.data.type='ORTHO'
def aim(direction,target,size):
    center=Vector(target)
    cam.location=center+Vector(direction).normalized()*30
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=size
    bpy.context.view_layer.update()
iso=((1,-1.45,.86),(-.25,0,2.6),16.5)
aim(*iso)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.overlay.show_extras=False
            sp.overlay.show_overlays=False
            sp.shading.type='SOLID'
            sp.shading.color_type='MATERIAL'
            r=sp.region_3d
            r.view_distance=16
            r.view_location=iso[1]
            r.view_rotation=cam.rotation_euler.to_quaternion()
            r.view_perspective='PERSP'
s.render.engine='CYCLES'
s.cycles.samples=16
s.cycles.use_denoising=True
s.cycles.use_adaptive_sampling=False
s.cycles.device='CPU'
prefs=bpy.context.preferences.addons['cycles'].preferences
for backend in ['OPTIX','CUDA']:
    try:
        prefs.compute_device_type=backend
        prefs.get_devices()
        devices=[a for a in prefs.devices if a.type==backend]
        if devices:
            for a in prefs.devices:a.use=a.type==backend
            s.cycles.device='GPU'
            report['renderer']=[backend,devices[0].name]
            break
    except Exception as exc:print(exc)
s.render.resolution_x=1000
s.render.resolution_y=760
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.filepath=str(out/'isometric.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'sources/TempleAssembly_Meshy_V3.blend'),compress=True)
report['renders']={}
checkpoint()
for name,view in {
    'isometric':iso,
    'foundation-closeup':((.52,-1,.28),(-1.1,-1.25,4.56),7.9),
    'front':((0,-1,.095),(-.2,0,3.32),15.3),
    'rear':((0,1,.095),(-.2,0,3.32),15.3),
    'left':((-1,0,.13),(0,-.3,3.3),12.5),
    'right':((1,0,.13),(0,-.3,3.3),12.5),
    'top':((0,0,1),(-.2,-.3,0),15.3)
}.items():
    aim(*view)
    s.render.filepath=str(out/(name+'.png'))
    try:bpy.ops.render.render(write_still=True)
    except RuntimeError:
        s.cycles.device='CPU'
        bpy.ops.render.render(write_still=True)
    report['renders'][name]=[s.cycles.device,s.cycles.samples,'denoised']
    checkpoint()
