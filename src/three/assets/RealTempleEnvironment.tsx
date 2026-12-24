import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, type ReactNode } from 'react'
import * as T from 'three'
import { mediaHook } from '../../hooks/useMedia'
import { useReducedMotion } from '../../accessibility/motion'

const useCompact = mediaHook('(width < 48rem)')
const base = import.meta.env.BASE_URL

function instantiate(source: T.Group, filename: string) {
  const scene = source.clone(true)
  const materials = new Map<T.Material, T.Material>()
  const guide: T.MeshStandardMaterial[] = []
  let meshes = 0, triangles = 0
  const route = scene.getObjectByName('PathwayGlow')
  function local(m: T.Material) {
    if (!materials.has(m)) materials.set(m, m.clone())
    return materials.get(m)!
  }
  scene.traverse(node => {
    if (!(node instanceof T.Mesh)) return
    meshes++
    const count = node instanceof T.InstancedMesh ? node.count : 1
    triangles += count * (node.geometry.index ?? node.geometry.attributes.position).count / 3
    node.material = Array.isArray(node.material) ? node.material.map(local) : local(node.material)
  })
  route?.children.slice().sort((a,b) => a.name.localeCompare(b.name)).forEach(node => {
    if (node instanceof T.Mesh && node.material instanceof T.MeshStandardMaterial) {
      node.material = node.material.clone()
      guide.push(node.material)
    }
  })
  const bounds = new T.Box3().setFromObject(scene)
  if (!meshes || bounds.isEmpty()) throw new Error(filename + ' contains no visible geometry')
  return { scene, bounds, filename, meshes, triangles, materials, guide }
}

export type TempleAsset = ReturnType<typeof instantiate>

export function RealTempleEnvironment({ children, wireframe = false, sunset = false }: {
  children: (asset: TempleAsset) => ReactNode
  wireframe?: boolean
  sunset?: boolean
}) {
  const mobile = useCompact()
  const filename = mobile ? 'temple-mobile.glb' : 'temple-desktop.glb'
  const { scene } = useGLTF(base + 'models/temple/' + filename, base + 'draco/')
  const asset = useMemo(() => instantiate(scene, filename), [scene, filename])
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    if (!wireframe) return
    const lines = new T.MeshBasicMaterial({ color: '#a2f1f5', wireframe: true, transparent: true, opacity: .32, side: T.FrontSide })
    const originals = new Map<T.Mesh, T.Material | T.Material[]>()
    asset.scene.traverse(node => {
      if (node instanceof T.Mesh) {
        originals.set(node, node.material)
        node.material = lines
      }
    })
    return () => {
      originals.forEach((original, node) => { node.material = original })
      lines.dispose()
    }
  }, [asset, wireframe])
  useLayoutEffect(() => () => {
    asset.materials.forEach(m => m.dispose())
    asset.guide.forEach(m => m.dispose())
    asset.scene.traverse(o => { if (o instanceof T.InstancedMesh) o.dispose() })
  }, [asset])
  useFrame(({ clock }) => {
    const head = (clock.elapsedTime % 8) / 8 * (asset.guide.length + 4) - 2
    asset.guide.forEach((m, i) => {
      m.emissiveIntensity = (sunset ? 1.12 : .18) + (reduced ? 0 : 1.45 * Math.exp(-((i - head) ** 2)))
    })
  })
  return children(asset)
}
