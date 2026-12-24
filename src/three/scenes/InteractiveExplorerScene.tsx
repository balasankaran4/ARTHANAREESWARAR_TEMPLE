import { useLayoutEffect, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import * as T from 'three'
import type { TempleAsset } from '../assets/RealTempleEnvironment'
import { useRenderProfile } from '../useRenderProfile'

const angles = {
  default: [.42, .64, 1],
  front: [0, .08, 1],
  side: [1, .08, 0],
  rear: [0, .08, -1],
  top: [0, 1, .001],
}
export type Angle = keyof typeof angles

// Fit against projected vertices, including all GPU instances. A box alone
// adds empty space above the slopes and underestimates depth on the approach.
function distanceFor(asset: TempleAsset, camera: T.PerspectiveCamera, sphere: T.Sphere, shift: number) {
  const tangent = Math.tan(T.MathUtils.degToRad(camera.fov / 2))
  const transform = new T.Matrix4()
  const instance = new T.Matrix4()
  const point = new T.Vector3()
  let distance = sphere.radius
  asset.scene.traverse(node => {
    if (!(node instanceof T.Mesh)) return
    const positions = node.geometry.getAttribute('position')
    const count = node instanceof T.InstancedMesh ? node.count : 1
    for (let i = 0; i < count; i++) {
      transform.multiplyMatrices(camera.matrixWorldInverse, node.matrixWorld)
      if (node instanceof T.InstancedMesh) {
        node.getMatrixAt(i, instance)
        transform.multiply(instance)
      }
      for (let j = 0; j < positions.count; j++) {
        point.fromBufferAttribute(positions, j).applyMatrix4(transform)
        const vertical = Math.abs(point.y) / (point.y < 0 ? .75 + Math.min(.135, shift) : .82 - shift)
        const horizontal = Math.abs(point.x) / (camera.aspect * .86)
        distance = Math.max(distance, point.z + Math.max(vertical, horizontal) / tangent)
      }
    }
  })
  return distance
}

export function InteractiveExplorerScene({ asset, loaded, view: viewRef, angle = 'default', diagnostic = false }: {
  asset: TempleAsset
  loaded?: () => void
  view: RefObject<OrbitControls | null>
  angle?: Angle
  diagnostic?: boolean
}) {
  const { get, gl, size } = useThree()
  const { animate } = useRenderProfile()
  useLayoutEffect(() => {
    const { camera } = get()
    if (!(camera instanceof T.PerspectiveCamera)) return
    const sphere = asset.bounds.getBoundingSphere(new T.Sphere())
    const direction = new T.Vector3(...angles[angle]).normalize()
    camera.aspect = size.width / size.height
    camera.position.copy(sphere.center)
    camera.lookAt(sphere.center.clone().sub(direction))
    camera.updateMatrixWorld()
    // Reserve room above the toolbar without moving the orbit pivot.
    const shift = diagnostic || camera.aspect < 1 ? 0 : .218
    camera.setViewOffset(size.width, size.height, 0, shift * size.height / 2, size.width, size.height)
    const distance = distanceFor(asset, camera, sphere, shift)
    camera.position.addScaledVector(direction, distance)
    camera.near = sphere.radius / 150
    camera.far = 12 * distance
    camera.updateProjectionMatrix()
    const controls = new OrbitControls(camera, gl.domElement)
    controls.target.copy(sphere.center)
    controls.minPolarAngle = .001
    controls.maxPolarAngle = Math.PI / 2 - .025
    controls.minDistance = sphere.radius * .45
    controls.maxDistance = distance * 3
    controls.enableDamping = animate
    controls.update()
    controls.saveState()
    viewRef.current = controls
    loaded?.()
    return () => {
      controls.dispose()
      viewRef.current = null
    }
  }, [get, gl, asset, size.width, size.height, viewRef, angle, loaded, animate, diagnostic])
  useFrame(() => viewRef.current?.update())
  return <>
    <color attach="background" args={[diagnostic ? '#51565b' : '#021c21']} />
    <hemisphereLight args={['#fffaf2', '#b5ada3', 1.75]} />
    <directionalLight position={[-6, 10, 6]} intensity={2.4} color="#fff2db" />
    <directionalLight position={[4, 4, -6]} intensity={1.25} />
    <primitive object={asset.scene} dispose={null} />
  </>
}
