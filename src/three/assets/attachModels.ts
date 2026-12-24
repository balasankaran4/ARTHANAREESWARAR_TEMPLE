import { clone } from 'three/addons/utils/SkeletonUtils.js'
import type { Group } from 'three'
import type { Models } from './Models'
// Detach cloned roots before disposing fallback geometry. Cached GLTF resources stay shared.
export function attachModels(models: Models, front: Group) {
  const instances: Group[] = []
  for (const key of Object.keys(models) as (keyof Models)[]) {
    const source = models[key]
    if (!source) continue
    const node = clone(source) as Group
    front.add(node)
    instances.push(node)
  }
  return () => instances.forEach((node) => node.removeFromParent())
}
