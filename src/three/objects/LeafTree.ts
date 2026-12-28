import * as T from 'three'
import { batch, group, random } from './build'

// A small tree unfolding with the foreground leaves, separate from the site.
export function leafTree(parent: T.Group) {
  const tree = group(parent)
  const r = random(304)
  const bark = new T.MeshStandardMaterial({ color:'#5c3519', roughness:.94 })
  const geo = new T.CylinderGeometry(.69,1,1,7)
  const branches = new T.InstancedMesh(geo,bark,256)
  tree.add(branches)
  const up = new T.Vector3(0,1,0)
  const stem = new T.Object3D()
  let i = 0
  function limb(a:T.Vector3,b:T.Vector3,radius:number) {
    const d=b.clone().sub(a)
    stem.position.lerpVectors(a,b,.5)
    stem.scale.set(radius,d.length()+radius*.36,radius)
    stem.quaternion.setFromUnitVectors(up,d.normalize())
    stem.updateMatrix()
    branches.setMatrixAt(i++,stem.matrix)
  }
  const blade = new T.OctahedronGeometry(1)
  const leaves = batch(tree,blade,new T.MeshLambertMaterial({emissive:'#251501'}),4300)
  const palette=['#0b1c0e','#283c08','#4a5707','#9f9e0b','#e5cd18','#ffe16e']
  const foot=new T.Vector3()
  const fork=new T.Vector3(-.057,.51,0)
  limb(foot,fork,.074)
  for (let j=0;j<9;j++) {
    const angle=j*2.4
    const length=.22+r()*.39
    const elbow=new T.Vector3(Math.cos(angle)*length,.86+r()*.41,Math.sin(angle)*length*.5)
    const joint=elbow.clone().lerp(fork,.53)
    joint.x+=.14*r()-.07
    limb(fork,joint,.034)
    limb(joint,elbow,.023)
    for(let k=0;k<6;k++) {
      const phi=angle+r()*3-1.5
      const tip=elbow.clone().add(new T.Vector3(Math.cos(phi)*r()*.44,r()*.34,Math.sin(phi)*.26))
      limb(elbow,tip,.011)
      for(let m=0;m<76;m++) {
        const a=r()*Math.PI*2
        const radius=Math.sqrt(r())
        const h=.195*(1-radius*radius)+r()*.074
        const tone=Math.min(5,Math.floor((h*3.1+r()*.46)*5))
        leaves(tip.x+radius*.285*Math.cos(a),tip.y+h-.063,tip.z+radius*.18*Math.sin(a),
          .023+r()*.036,.011+r()*.014,.022,palette[tone],r()*2.6)
      }
    }
  }
  branches.count=i
  return tree
}
