import { leafTree } from './LeafTree'
import * as T from 'three'
import { group, part, random } from './build'

// Rolled edges and overlapping folds rising out of the palm bundle.
export function leafFan(parent: T.Group, fibres: T.Texture) {
  const fan = group(parent, 0, 0, 3.8)
  const tree = leafTree(fan)
  tree.position.set(-.26,-2.25,.68)
  tree.scale.set(.96,1.08,.76)
  const rng = random(772)
  const palette = ['#629e9c', '#c9986a', '#51958e', '#96a394', '#f1c089', '#9b7a51']
  const gold = new T.MeshBasicMaterial({color:'#edb671',side:T.DoubleSide})
  const paper = new T.MeshStandardMaterial({
    bumpMap:fibres, bumpScale:.035, roughness:.86,
    vertexColors:true, side:T.DoubleSide,
  })
  paper.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 grainUV = floor(vBumpMapUv*vec2(1700.,3800.));
      float fibre = fract(sin(dot(grainUV,vec2(8.2,73.3)))*4231.);
      diffuseColor.rgb *= .7+.59*fibre;
    `)
  }
  const positions:number[] = [], uv:number[] = [], rgb:number[] = [], faces:number[] = []
  const edges:number[] = [], seams:number[] = []
  for (const side of [-1,1]) {
    for (let k=0; k<6; k++) {
      const tint = new T.Color(palette[k])
      const phase = rng()*6
      const depth = k*.075
      const n=112
      for (let i=0;i<=n;i++) {
        const u=i/n
        const curl = Math.sin(Math.PI*u)
        const x = (side<0 ? .94 : 2.24) + side*(4.88*u + .18*Math.cos(4*u+phase))
        const base = -2.51 - .114*x
        const wave = .085*Math.sin(u*19+phase)+.047*Math.cos(37*u+phase)+.024*Math.sin(83*u)
        const lip = base + (.69 - .105*k + (1.53-.17*k)*Math.sin(Math.PI*(u+(side < 0 ? .12 : .08)+.046*k)) + wave + .14*Math.sin(11*u+phase)) * (1-.37*u) * Math.min(1, Math.sqrt(3.9*u))
        const z = depth + .11*curl + .074*Math.cos(12*u+k*.24)
        const id = positions.length/3
        for(let row=0;row<=6;row++) {
          const t=row/6
          positions.push(x+side*(.52+.23*Math.sin(u*4))*(1-t),T.MathUtils.lerp(base-.27,lip,t),z+.09*Math.sin(t*Math.PI))
          uv.push(.08+u*.84, .243+.083*t)
          const shade=(.115+.94*t)*(.83+.33*Math.cos(16*u+phase+t*3))*(.84+rng()*.18)
          rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
          const a=id+row
          if (i && row) faces.push(a-8,a-7,a,a-8,a,a-1)
        }
        const e=edges.length/3
        edges.push(x,lip,z+.003,x,lip-.014,z+.007)
        if(i) seams.push(e-2,e-1,e,e-1,e,e+1)
      }
    }
  }
  const surface = new T.BufferGeometry()
  surface.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  surface.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  surface.setIndex(faces)
  surface.computeVertexNormals()
  part(fan,new T.Mesh(surface,paper))
  const trim = new T.BufferGeometry()
  trim.setAttribute('position',new T.Float32BufferAttribute(edges,3))
  trim.setIndex(seams)
  part(fan,new T.Mesh(trim,gold))
  return fan
}
