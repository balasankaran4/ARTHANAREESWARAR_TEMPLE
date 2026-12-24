import * as T from 'three'

export function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
export function part<P extends T.Object3D>(
  parent: T.Object3D,
  node: P,
  x = 0,
  y = 0,
  z = 0,
) {
  node.position.set(x, y, z)
  parent.add(node)
  return node
}
export const group = (p: T.Object3D, x = 0, y = 0, z = 0) =>
  part(p, new T.Group(), x, y, z)
export function solid(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const m = part(parent, new T.Mesh(geo, mat), x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function batch(
  p: T.Object3D,
  geo: T.BufferGeometry,
  mat: T.Material,
  count: number,
) {
  const mesh = part(p, new T.InstancedMesh(geo, mat, count))
  const dummy = new T.Object3D()
  mesh.count = 0
  return (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color?: T.ColorRepresentation,
    angle = 0,
  ) => {
    if (mesh.count >= count) throw new Error('Instance capacity exceeded')
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.z = angle
    dummy.updateMatrix()
    if (color !== undefined) mesh.setColorAt(mesh.count, new T.Color(color))
    mesh.setMatrixAt(mesh.count++, dummy.matrix)
    return mesh
  }
}
export function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'white')
  g.addColorStop(0.18, '#ffffff80')
  g.addColorStop(0.53, '#ffffff22')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
export const lit = (color: string, map: T.Texture | null = null) =>
  new T.MeshStandardMaterial({ color, map, roughness: 0.78 })
export const basic = (color: string) => new T.MeshBasicMaterial({ color })
export const halo = (map: T.Texture, color: string, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    map,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
export const smooth = (n: number) => T.MathUtils.smoothstep(n, 0, 1)
