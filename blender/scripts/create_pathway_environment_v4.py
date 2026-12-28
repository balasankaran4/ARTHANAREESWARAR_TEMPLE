"""Illustrative V4 environment. Run with Blender -b --factory-startup -P this_file."""
import bpy,numpy as np,random,json,hashlib,sys
from math import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
B=Path(__file__).resolve().parents[1]
D=B/'previews/assembly-v4'
C=B/'sources/checkpoints-v4'
for p in (D,C):p.mkdir(exist_ok=True,parents=True)
src=B/'sources/TempleAssembly_Meshy_V3.blend'
final=B/'sources/TempleAssembly_Meshy_V4.blend'
bpy.ops.wm.open_mainfile(filepath=str(src))
s=bpy.context.scene
s['Scope']='Illustrative environment and route only. No historical measurements.'
bpy.context.preferences.filepaths.save_version=0
R=random.Random(4225)
U=R.uniform
report={'source':src.name,'seed':4225,'scope':s['Scope']}
def log():
    (D/'validation.json').write_text(json.dumps(report,indent=2))
def save(name):
    log()
    bpy.ops.wm.save_as_mainfile(filepath=str(C/(name+'.blend') if name else final),compress=True)
    print('saved',name,flush=True)
def group(name,parent):
    c=bpy.data.collections.new(name)
    parent.children.link(c)
    return c
root=group('TempleAssembly',s.collection)
cs={a:group(a,root) for a in 'ExistingMountain ExistingRajagopuram ExistingCompound Footpath StoneStaircase StaircaseFoundation PathwaySidewalls RestingLandings Trees Bushes Grass NaturalRockDetails CinematicPathLighting PreviewLighting PreviewCameras'.split()}
def put(o,c):
    for a in list(o.users_collection):a.objects.unlink(o)
    cs[c].objects.link(o)
    return o
def obj(name,data,c):
    o=bpy.data.objects.new(name,data)
    cs[c].objects.link(o)
    return o
def mesh(name,v,f,mats,idx=None):
    m=bpy.data.meshes.new(name)
    m.from_pydata(v,[],f)
    m.update()
    for a in mats:m.materials.append(a)
    if idx is not None:m.polygons.foreach_set('material_index',np.array(idx,'i'))
    return m
def mat(name,col,rough=.82):
    a=bpy.data.materials.new(name)
    a.diffuse_color=(*col,1)
    a.use_nodes=True
    p=a.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=a.diffuse_color
    p.inputs['Roughness'].default_value=rough
    return a
def evaluated(o):return o.evaluated_get(bpy.context.evaluated_depsgraph_get())
def points(o):
    e=evaluated(o)
    a=np.empty(len(e.data.vertices)*3,'f')
    e.data.vertices.foreach_get('co',a)
    m=np.array(e.matrix_world)
    return a.reshape(-1,3)@m[:3,:3].T+m[:3,3]
def bounds(o):
    p=points(o)
    return np.array([p.min(0),p.max(0)])
t=s.objects['Terrain V3 | illustrative']
gate=s.objects['mesh_node']
compound=gate.parent
def fingerprint(o):
    m=o.data
    a=np.empty(len(m.loops),'i')
    m.loops.foreach_get('vertex_index',a)
    return hashlib.sha256(points(o).tobytes()+a.tobytes()).hexdigest()
original={o.name:fingerprint(o) for o in compound.children if o.type=='MESH'}
stairs=[s.objects['Threshold course '+str(i)] for i in range(4,0,-1)]
end=bounds(stairs[0])
ex,ey,ez=end[:,0].mean(),end[0,1],end[0,2]
report['inspection']={'threshold_bounds':[bounds(o).tolist() for o in stairs],'gate':bounds(gate).tolist(),
 'direction':'-Y','old_guides':{a:list(s.objects[a].matrix_world.translation) for a in ['StaircaseStart','StaircaseEnd']},
 'old_curve':[list(p.co) for p in s.objects['FutureStaircaseRoute'].data.splines[0].points]}
for o in list(s.objects):
    if o==t:put(o,'ExistingMountain')
    elif o==gate:put(o,'ExistingRajagopuram')
    elif o.parent==compound or o==compound:put(o,'ExistingCompound')
    elif o.type in ['CAMERA','LIGHT']:
        put(o,'PreviewCameras' if o.type=='CAMERA' else 'PreviewLighting')
        o.hide_set(True)
        if o.type=='LIGHT':o.hide_render=True
    elif o.type in ['CURVE','EMPTY']:o.hide_set(True)
def surface():
    bpy.context.view_layer.update()
    return BVHTree.FromObject(t,bpy.context.evaluated_depsgraph_get())
def hit(x,y,b=None):
    return (b or terrain).ray_cast((x,y,11),(0,0,-1))[:2]
terrain=surface()
old=terrain
p=points(t)
assert t.matrix_world.is_identity
report['inspection']['original_bounds']=bounds(t).tolist()
# Extend the toe smoothly without moving any summit or foundation vertex.
x,y,z=p.T
sourceY=y.copy()
y-=3.45*np.maximum(0,ey-.045-y)*np.exp(-((x+1.5)/4.4)**4)
def update():
    t.data.vertices.foreach_set('co',p.astype('f').ravel())
    t.data.update()
    return surface()
terrain=update()
# Select a low apron with enough width on both sides of the first tread.
candidates=[]
for xx in np.arange(-1.95,-1.25,.05):
    for yy in np.arange(-10.7,-8.8,.025):
        a=[hit(xx+i,yy+j)[0] for i in [-.51,0,.51] for j in [-.11,0,.12]]
        if all(h is not None for h in a):
            candidates.append((max(h.z for h in a),xx,yy));break
_,sx,sy=min(candidates)
print('start',sx,sy,hit(sx,sy)[0],ex,ey,ez,flush=True)
# Raised cosine sweeps with continuous tangent at the turn landings.
ys=[sy,sy+.46,sy+2.12,sy+4.22,ey-.38,ey]
xs=[sx,sx,-.36,-2.42,ex,ex]
def sweep(a):
    i=min(4,max(0,int(np.searchsorted(ys,a))-1))
    q=(a-ys[i])/(ys[i+1]-ys[i])
    return xs[i]+(xs[i+1]-xs[i])*(1-cos(pi*q))/2
Y=np.linspace(sy,ey,1801)
X=np.array([sweep(a) for a in Y])
L=np.r_[0,np.cumsum(np.hypot(np.diff(X),np.diff(Y)))]
length=L[-1]
print('length',length,ys,flush=True)
N=round(length/.116)
ls=np.linspace(0,length,N+1)
P=np.stack([np.interp(ls,L,X),np.interp(ls,L,Y)],1)
A=np.diff(P,axis=0)
A/=np.linalg.norm(A,axis=1)[:,None]
T=np.vstack([A[0],A[:-1]+A[1:],A[-1]])
T/=np.linalg.norm(T,axis=1)[:,None]
normal=T[:,::-1]*[-1,1]
width=.254+.19*np.clip(1-ls/.6,0,1)+.235*np.clip(1-(length-ls)/.37,0,1)
land=np.zeros(N,dtype=bool)
land[:4]=True;land[-4:]=True
for a in ys[2:4]:
    j=np.argmin(abs(P[:,1]-a));land[j-2:j+2]=True
for a in [(ys[1]+ys[2])/2,(ys[2]+ys[3])/2,(ys[3]+ys[4])/2]:
    j=np.argmin(abs(P[:,1]-a));land[j-1:j+2]=True
low=.205
rise=(ez+.022-low)/sum(~land)
H=low+np.cumsum(~land)*rise
raw=[hit(*a) for a in P]
assert all(h is not None for h,n in raw)
report['profile_columns']='x y original_y original_z original_slope_deg extended_z tread_top'
prof=[]
for i,((a,b),(h,n)) in enumerate(zip(P,raw)):
    oy=max(b,ey-.045+(b-ey+.045)/(1+3.45*exp(-((a+1.5)/4.4)**4)))
    v,n0=hit(a,oy,old)
    prof.append([a,b,oy,v.z,degrees(acos(min(1,n0.z))),h.z,H[min(i,N-1)]])
report['profile']=prof
def curve(name,path,c,depth=0):
    d=bpy.data.curves.new(name,'CURVE');d.dimensions='3D';d.bevel_depth=depth;d.bevel_resolution=2
    sp=d.splines.new('POLY');sp.points.add(len(path)-1)
    for a,b in zip(sp.points,path):a.co=(*b,1)
    return obj(name,d,c)
master=curve('Ascent | editable alignment',[(a,b,h) for (a,b),h in zip(P,np.r_[H,H[-1]])],'Footpath')
master.hide_render=True
master.hide_set(True)
# Cut a bench through the sampled terrain along the nearest path segment.
ids=np.where((z>0)&(y<ey)&(x>-4)&(x<1.3))[0]
q=p[ids,:2]
dist=np.full(len(ids),100.)
along=np.zeros(len(ids))
for i,(a,b) in enumerate(zip(P,P[1:])):
    delta=b-a
    r=np.clip(((q-a)*delta).sum(1)/(delta@delta),0,1)
    d=np.linalg.norm(q-a-r[:,None]*delta,axis=1)
    mask=d<dist
    dist[mask]=d[mask];along[mask]=i+r[mask]
def smooth(a):
    a=np.clip(a,0,1);return a*a*(3-2*a)
bank=dist-np.interp(along,np.arange(N+1),width)
blend=1-smooth((bank-.115)/.76)
bed=np.interp(along,np.arange(N)+.5,H)-.105
bed+=(ez-bed)*smooth((y[ids]-ey+.31)/.24)
z[ids]=np.maximum(.006,z[ids]*(1-blend)+bed*blend)
terrain=update()
report['route']={'start':prof[0][:2],'end':prof[-1][:2],'run':length,'rise_per_step':rise,'steps':int(sum(~land)),
 'landing_groups_including_aprons':int(1+sum(land[1:]&~land[:-1]))}
save('01-path')
stone=[mat('Split granite '+str(i),a) for i,a in enumerate([(.44,.36,.27),(.50,.43,.34),(.39,.34,.28),(.53,.45,.36)])]
base=mat('Course rubble',(.24,.20,.16))
lime=mat('Worn lime',(.72,.63,.47))
red=mat('Oxide',(.39,.073,.031))
gold=mat('Amber guide',(.85,.41,.08))
bs=gold.node_tree.nodes['Principled BSDF']
bs.inputs['Emission Color'].default_value=(1,.34,.042,1)
bs.inputs['Emission Strength'].default_value=14
def solid(name,c,poly,lo,hi,m,bvl=0):
    v=[(*a,b) for row in (lo,hi) for a,b in zip(poly,np.broadcast_to(row,4))]
    faces=[(3,2,1,0),(4,5,6,7)]+[(j,(j+1)%4,(j+1)%4+4,j+4) for j in range(4)]
    o=obj(name,mesh(name,v,faces,[m]),c)
    if bvl:
        mod=o.modifiers.new('Worn arris','BEVEL');mod.width=bvl;mod.segments=2;mod.harden_normals=True
    return o
def strip(i,l,r):
    return np.array([P[j]+normal[j]*(width[j]*f) for j,f in [(i,l),(i,r),(i+1,r),(i+1,l)]])
# Re-read editable centerline to construct the individual courses.
xyz=np.array([a.co[:3] for a in master.data.splines[0].points])
P=xyz[:,:2];H=xyz[:-1,2]
def square(a,w):return np.array([[-1,-1],[1,-1],[1,1],[-1,1]])*w+a
checks=[]
sidepaths=[[],[]]
last=None
seam=0
for i,h in enumerate(H):
    quad=strip(i,-1,1)
    if last is not None:seam=max(seam,float(np.max(abs(last-quad[:2]))))
    last=quad[[3,2]]
    samples=[]
    for r in np.linspace(0,1,13):
        a,b=quad[:2]*(1-r)+quad[[3,2]]*r
        for u in np.linspace(0,1,23):
            pos=a*(1-u)+b*u
            pt,n=hit(*pos)
            assert pt is not None,(i,pos)
            samples.append(pt.z)
    lo=min(samples)-.037
    thick=min(.085,max(.012,h-max(samples)-.005))
    checks.append((h-max(samples),min(samples)-lo))
    solid('Embedded masonry %03d'%i,'StaircaseFoundation',quad,lo,h-thick,base)
    solid(('Apron ' if land[i] else 'Tread ')+str(i),'RestingLandings' if land[i] else 'StoneStaircase',quad,h-thick,h,R.choice(stone),.0035)
    for j,sign in enumerate([-1,1]):
        wall=strip(i,*sorted([sign*.81,sign]))
        m=(red if i%4<2 else lime) if 19<=i<30 or 46<=i<56 else R.choice(stone)
        solid('Kerb','PathwaySidewalls',wall,h-.014,h+.082,m,.004)
        solid('Coping','PathwaySidewalls',wall,h+.082,h+.098,stone[1],.004)
        corner=P[i]+normal[i]*width[i]*sign*.9
        if i%6==1 or i==N-2:
            solid('Stone post','PathwaySidewalls',square(corner,.036),h+.024,h+.205,base,.004)
            solid('Post cap','PathwaySidewalls',square(corner,.045),h+.205,h+.229,lime,.005)
        for k in [i,i+1]:
            sidepaths[j].append((*(P[k]+normal[k]*width[k]*sign*.76),h+.057))
for j,path in enumerate(sidepaths):
    guide=curve('Ascent light '+str(j),path,'CinematicPathLighting',.009)
    guide.data.materials.append(gold)
    guide.data.bevel_factor_mapping_end='SPLINE'
    guide['progress_property']='data.bevel_factor_end'
def lights(on):
    cs['CinematicPathLighting'].hide_render=not on
    cs['CinematicPathLighting'].hide_viewport=not on
lights(False)
print('clearance',min(checks),np.argmin(np.array(checks)[:,0]),flush=True)
report['checks']=dict(samples=N*13*23,min_clearance=float(min(checks)[0]),min_support_embed=float(min(c[1] for c in checks)),joint_max_xy=seam,
 threshold_error=float(abs(ey-P[-1,1])),last_riser=float(end[1,2]-H[-1]))
assert min(checks)[0]>0 and seam<1e-6
save('02-stairs')
bark=mat('Fissured bark',(.115,.062,.032))
fol=[mat('Canopy '+str(i),a) for i,a in enumerate([(.038,.086,.019),(.093,.174,.028),(.19,.28,.045),(.32,.39,.09),(.32,.21,.05),(.12,.205,.075)])]
dry=mat('Straw',(.5,.33,.13))
def plant(num,kind):
    v=[];faces=[];ids=[]
    def add(verts,polys,color):
        k=len(v);v.extend(verts)
        faces.extend(tuple(a+k for a in face) for face in polys)
        ids.extend([color]*len(polys))
    def polar(angle,r,z):
        return Vector((cos(angle)*r,sin(angle)*r,z))
    def branch(a,b,ra,rb,count=6):
        axis=(b-a).normalized()
        side=axis.orthogonal().normalized()
        up=axis.cross(side)
        ring=[side*cos(i*tau/count)+up*sin(i*tau/count) for i in range(count)]
        add([p+d*r for p,r in [(a,ra),(b,rb)] for d in ring],
            [(j,(j+1)%count,(j+1)%count+count,j+count) for j in range(count)],0)
    def leaf(a,angle,size,color):
        tip=polar(angle,size,U(-.75,.64)*size)
        w=polar(angle+pi/2,size*.31,U(-.18,.18)*size)
        mid=a+tip*.48
        add([a,mid-w,a+tip,mid+w,mid+Vector((0,0,.15*size))],
            [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],color)
    if kind=='grass':
        for _ in range(65):
            angle=U(0,tau)
            a=polar(U(0,tau),U(0,.09),-.099)
            tip=polar(angle,U(.03,.12),U(.155,.29))
            w=polar(angle+pi/2,.009,0)
            mid=a+tip*.52+Vector((0,0,.035))
            add([a-w,a+w,mid+w*.65,mid-w*.65,a+tip],[(0,1,2,3),(3,2,4)],7 if num%2 or R.random()<.2 else R.choice([1,2,3]))
    else:
        shrub=kind=='bush'
        spread=U(.73,1.14)
        palette=R.choice([[1,2,3,4],[1,2,6,3],[2,3,4,5],[1,6,2,3]])
        trunk=[Vector((0,0,-.135))]
        radius=U(.037,.058)
        for j in range(6):
            a=trunk[-1];b=a+polar(U(0,tau),U(.012,.048),.141 if not shrub else .054)
            branch(a,b,radius*(1-j*.135),radius*(1-(j+1)*.135),9)
            trunk.append(b)
        for j in range(7 if shrub else 10+num%4):
            a=trunk[2+j%5];angle=j*2.399+U(-.49,.49)
            b=a+polar(angle,.139*spread,U(.062,.19))
            branch(a,b,.023,.015)
            for k in range(3 if shrub else 5):
                phi=angle+U(-1.33,1.33)
                c=b+polar(phi,U(.08,.235)*spread,U(.065,.24))
                branch(b,c,.014,.006,5)
                for r in range(3 if shrub else 4):
                    ang=phi+U(-1.9,1.9)
                    d=c+polar(ang,U(.038,.15),U(-.04,.14))
                    branch(c,d,.006,.0018,4)
                    tone=R.choice(palette[:3])
                    for _ in range(15 if shrub else 24):
                        start=d+polar(U(0,tau),U(.006,.089),U(-.056,.056))
                        leaf(start,U(0,tau),U(.052,.118),tone if R.random()<.68 else R.choice(palette))
    return mesh(kind+str(num),v,faces,[bark,*fol,dry],ids)
trees=[plant(i,'tree') for i in range(7)]
bushes=[plant(i,'bush') for i in range(5)]
grass=[plant(i,'grass') for i in range(6)]
for m in trees+bushes+grass:m.use_fake_user=True
save('03-nursery')
# Conservative projected envelopes include all leaf tips, even after rotation.
for m in trees+bushes+grass:
    m['radius']=max(hypot(a.co.x,a.co.y) for a in m.vertices)
    m['height']=max(a.co.z for a in m.vertices)
def pathdist(x,y):
    return float((np.hypot(P[:,0]-x,P[:,1]-y)-width).min())
blocks=[bounds(o) for o in compound.children if o.type=='MESH']
def apart(x,y,r):
    return all(x<b[0,0]-r or x>b[1,0]+r or y<b[0,1]-r or y>b[1,1]+r for b in blocks)
def spawn(m,loc,k,c,ang):
    o=obj(c,m,c);o.location=loc;o.scale=(k,)*3;o.rotation_euler.z=ang
    return o
occupied=[];placed=[]
def scatter(n,models,c,scale,limit):
    count=0
    for attempt in range(30000):
        if count==n:break
        if c=='Trees' and count<10 and attempt<1300:
            a=R.randrange(5,N-6);xx,yy=P[a]+normal[a]*R.choice([-1,1])*U(.72,1.22)
        elif placed and R.random()<.52:
            xx,yy=R.choice(placed)[:2];xx+=U(-1.05,1.05);yy+=U(-1.05,1.05)
        else:xx,yy=U(-6.92,6.6),U(-10.45,3.9)
        pt,norm=hit(xx,yy)
        if pt is None or pt.z<.125 or norm.z<cos(radians(limit)):continue
        m=R.choice(models);k=U(*scale);r=k*m['radius']
        if not apart(xx,yy,r+.065) or pathdist(xx,yy)<r+.083:continue
        if c=='Trees':
            if any(hypot(xx-a,yy-b)<(r+d)*.87 for a,b,d in occupied):continue
            if any(hit(xx+i,yy+j)[0] is None for i,j in [(.15,0),(-.15,0),(0,.15),(0,-.15)]):continue
            if yy<-3 and abs(xx-ex)<.66:continue
            occupied.append((xx,yy,r))
        elif any(hypot(xx-a,yy-b)<.078 for a,b,_ in placed):continue
        o=spawn(m,pt,k,c,U(0,tau))
        placed.append((xx,yy,r));count+=1
    print(c,count,flush=True)
    return count
assert scatter(48,trees,'Trees',(.55,1.05),46)>=35
scatter(134,bushes,'Bushes',(.17,.39),55)
scatter(650,grass,'Grass',(.33,.87),61)
# Small dry and green pockets on the exposed lower bench.
state=R.getstate()
for i in range(210):
    a=R.randrange(2,37)
    xx,yy=P[a]+normal[a]*R.choice([-1,1])*U(.52,1.45)
    pt,n=hit(xx,yy)
    if pt is None or pt.z<.13 or n.z<.59:continue
    c='Bushes' if i%5==0 else 'Grass'
    m=R.choice(bushes if c=='Bushes' else grass)
    k=U(.21,.36) if c=='Bushes' else U(.46,.95)
    r=m['radius']*k
    if pathdist(xx,yy)<r+.09 or any(hypot(xx-a,yy-b)<.09 for a,b,_ in placed):continue
    spawn(m,pt,k,c,U(0,tau));placed.append((xx,yy,r))
R.setstate(state)
save('04-vegetation')
# Granite shader in scene units. Macro staining, mineral scatter and fine fissures.
def surface_finish(m,rock=False):
    nt=m.node_tree
    p=nt.nodes['Principled BSDF']
    def node(name,x,y):
        a=nt.nodes.new('ShaderNode'+name);a.location=(x,y);return a
    def link(o,a,i):nt.links.new(o,a.inputs[i])
    pos=node('NewGeometry',-1380,0).outputs['Position']
    def noise(scale,y):
        a=node('TexNoise',-1120,y)
        a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=6
        a.inputs['Roughness'].default_value=.68;link(pos,a,0)
        return a.outputs['Fac']
    def ramp(f,stops,x,y):
        a=node('ValToRGB',x,y);link(f,a,0)
        e=a.color_ramp.elements;e.remove(e[1])
        for j,(k,color) in enumerate(stops):
            r=e.new(k) if j else e[0];r.position=k;r.color=(*color,1)
        return a.outputs[0]
    def mix(a,b,f,x,y):
        q=node('MixRGB',x,y);q.blend_type='MULTIPLY';q.inputs[0].default_value=f
        link(a,q,1);link(b,q,2);return q.outputs[0]
    col=m.diffuse_color[:3]
    color=ramp(noise(1.7,610),[(.21,(.08,.093,.039)),(.4,(.146,.119,.103)),(.52,(.285,.253,.214)),(.72,(.47,.403,.31))] if rock else [(.26,tuple(.5*i for i in col)),(.72,col)],-830,600)
    grain=noise(93,-340)
    speck=ramp(grain,[(.32,(.15,)*3),(.65,(1,)*3)],-810,-300)
    vor=node('TexVoronoi',-840,180);vor.feature='DISTANCE_TO_EDGE';vor.inputs['Scale'].default_value=3.5
    warp=node('VectorMath',-910,980);warp.operation='SCALE'
    link(noise(4.2,970).node.outputs['Color'],warp,0);warp.inputs['Scale'].default_value=.167
    add=node('VectorMath',-740,1020);add.operation='ADD'
    link(pos,add,0);link(warp.outputs[0],add,1)
    link(add.outputs[0],vor,'Vector')
    seam=ramp(vor.outputs[0],[(.002,(.17,)*3),(.021,(1,)*3)],-590,100)
    color=mix(mix(color,speck,.6,-495,520),seam,.29 if rock else .09,-270,500)
    link(color,p,'Base Color')
    bump=node('Bump',-250,-170)
    link(mix(mix(noise(10,-720),grain,.32,-690,-630),seam,.18 if rock else .03,-465,-440),bump,'Height')
    bump.inputs['Distance'].default_value=.042 if rock else .009
    bump.inputs['Strength'].default_value=.58
    link(bump.outputs[0],p,'Normal')
    link(ramp(grain,[(.22,(.57,)*3),(.79,(.96,)*3)],-530,-860),p,'Roughness')
granite=mat('Weathered gneiss and granite',(.29,.24,.19))
t.data.materials[0]=granite
surface_finish(granite,True)
for a in [*stone,base,bark,lime,red]:surface_finish(a)
# Rounded fractured outcrops with a common embedded core, varied bedding directions.
import bmesh
rocks=[]
for i in range(12):
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1)
    phase=U(0,tau)
    for a in bm.verts:
        xx,yy,zz=a.co
        scale=1+.075*sin(4*xx+phase+3*zz)*sin(4*yy+zz)+.026*sin(11*xx-7*zz+phase)+U(-.009,.009)
        a.co=Vector([copysign(abs(v)**.72,v) for v in a.co])*scale
        a.co.x+=.21*zz;a.co.z+=.13*xx
    m=bpy.data.meshes.new('Fractured granite');bm.to_mesh(m);bm.free()
    for f in m.polygons:f.use_smooth=True
    m.materials.append(granite);rocks.append(m)
for i in range(950):
    xx,yy=U(-6.95,6.56),U(-10.3,3.6)
    pt,n=hit(xx,yy)
    if pt is None or pt.z<.3 or n.z>.94:continue
    k=U(.13,.81)
    r=k*1.36
    if pathdist(xx,yy)<r+.07 or not apart(xx,yy,r+.07) or pt.z<k:continue
    if any(hypot(xx-a,yy-b)<r for a,b,_ in occupied):continue
    o=spawn(R.choice(rocks),pt-n*k*.31,k,'NaturalRockDetails',U(-.55,.55))
    o.scale.y*=U(.57,.92);o.scale.z*=U(.6,1.09)
    o.rotation_euler.y=U(-.45,.37)
save('05-materials')
bpy.context.view_layer.update()
assert original=={o.name:fingerprint(o) for o in compound.children if o.type=='MESH'}
error=0
for o in [*stairs,s.objects['Gate footing'],s.objects['Illustrative precinct foundation']]:
    a,b=bounds(o)
    for xx in np.linspace(a[0],b[0],121):
        for yy in np.linspace(a[1],b[1],101):
            error=max(error,abs(float(a[2])-hit(xx,yy)[0].z))
print('support error',error,flush=True)
assert error<1e-5
trunks=list(cs['Trees'].objects)
rootgap=max(abs(o.location.z-hit(o.location.x,o.location.y)[0].z) for o in trunks)
clear=min(pathdist(xx,yy)-r for xx,yy,r in placed)
assert clear>0 and rootgap<.00001
report['checks'].update(unchanged_world_meshes=len(original),root_error=rootgap,plant_path_margin=clear,foundation_max_error=error)
print(report['route'],flush=True)
def sun(name):
    d=bpy.data.lights.new(name,'SUN');d.angle=.18
    return obj(name,d,'PreviewLighting')
key=sun('Western key');fill=sun('Sky bounce')
s.world=bpy.data.worlds.new('Charcoal teal studio')
s.world.use_nodes=True
nt=s.world.node_tree
bg=nt.nodes.get('Background')
lp=nt.nodes.new('ShaderNodeLightPath')
mix=nt.nodes.new('ShaderNodeMixRGB')
mix.inputs[2].default_value=(.012,.037,.043,1)
nt.links.new(lp.outputs[0],mix.inputs[0]);nt.links.new(mix.outputs[0],bg.inputs[0])
def mood(mode):
    warm=mode in ['sunset','golden-path']
    lights(mode=='golden-path')
    mix.inputs[1].default_value=(.22,.24,.34,1) if warm else (.39,.47,.61,1)
    key.data.energy=2 if mode=='golden-path' else 5.3
    key.data.color=(1,.42,.14) if warm else (1,.83,.64)
    key.rotation_euler=Vector((1,.42,-.39) if warm else (.85,.48,-1.12)).to_track_quat('-Z','Y').to_euler()
    fill.data.energy=.42 if warm else .98
    fill.data.color=(.56,.73,1)
    fill.rotation_euler=Vector((-.74,1,-.57)).to_track_quat('-Z','Y').to_euler()
mood('daylight')
for o in [key,fill]:o.hide_set(True)
cam=obj('Environment V4',bpy.data.cameras.new('Environment V4'),'PreviewCameras')
s.camera=cam;cam.hide_set(True)
hero=((.45,-1,.77),(-.28,-2.6,2.02),19.6)
a=next((o for o in trunks if o.location.y<-4 and o.location.x>0),trunks[0])
views={'isometric':hero,'front':((0,-1,.32),(-.25,-2.5,2.9),16.7),
'top':((0,0,1),(-.25,-3.18,0),20.8),
'pathway':((-.18,-1,.86),(-1.28,-6.4,2.39),12.9),
'tree-detail':((.28,-1,.22),a.location+Vector((0,0,.47*a.scale.x)),2.32*a.scale.x),
'staircase-detail':((.74,-1,.61),(*P[17],H[17]+.17),2.92),
'daylight':((-.68,-1,.61),(-.6,-2.6,2.12),20.2),
'sunset':((.68,-1,.56),(-.32,-2.52,2.25),20.5),
'golden-path':((.24,-1,.64),(-1.02,-4.95,3),17.2)}
def aim(view):
    di,loc,size=view
    cam.data.type='ORTHO';cam.data.ortho_scale=size
    cam.location=Vector(loc)+Vector(di).normalized()*30
    cam.rotation_euler=(-Vector(di)).to_track_quat('-Z','Y').to_euler() if di[2]!=1 else (0,0,0)
    bpy.context.view_layer.update()
aim(hero)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active;sp.overlay.show_overlays=False
            sp.shading.type='MATERIAL'
            r=sp.region_3d;r.view_rotation=cam.rotation_euler.to_quaternion()
            r.view_distance=19;r.view_location=hero[1];r.view_perspective='PERSP'
s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=True;s.cycles.use_adaptive_sampling=False
s.render.resolution_x=1080;s.render.resolution_y=864;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.cycles.device='CPU'
prefs=bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type='OPTIX';prefs.get_devices()
    for d in prefs.devices:
        d.use=d.type=='OPTIX'
        if d.use:s.cycles.device='GPU';report['optix']=d.name
except RuntimeError:pass
s.render.filepath=str(D/'isometric.png')
vis=[o for o in s.objects if o.type=='MESH' and o.visible_get() and not o.hide_render]
report['collections']={c:len(a.objects) for c,a in cs.items()}
report['geometry']=dict(visible_mesh_objects=len(vis),mesh_instances_beyond_first=len(vis)-len(set(o.data for o in vis)),
 materials=len(set(m for o in vis for m in o.data.materials)),triangles=sum(len(evaluated(o).data.loop_triangles) for o in vis))
print(report['geometry'],flush=True)
save(None)
s.render.use_persistent_data=True
for name,view in views.items():
    aim(view);mood(name)
    s.render.filepath=str(D/(name+'.png'))
    try:bpy.ops.render.render(write_still=True)
    except RuntimeError:
        s.cycles.device='CPU';bpy.ops.render.render(write_still=True)
    report.setdefault('renders',{})[name]=s.cycles.device
    log()




