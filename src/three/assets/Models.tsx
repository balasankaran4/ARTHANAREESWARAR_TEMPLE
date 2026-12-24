import { useGLTF } from '@react-three/drei'
import { useMemo, type ReactNode } from 'react'

import type { Group } from 'three'

declare const __MODEL_FILES__: string[]
const all = ['olachuvadi', 'temple-doors'] as const
type Name = (typeof all)[number]
export type Models = Partial<Record<Name, Group>>
const present = all.filter((key) => __MODEL_FILES__.includes(key + '.glb'))
const empty: Models = {}
type Render = (models: Models) => ReactNode

function Loaded({
  names,
  children,
}: {
  names: readonly Name[]
  children: Render
}) {
  const files = useGLTF(names.map((name) => import.meta.env.BASE_URL + 'models/' + name + '.glb'))
  const assets = useMemo(
    () => Object.fromEntries(names.map((key, i) => [key, files[i].scene])),
    [files, names],
  )
  return children(assets)
}

export function ModelsForScene({
  children,
}: {
  children: Render
}) {
  const names = present
  return names.length ? (
    <Loaded names={names}>{children}</Loaded>
  ) : (
    children(empty)
  )
}
