import * as T from 'three'
import { random } from './build'

// Keep all colour grading on the homepage instance. GLTFLoader shares some
// vertex-colour materials between walls, paving and leaves.
function stone(m: T.MeshStandardMaterial) {
  m.color.setRGB(.57, .77, .97)
  m.normalScale.setScalar(1.55)
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 rockPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nrockPoint = position;')
    shader.fragmentShader = `
      varying vec3 rockPoint;
      float mineral(vec2 v) {
        vec3 p = fract(v.xyx * vec3(.1031,.11369,.13787));
        p += dot(p,p.yzx + 19.19);
        return fract((p.x+p.y)*p.z);
      }
      float vein(vec2 v) {
        vec2 i=floor(v), f=fract(v);
        f=f*f*(3.-2.*f);
        return mix(mix(mineral(i),mineral(i+vec2(1.,0.)),f.x),
                   mix(mineral(i+vec2(0.,1.)),mineral(i+1.),f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 q=vec2(rockPoint.x-.46*rockPoint.y+.71*rockPoint.z,rockPoint.y+.28*rockPoint.z);
      float fold=vein(q*2.4)+.24*vein(q*9.);
      float strata=vein(q*vec2(22.,2.)+fold*3.);
      float grain=vein(q*89.);
      diffuseColor.rgb *= (.47+.6*strata+.48*grain) * mix(vec3(.46,.71,.74),vec3(1.17,1.06,.98),smoothstep(.22,.85,fold));
      diffuseColor.rgb *= .52+.66*smoothstep(.07,.38,strata);
      #ifndef USE_INSTANCING
        // Settle the exposed foot of the hill into the teal background.
        diffuseColor.rgb = mix(vec3(.002,.023,.029), diffuseColor.rgb, smoothstep(0.,.85,rockPoint.y));
      #endif
    `)
  }
}

// Fine leaf sprays on the original crown triangles. Reuse each tree's
// instance matrices so sprays follow the exact silhouette and placement.
function sprays(tree: T.InstancedMesh, rng: () => number, compact: boolean) {
  const g = tree.geometry
  const position = g.attributes.position
  const colour = g.attributes.color
  const index = g.index
  if (!colour || !index) return
  const coords: number[] = [], shades: number[] = []
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const n = index.getX(i)
    if (colour.getY(n) < colour.getX(n) || position.getY(n) < .25) continue
    a.fromBufferAttribute(position, n)
    b.fromBufferAttribute(position, index.getX(i+1))
    c.fromBufferAttribute(position, index.getX(i+2))
    const count = compact ? 2 : 4
    for (let j = 0; j < count; j++) {
      const v = a.clone().lerp(b, rng()).lerp(c, rng() * .7)
      const l = .026 + rng() * .055, angle = rng() * Math.PI * 2
      const dx = l * Math.cos(angle), dz = l * Math.sin(angle)
      const h = (rng() - .28) * .083
      coords.push(v.x, v.y, v.z, v.x + dx*.5 - dz*.42, v.y+h*.52+.012,
        v.z+dz*.5+dx*.42, v.x+dx, v.y+h, v.z+dz)
      const k = .39 + rng() ** 4 * 3.45
      for (const light of [.38, .9, 1.15])
        shades.push(.19*k*light,.285*k*light,.032*k*light)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('color', new T.Float32BufferAttribute(shades,3))
  geo.computeVertexNormals()
  const leaves = new T.InstancedMesh(geo, new T.MeshLambertMaterial({
    vertexColors:true, side:T.DoubleSide,
  }),tree.count)
  leaves.instanceMatrix.copy(tree.instanceMatrix)
  return leaves
}

export function sunsetFinish(scene: T.Group, compact: boolean) {
  const clean: (() => void)[] = []
  const rng = random(882)
  const lights: number[] = []
  const trees: T.InstancedMesh[] = []
  scene.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    const parent = o.parent?.name
    if (parent === 'PathwayGlow') {
      const pos = o.geometry.attributes.position
      for (let i=0; i<pos.count; i+=2) lights.push(pos.getX(i),pos.getY(i),pos.getZ(i))
      return
    }
    const old = o.material, m = old.clone()
    o.material = m
    clean.push(() => { o.material = old; m.dispose() })
    if (o.name === 'Mountain' || parent === 'Rocks') stone(m)
    if (parent === 'Trees' || parent === 'Bushes' || parent === 'Grass') {
      m.color.setRGB(.23,.42,.25)
      if (parent === 'Trees' && o instanceof T.InstancedMesh) trees.push(o)
    }
    if (o.name === 'Staircase') {
      m.color.setRGB(1.45,1.1,.74)
      m.emissive.set('#542100')
    }
    if (o.name === 'Rajagopuram') {
      m.normalScale.setScalar(1.65)
      m.color.setRGB(.93,.78,.71)
    }
    if (o.name === 'CompoundWalls' || o.name === 'Courtyard') {
      m.color.setRGB(.58,.54,.5)
      m.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 masonry;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\nmasonry=position;')
        shader.fragmentShader = 'varying vec3 masonry;\n' + shader.fragmentShader.replace(
          '#include <color_fragment>', `
          #include <color_fragment>
          vec2 uvStone = vec2(masonry.x+masonry.z,masonry.y)*vec2(2.3,7.);
          uvStone.x += mod(floor(uvStone.y),2.)*.5;
          vec2 joint = abs(fract(uvStone)-.5);
          float rough = fract(sin(dot(floor(masonry*175.),vec3(13.17,7.12,32.85)))*1389.);
          float seam = smoothstep(.44,.5,max(joint.x,joint.y));
          diffuseColor.rgb *= (.74+.37*rough-.25*seam)*mix(.54,1.,smoothstep(4.04,4.7,masonry.y));
          `)
      }
    }
  })
  for (const tree of trees) {
    const leaves = sprays(tree,rng,compact)
    if (!leaves) continue
    tree.add(leaves)
    clean.push(() => {
      leaves.removeFromParent()
      leaves.geometry.dispose()
      if (!Array.isArray(leaves.material)) leaves.material.dispose()
      leaves.dispose()
    })
  }
  const route = scene.getObjectByName('PathwayGlow')
  if (route && lights.length) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(lights,3))
    const mat = new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending,
      vertexShader:`void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(length(modelMatrix[0].xyz)*42.,10.,56.);
      }`,
      fragmentShader:`void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.42,.067,.069*exp(-21.*d*d)+.51*exp(-680.*d*d));
      }`,
    })
    const points = new T.Points(geo,mat)
    route.add(points)
    clean.push(() => { points.removeFromParent(); mat.dispose(); geo.dispose() })
  }
  return () => clean.forEach(fn => fn())
}
