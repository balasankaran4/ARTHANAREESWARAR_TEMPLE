import * as T from 'three'
import { batch, solid, group, lit, basic, random, halo, smooth } from './build'

export function MountainModel(
  p: T.Group,
  map: T.Texture,
  glow: T.Texture,
  tree: T.Texture,
  replacements: { mountain: boolean; vegetation: boolean; rocks: boolean },
) {
  // Relief grid with a sloped front face, rising towards the plateau.
  const geo = new T.PlaneGeometry(11.8, 6.4, 128, 80)
  const pos = geo.attributes.position
  const r = random(373)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(
      i,
      (3 - y) * 0.46 +
        0.13 * Math.sin(5 * x + y) * Math.cos(y * 3) +
        0.07 * r(),
    )
  }
  geo.computeVertexNormals()
  const ground = group(p),
    foliage = group(p),
    stones = group(p)
  ground.visible = !replacements.mountain
  foliage.visible = !replacements.vegetation
  stones.visible = !replacements.rocks
  const terrain = new T.MeshBasicMaterial({
    map,
    alphaTest: 0.42,
    side: T.DoubleSide,
  })
  solid(ground, geo, terrain, 2.4, -0.52, 0, 1, 1, 1)
  // A receding ridge supports the west colonnade and continues beyond the right crop.
  solid(ground, geo, terrain, 1.16, -0.67, -0.58, 0.95, 1, 1)
  solid(ground, geo, terrain, 9.79, -2.25, -1.32, -1.23, 1, 1)
  solid(ground, geo, terrain, 1.98, -4, -2.35, 1.45, 1, 1)
  const clusters = batch(
    foliage,
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: tree, alphaTest: 0.44 }),
    40,
  )
  for (const [x, y, z, w] of [
    [2.26, 2.29, 0.23, 1.41],
    [5.91, 2.43, 0.17, 1.11],
    [6.72, 2.13, 0.21, 1.06],
    [1.54, 1.6, 0.55, 0.95],
    [1.01, 1.13, 1.1, 0.72],
    [2.34, 1.53, 1.12, 0.67],
    [3.89, 1.84, 1.15, 0.55],
    [2.04, 0.84, 1.42, 0.49],
    [0.93, 0.41, 1.73, 0.94],
    [0.49, -0.71, 2.08, 0.75],
    [-0.82, -0.01, 2.32, 1.48],
    [-1.85, -0.97, 2.53, 0.99],
    [5.58, -0.58, 2.12, 1.48],
    [6.66, -0.35, 1.82, 0.88],
    [4.81, -1.49, 2.42, 1.17],
    [3.32, -0.43, 2.33, 0.82],
    [2.86, -1.04, 2.64, 0.78],
    [1.88, -1.67, 3.02, 1.19],
    [-0.25, -1.05, 3.24, 1.48],
    [-0.92, -1.67, 3.31, 1],
    [3.44, 0.86, 1.44, 0.61],
  ])
    clusters(x, y, z, w, w, 1)
  const rock = batch(
    stones,
    new T.DodecahedronGeometry(1, 1),
    lit('#ffffff'),
    110,
  )
  const leaves = batch(
    foliage,
    new T.IcosahedronGeometry(1, 1),
    lit('#ffffff'),
    850,
  )
  const trunk = batch(
    foliage,
    new T.CylinderGeometry(0.45, 1, 1, 6),
    lit('#4d301b'),
    70,
  )
  const shadows = batch(
    p,
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: glow,
      color: 0x120d0b,
      transparent: true,
      depthWrite: false,
    }),
    70,
  )
  for (let i = 0; i < 66; i++) {
    const y = r() * 3.5 - 1.8,
      x = 3.1 + (y - 2.3) * 0.77 + (r() - 0.27) * (3.6 - y * 0.65)
    const z = (2.5 - y) * 0.46 + 0.06,
      s = 0.06 + r() * 0.13
    if (i % 3 === 0 ? stones.visible : foliage.visible)
      shadows(x, y - 0.04, z + 0.23, s * 4, s, 1)
    if (i % 3 === 0) {
      rock(x, y, z, s * 1.2, s * 0.7, s, '#65584d', r())
      continue
    }
    trunk(x, y + s * 0.48, z, s * 0.1, s, s * 0.1)
    for (let j = 0; j < 12; j++) {
      const dx = r() - 0.5
      leaves(
        x + dx * s * 1.9,
        y + s * (1.15 - dx * dx * 2 + r() * 0.35),
        z + r() * 0.13,
        s * 0.45,
        s * 0.31,
        s * 0.46,
        j % 4 ? '#454920' : '#899343',
      )
    }
  }
}

export function TempleModel(
  p: T.Group,
  tower: T.Texture,
  glow: T.Texture,
  temple: boolean,
  gopuram: boolean,
  cinematic: boolean,
) {
  const g = group(p, 4.22, 2.26, 0.23)
  const box = batch(g, new T.BoxGeometry(), lit('#ffffff'), 340)
  const stone = '#ae8465',
    dark = '#513528',
    gold = '#d09857'
  if (!temple) {
    box(0, -0.035, 0, 2.97, 0.21, 0.93, dark)
    for (let row = 0; row < 4; row++)
      box(0, -0.113 + row * 0.053, 0, 3.05, 0.014, 0.95, stone)
    box(0, 0.04, 0, 3.17, 0.12, 0.93, dark)
    box(0, 0.12, 0, 3.05, 0.06, 0.89, stone)
    box(0, 0.28, 0, 2.89, 0.3, 0.56, dark)
    box(0, 0.46, 0, 3.03, 0.07, 0.72, stone)
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.14
      box(x, 0.29, 0.37, 0.053, 0.35, 0.086, stone)
      box(x, 0.17, 0.37, 0.093, 0.073, 0.106, stone)
      box(x, 0.486, 0.37, 0.1, 0.018, 0.136, stone)
      box(x, 0.41, 0.37, 0.1, 0.06, 0.12, gold)
      box(x, 0.53, 0.29, 0.05, 0.1, 0.05, gold)
    }
  }
  if (gopuram) return
  for (let i = 0; i < 7; i++) {
    const w = 0.99 - i * 0.083,
      y = 0.55 + i * 0.175
    box(0, y, 0, w, 0.18, w * 0.83, stone)
    box(0, y + 0.08, 0, w + 0.025, 0.04, w * 0.85, dark)
    for (let j = -4; j <= 4; j++)
      box(j * w * 0.11, y, w * 0.43, 0.045, 0.17, 0.075, gold)
  }
  if (!cinematic) return
  // Individually cut facade courses sit on the stepped masonry.
  for (let i = 0; i < 10; i++) {
    const face = new T.PlaneGeometry(1.31, 0.182)
    const uv = face.attributes.uv
    for (let j = 0; j < uv.count; j++) uv.setY(j, (i + uv.getY(j)) / 10)
    solid(
      g,
      face,
      new T.MeshBasicMaterial({ map: tower, alphaTest: 0.42 }),
      0,
      0.091 + i * 0.181,
      0.61 - i * 0.015,
      1,
      1,
      1,
    )
  }
  solid(
    g,
    new T.PlaneGeometry(),
    halo(glow, '#ff780c'),
    0,
    0.16,
    0.64,
    0.98,
    0.88,
    1,
  )
}

export function WindingStaircase(p: T.Group, glow: T.Texture) {
  const route = new T.CatmullRomCurve3(
    [
      [0.86, -2.36],
      [0.57, -1.48],
      [2.62, -0.24],
      [1.65, 0.52],
      [3.39, 1.24],
      [3, 1.66],
      [4.22, 2.32],
    ].map(([x, y]) => new T.Vector3(x, y, 0.92 + (2.32 - y) * 0.52)),
  )
  const count = 96
  const stone = batch(
    p,
    new T.BoxGeometry(),
    lit('#926243'),
    4 * count + 2 * Math.ceil(count / 6),
  )
  const litSteps = batch(p, new T.BoxGeometry(), basic('#ffffff'), 360)
  const bloom = batch(
    p,
    new T.PlaneGeometry(),
    halo(glow, '#ff7906', 0.31),
    120,
  )
  let lights: T.InstancedMesh, halos: T.InstancedMesh
  for (let i = 0; i < count; i++) {
    const u = i / count,
      { x, y, z } = route.getPointAt(u),
      w = 0.65 - u * 0.45
    stone(x, y - 0.041, z - 0.084, w, 0.221, 0.338)
    stone(x, y + 0.04, z + 0.09, w, 0.022, 0.06)
    lights = litSteps(x, y + 0.05, z + 0.125, w, 0.014, 0.014, '#ffdc84')
    for (const side of [-1, 1]) {
      const a = x + w * 0.5 * side
      stone(a, y + 0.06, z, 0.051, 0.14, 0.092)
      litSteps(a, y + 0.115, z + 0.06, 0.047, 0.044, 0.03, '#ff9a26')
      if (i % 6 === 0) {
        stone(a, y + 0.16, z, 0.062, 0.29, 0.07)
        litSteps(a, y + 0.234, z + 0.043, 0.033, 0.147, 0.02, '#fff4b9')
      }
    }
    halos = bloom(x, y + 0.085, z + 0.19, w * 1.6, 0.29, 1)
  }
  return (time: number) => {
    const n = smooth(time - 5)
    lights.count = Math.floor(n * 320)
    halos.count = Math.floor(n * count)
  }
}
