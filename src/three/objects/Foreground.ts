import * as T from 'three'
import { part, group, lit, batch, solid, random, smooth } from './build'

function palmTexture(wood: T.Texture) {
  const region = wood.clone()
  region.repeat.set(1, 0.49)
  region.offset.y = 0.005
  region.needsUpdate = true
  return region
}
export function PalmLeafManuscript(p: T.Group, wood: T.Texture) {
  const bundle = group(p, 0, -3.09, 5)
  bundle.rotation.set(0.5, 0.03, -0.09, 'ZYX')
  const r = random(87)
  const leaf = palmTexture(wood)
  const shape = new T.Shape()
  shape.moveTo(-7.8, -1.16)
  for (let i = 0; i <= 80; i++)
    shape.lineTo(-7.8 + i * 0.195, -1.16 + r() * 0.043)
  shape.quadraticCurveTo(8.02, -1.16, 8, -0.9)
  shape.lineTo(8, 0.95)
  shape.quadraticCurveTo(8, 1.16, 7.8, 1.16)
  for (let i = 80; i >= 0; i--)
    shape.lineTo(-7.8 + i * 0.195, 1.16 + r() * 0.05)
  shape.quadraticCurveTo(-8, 1.16, -8, 0.92)
  shape.lineTo(-8, -0.9)
  shape.quadraticCurveTo(-8, -1.16, -7.8, -1.16)
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.038,
    bevelSize: 0.009,
    bevelThickness: 0.01,
    bevelSegments: 1,
  })
  const uv = geo.attributes.uv,
    pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++)
    uv.setXY(i, pos.getX(i) / 16 + 0.5, pos.getY(i) / 3.75 + 0.55)
  geo.rotateX(-Math.PI / 2)
  const layer = batch(bundle, geo, lit('#ffffff', leaf), 20)
  for (let i = 0; i < 19; i++)
    layer(
      r() * 0.2,
      i * 0.052 - 0.5,
      r() * 0.14,
      1,
      1,
      1,
      i === 18 ? '#ffffff' : i % 2 ? '#96613e' : '#e2ab76',
      (r() - 0.5) * 0.004,
    )
  const cord = lit('#a46a39'),
    fiber = lit('#e0ac69')
  for (let k = 0; k < 10; k++) {
    const points = []
    for (let i = 0; i < 100; i++) {
      const a = (i * Math.PI) / 50
      const bend = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.38)
      points.push(
        new T.Vector3(
          -5 + k * 0.095 + 0.014 * Math.sin(a * 28 + k) + 0.26 * Math.sin(a),
          bend(Math.cos(a)) * 0.72,
          bend(Math.sin(a)) * 1.39,
        ),
      )
    }
    const curve = new T.CatmullRomCurve3(points, true)
    part(
      bundle,
      new T.Mesh(
        new T.TubeGeometry(curve, 128, k % 3 ? 0.054 : 0.036, 7, true),
        k % 3 ? cord : fiber,
      ),
    )
  }
  return bundle
}
// The door artwork has two mirrored leaves. Sample a single leaf, with its
// outer jamb at the hinge and the centre rail at the latch.
function carvedLeaf(wood: T.Texture) {
  const c = document.createElement('canvas')
  c.width = 89
  c.height = 353
  const ctx = c.getContext('2d')!
  const image = wood.image as HTMLImageElement
  ctx.drawImage(image, 0, 0, image.width / 2, image.height, 0, 0, c.width, c.height)
  const pixels = ctx.getImageData(0, 0, c.width, c.height).data
  const face = new T.PlaneGeometry(2.85, 10.6, c.width - 1, c.height - 1)
  const { position, uv } = face.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    const raised = u < .109 || u > .93 ||
      [.212, .477, .674, .8].some(h => Math.abs(h - v) < .014)
    const intensity = (pixels[i * 4] * .55 + pixels[i * 4 + 1] * .45) / 255
    position.setZ(i, .02 + .125 * intensity + (raised ? .042 : 0))
    uv.setX(i, u / 2)
  }
  face.computeVertexNormals()
  return face
}

export function WoodenDoors(p: T.Group, wood: T.Texture) {
  const carving = carvedLeaf(wood)
  const teak = new T.MeshStandardMaterial({
    map: wood, color: '#ae998d', bumpMap: wood, bumpScale: .038, roughness: .56,
  })
  const brass = new T.MeshStandardMaterial({
    color: '#b0874e', metalness: .42, roughness: .34,
  })
  const bronze = new T.MeshStandardMaterial({
    color: '#80502a', metalness: .38, roughness: .47,
  })
  const dark = lit('#32190f')
  const pivots = [-1, 1].map(side => {
    const pivot = group(p, 8 * side, 0, 10)
    const panel = group(pivot)
    panel.scale.x = -side * 1.08
    part(panel, new T.Mesh(carving, teak), 1.425, 0, 0)
    solid(panel, new T.BoxGeometry(), dark, 1.425, 0, -.14, 2.85, 10.6, .31)
    const boss = batch(panel, new T.SphereGeometry(1, 18, 12), brass, 32)
    const rim = batch(panel, new T.TorusGeometry(1, .13, 6, 24), bronze, 32)
    const beading = batch(panel, new T.CylinderGeometry(1, 1, 1, 10), bronze, 6)
    for (const x of [.037, .296, 2.66, 2.823]) beading(x, 0, .139, .029, 10.6, .029)
    for (const x of [.15, 2.77]) {
      for (const y of [-4.16, -3.07, -2.19, -1.46, -.69, .12, 1.66, 2.76, 3.89, 4.92]) {
        rim(x, y, .131, .106, .106, .112)
        boss(x, y, .128, .091, .093, .105)
      }
    }
    for (const y of [-4.15, -2.15, -.64]) {
      rim(1.43, y, .138, .225, .225, .19)
      boss(1.43, y, .14, .17, .17, .14)
    }
    // A suspended brass ring on a stepped backplate.
    rim(2.5, .36, .19, .285, .285, .19)
    boss(2.5, .36, .18, .259, .259, .107)
    boss(2.5, .36, .313, .134, .134, .16)
    const ring = part(panel, new T.Mesh(new T.TorusGeometry(.355, .05, 14, 48), brass), 2.5, .045, .435)
    ring.rotation.x = -.12
    return pivot
  })
  return (time: number, mobile: boolean) => {
    pivots.forEach((node, i) => {
      node.rotation.y = (i ? -1 : 1) * smooth((time - 2) / 1.5) * (mobile ? 1.34 : 1.253)
      node.position.x = (i ? 1 : -1) * (mobile ? 8.37 : 8.13)
    })
  }
}
