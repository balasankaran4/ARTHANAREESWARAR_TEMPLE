import { useLayoutEffect, useRef, useState, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RealTempleEnvironment, type TempleAsset } from '../three/assets/RealTempleEnvironment'
import { InteractiveExplorerScene, type Angle } from '../three/scenes/InteractiveExplorerScene'
import { WebGLBoundary } from '../three/WebGLBoundary'

function Metrics({asset, report}: {asset: TempleAsset, report: (text: string) => void}) {
  const last = useRef(0)
  useLayoutEffect(() => { last.current = 0 }, [asset])
  useFrame(({gl}) => {
    const calls = gl.info.render.calls
    if (!calls || calls === last.current) return
    last.current = calls
    const dimensions = asset.bounds.getSize(new Vector3()).toArray().map(n => n.toFixed(2))
    report(['Loaded · ' + asset.filename, asset.meshes + ' meshes · ' + asset.triangles.toLocaleString('en') + ' triangles',
      asset.materials.size + ' loaded materials · ' + calls + ' draw calls', dimensions.join(' × ') + ' m'].join('\n'))
  })
  return null
}

export default function ModelTest() {
  const view = useRef<OrbitControls | null>(null)
  const [angle, setAngle] = useState<Angle>('default')
  const [grid, toggleGrid] = useState(false)
  const [wire, toggleWire] = useState(false)
  const [stats, report] = useState('Loading assembly…')
  return <main className="relative h-dvh bg-neutral-700">
    <WebGLBoundary fallback={<p>WebGL unavailable</p>}>
      <Canvas camera={{fov:38}} dpr={1} flat>
        <Suspense fallback={null}>
          <RealTempleEnvironment wireframe={wire}>{asset => <>
            <InteractiveExplorerScene asset={asset} view={view} angle={angle} diagnostic />
            <Metrics asset={asset} report={report} />
          </>}</RealTempleEnvironment>
          {grid && <gridHelper args={[32,32]} />}
        </Suspense>
      </Canvas>
    </WebGLBoundary>
    <section className="absolute top-3 left-3 rounded bg-black/70 p-3 text-sm text-white">
      <output className="whitespace-pre-line">{stats}</output>
      <div className="mt-2 grid grid-cols-2 gap-1">
        {(['front','side','rear','top'] as const).map(a =>
          <button key={a} className="cursor-pointer bg-white/10 p-2 capitalize" onClick={() => angle === a ? view.current?.reset() : setAngle(a)}>{a}</button>)}
        <label><input type="checkbox" checked={grid} onChange={() => toggleGrid(!grid)} /> Grid</label>
        <label><input type="checkbox" checked={wire} onChange={() => toggleWire(!wire)} /> Wireframe</label>
        <button className="col-span-2 cursor-pointer bg-white/10 p-2" onClick={() => angle === 'default' ? view.current?.reset() : setAngle('default')}>Reset camera</button>
      </div>
    </section>
  </main>
}
