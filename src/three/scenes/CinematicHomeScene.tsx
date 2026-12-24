import { useFrame } from '@react-three/fiber'
import type { TempleAsset } from '../assets/RealTempleEnvironment'
import { sunsetFinish } from '../objects/SunsetFinish'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import * as T from 'three'
import { smooth } from '../objects/build'
import { useEnvironment } from './environment'
import type { Models } from '../assets/Models'
import { useRenderProfile } from '../useRenderProfile'

export function CinematicHomeScene({
  asset,
  clock,
  loaded,
  models,
  marker,
}: {
  asset: TempleAsset
  clock: RefObject<{ time: number }>
  loaded: () => void
  models: Models
  marker: RefObject<HTMLButtonElement | null>
}) {
  const env = useEnvironment(models, loaded)
  const { animate } = useRenderProfile()
  useLayoutEffect(() => sunsetFinish(asset.scene, asset.filename.includes('mobile')), [asset])
  const elapsed = useRef(0)
  const mount = useRef<T.Group>(null)
  const anchor = asset.scene.getObjectByName('Summit') ?? asset.scene.getObjectByName('Rajagopuram') ?? asset.scene
  const projected = new T.Vector3()
  useFrame(({ camera, size, pointer, gl }, delta) => {
    const e = env()
    if (!e || !(camera instanceof T.OrthographicCamera)) return
    const time = clock.current.time
    if (animate) elapsed.current += delta
    const t = elapsed.current
    const aspect = size.width / size.height
    const mobile = aspect < 1.12
    const sy = mobile ? 0.55 : 1
    const sx = mobile ? 1.14 : 1
    e.world.scale.set(sx, sy, 1)
    e.world.position.set(mobile ? -2.13 : 0, mobile ? -1.05 : 0, 0)
    e.skyGroup.scale.set(1, mobile ? 1.93 : 1, 1)
    e.skyGroup.position.set(0, mobile ? -2.49 : 0, -9)
    const width = aspect / 1.6
    e.skyGroup.scale.x = mobile ? Math.max(.75, width) : width
    e.front.scale.set(width, 1, 1)
    e.front.position.z = 1
    // Orthographic framing needs a uniform scale change as well as depth.
    const scale = mobile ? Math.min(.35, aspect * .69) : Math.min(.66, .50 + .085 * aspect)
    const centerX = mobile ? .83 * scale : aspect * 2.12 + .8
    const baseY = mobile ? -2.61 : -2.04
    const depth = -8.25
    if (mount.current) {
      mount.current.rotation.set(mobile ? .22 : .235, mobile ? -.22 : -.405, 0)
      mount.current.scale.setScalar(scale)
      mount.current.position.set(
        centerX,
        baseY - 10 * (1 - smooth((time - 3) / 2)),
        depth,
      )
    }
    if (e.book) {
      e.book.scale.y = mobile ? 0.6 : 1
      e.book.rotation.z = mobile ? -0.054 : -0.09
      e.book.position.y =
        (mobile ? -3.25 : -3.09) - 3 * (1 - smooth(time - 1))
    }
    e.animateProps(time, mobile, aspect, animate, centerX, scale, baseY, depth)
    e.mist?.(t)
    e.clouds?.(t)
    e.particles?.(t)
    gl.domElement.style.setProperty('opacity', String(smooth(time)))
    const yaw = animate ? pointer.x * 0.012 + 0.004 * Math.sin(t * 0.22) : 0
    const angle = animate
      ? T.MathUtils.damp(camera.rotation.y, yaw, 6, delta)
      : 0
    camera.position.set(
      22 * Math.sin(angle),
      animate ? pointer.y * 0.04 : 0,
      22 * Math.cos(angle),
    )
    camera.rotation.set(0, angle, 0)
    const halfWidth = 5 * aspect
    camera.left = -halfWidth
    camera.right = halfWidth
    camera.top = 5
    camera.bottom = -5
    camera.zoom = 1
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (marker.current) {
      const a = anchor.getWorldPosition(projected).project(camera)
      marker.current.style.setProperty('left', (a.x + 1) * 50 + '%')
      marker.current.style.setProperty('top', (1 - a.y) * 50 + '%')
    }
  })
  return (
    <group ref={mount} dispose={null}>
      <primitive object={asset.scene} />
    </group>
  )
}
