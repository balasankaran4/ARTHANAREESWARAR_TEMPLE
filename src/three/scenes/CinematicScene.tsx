import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import * as T from 'three'
import { useRenderProfile } from '../useRenderProfile'
import { useRendering } from '../../state/rendering'
import { RealTempleEnvironment } from '../assets/RealTempleEnvironment'
import { ModelsForScene } from '../assets/Models'
import { InteractiveExplorerScene } from './InteractiveExplorerScene'
import { CinematicHomeScene } from './CinematicHomeScene'

interface Props {
  clock: RefObject<{ time: number }>
  loaded: () => void
  explore: boolean
  view: RefObject<OrbitControls | null>
  marker: RefObject<HTMLButtonElement | null>
}

function Monitor() {
  const slowFrames = useRef(0)
  const limit = useRendering((s) => s.setPerformanceLimited)
  useFrame((_, delta) => {
    if (delta > 0.045) slowFrames.current++
    else slowFrames.current = Math.max(0, slowFrames.current - 1)
    if (slowFrames.current === 40) limit(true)
  })
  return null
}

export default function CinematicScene({
  explore,
  clock,
  loaded,
  marker,
  view,
}: Props) {
  const { dpr, quality } = useRenderProfile()
  return (
    <div className="stage">
      <Canvas
        key={explore ? 'explorer' : 'home'}
        orthographic={!explore}
        camera={explore ? { fov: 38, position: [0, 10, 30] } : { manual: true, position: [0, 0, 22], near: 0.1, far: 1000 }}
        dpr={Math.min(dpr, quality === 'low' ? 1.25 : 1.5)}
        gl={{ antialias: quality === 'high', toneMapping: T.NoToneMapping }}
      >
        <Monitor />
        <RealTempleEnvironment sunset={!explore}>
          {asset => explore ? (
            <InteractiveExplorerScene asset={asset} loaded={loaded} view={view} />
          ) : (
            <ModelsForScene>
              {models => <CinematicHomeScene asset={asset} models={models} loaded={loaded} marker={marker} clock={clock} />}
            </ModelsForScene>
          )}
        </RealTempleEnvironment>
      </Canvas>
    </div>
  )
}
