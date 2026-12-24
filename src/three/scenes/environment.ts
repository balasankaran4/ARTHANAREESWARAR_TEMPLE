import { finishPalm } from '../objects/PalmFinish'
import * as T from 'three'
import { group, glowTexture, smooth } from '../objects/build'
import {
  SkyEnvironment,
  SunsetGlow,
  AtmosphericMist,
  GoldenParticles,
  SceneLighting,
} from '../objects/Sky'
import { WoodenDoors, PalmLeafManuscript } from '../objects/Foreground'

import { useLoader, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { attachModels } from '../assets/attachModels'
import type { Models } from '../assets/Models'
import { useRendering } from '../../state/rendering'

function build(textures: T.Texture[], models: Models, portrait: boolean) {
  const [sky, wood, door] = textures
  textures.forEach((tex) => {
    tex.colorSpace = T.SRGBColorSpace
  })
  const root = new T.Group(),
    glow = glowTexture()
  const stage = group(root)
  const world = group(stage),
    skyGroup = group(world),
    front = group(stage)
  const release = attachModels(models, front)
  const clouds = SkyEnvironment(skyGroup, sky)
  SunsetGlow(skyGroup, glow)
  const gateLight = SceneLighting(root)
  const mist = AtmosphericMist(world)
  const particles = GoldenParticles(world, glow)
  const book =
    !models.olachuvadi ? PalmLeafManuscript(front, wood) : null
  const doors =
    !models['temple-doors'] ? WoodenDoors(front, door) : null
  const hinges = ['DoorLeft', 'DoorRight'].map((name) => {
    const node = front.getObjectByName(name)
    return node ? { node, start: node.rotation.y } : null
  })
  const manuscript = front.getObjectByName('Olachuvadi')
  const releaseFinish = manuscript && finishPalm(manuscript, portrait)
  const holder = group(root)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `varying vec2 st;
        void main(){ st = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 st;
        void main(){
          vec2 falloff = smoothstep(vec2(.34, .02), vec2(.5), abs(st - .5));
          gl_FragColor = vec4(.0,.025,.03,.9*(1.-falloff.x)*(1.-falloff.y));
        }`,
    }),
  )
  root.add(shadow)
  const tips: number[][] = []
  if (manuscript) {
    // Move the cloned GLTF scene, never the cached source or separate leaves.
    const instance = manuscript.parent!
    holder.add(instance)
    manuscript.traverse((node) => {
      if (node instanceof T.Mesh && node.morphTargetInfluences)
        tips.push(node.morphTargetInfluences)
    })
  }
  function animateProps(
    time: number,
    mobile: boolean,
    aspect: number,
    animate: boolean,
    centerX: number,
    scale: number,
    baseY: number,
    depth: number,
  ) {
    doors?.(time, mobile)
    gateLight.position.set(centerX - 1.56 * scale, baseY + 4.45 * scale, depth + 4.35 * scale)
    gateLight.intensity = mobile ? 0 : 2.1 * smooth((time - 4.45) / .75)
    hinges.forEach((h, i) => {
      if (h)
        h.node.rotation.y =
          h.start + (i === 0 ? 1 : -1) * 1.257 * smooth((time - 2) / 1.5)
    })
    if (manuscript) {
      const scale = mobile
        ? Math.max(11, aspect * 28)
        : Math.min(38, aspect * 18.6)
      holder.scale.setScalar(scale)
      holder.rotation.set(
        mobile ? 0.79 : 0.65,
        0.025,
        mobile ? -0.065 : -0.088,
        'ZYX',
      )
      const x = mobile ? 0.124 * scale - 2.65 * aspect : 0
      holder.position.set(
        x,
        (mobile ? -3.1 - 0.065 * x : -3.08) - 3.6 * (1 - smooth(time - 1)),
        5.43,
      )
      shadow.scale.set(scale * .484, .048 * scale, 1)
      shadow.position.set(x, holder.position.y - .023 * scale, 4.52)
      shadow.rotation.z = holder.rotation.z
      const lift = animate
        ? smooth((time - 1.35) / 0.95) * (1 - smooth((time - 2.3) / 1.35))
        : 0
      for (const weights of tips) weights[0] = lift
    }
  }
  function dispose() {
    releaseFinish?.()
    release()
    root.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points) {
        o.geometry.dispose()
        o.material.dispose()
        if (o.material.map && !textures.includes(o.material.map))
          o.material.map.dispose()
        if (o instanceof T.InstancedMesh) o.dispose()
      }
    })
    glow.dispose()
  }
  return {
    root,
    stage,
    world,
    skyGroup,
    front,
    clouds,
    mist,
    particles,
    book,
    animateProps,
    dispose,
  }
}

export function useEnvironment(
  models: Models,
  loaded: () => void,
) {
  const textures = useLoader(T.TextureLoader, [
    import.meta.env.BASE_URL + 'art/sky.webp',
    import.meta.env.BASE_URL + 'art/wood.webp',
    import.meta.env.BASE_URL + 'art/door.webp',
  ])
  const { scene, gl, size } = useThree()
  const portrait = size.width / size.height < 1.12
  const env = useRef<ReturnType<typeof build> | null>(null)
  const disabled = useRendering((s) => s.disable)
  useLayoutEffect(() => {
    const model = build(textures, models, portrait)
    env.current = model
    scene.add(model.root)
    gl.domElement.addEventListener('webglcontextlost', disabled)
    loaded()
    return () => {
      gl.domElement.removeEventListener('webglcontextlost', disabled)
      scene.remove(model.root)
      model.dispose()
    }
  }, [textures, models, scene, gl, loaded, disabled, portrait])
  return () => env.current
}
