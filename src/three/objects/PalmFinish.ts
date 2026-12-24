import * as T from 'three'
import { random } from './build'

// Contemporary title for the guide, not a transcription of a historic leaf.
const heading = 'அருள்மிகு அர்த்தநாரீஸ்வரர் திருக்கோயில்'
const place = 'திருச்செங்கோடு'

function incise(source: T.Texture, compact: boolean) {
  const canvas = document.createElement('canvas')
  const w = canvas.width = 3072
  const h = canvas.height = 408
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.flipY = source.flipY
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  function draw() {
    ctx.drawImage(source.image as CanvasImageSource, 0, 0, w, h)
    const grain = random(430)
    for (let i = 0; i < 1440; i++) {
      ctx.fillStyle = grain() < .5 ? 'rgba(70,27,3,.095)' : 'rgba(255,222,145,.12)'
      ctx.fillRect(grain() * w, grain() * h, 15 + grain() * 545, .4 + grain() * 1.8)
    }
    ctx.font = `550 ${compact ? 53 : 63}px "Noto Serif Tamil Variable", serif`
    const center = compact ? 1390 : 1640
    const span = compact ? 1010 : 1590
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const [index, text] of [heading, place].entries()) {
      const y = 157 + 94 * index
      ctx.fillStyle = '#ffdc967d'
      ctx.fillText(text, center, y + 2, span)
      ctx.fillStyle = '#42210cdb'
      ctx.fillText(text, center, y, span)
    }
    const shade = ctx.createLinearGradient(0, 0, w, 0)
    for (const [x, a] of [[0,.4],[.144,0],[.181,.27],[.204,.75],[.239,.31],[.26,0],[.895,0],[1,.4]]) {
      shade.addColorStop(x, 'rgba(42,16,2,' + a + ')')
    }
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, w, h)
    map.needsUpdate = true
  }
  draw()
  let active = true
  void document.fonts.load('550 67px "Noto Serif Tamil Variable"', heading).then(() => {
    if (active) draw()
  })
  map.addEventListener('dispose', () => { active = false })
  return map
}

// Work on cloned geometry and materials only. Cached GLTF textures are shared.
export function finishPalm(bundle: T.Object3D, compact: boolean) {
  const resources: { dispose(): void }[] = []
  bundle.traverse(node => {
    if (!(node instanceof T.Mesh) || !(node.material instanceof T.MeshStandardMaterial)) return
    const m = node.material.clone()
    node.material = m
    resources.push(m)
    if (m.name === 'DecorativeSurface' && m.map) {
      m.map = incise(m.map, compact)
      resources.push(m.map)
      m.color.setRGB(1.38,1.12,.98)
      m.bumpMap = m.map
      m.bumpScale = .00048
      m.roughness = .81
    } else if (m.name.startsWith('Jute')) {
      m.color.multiplyScalar(m.name === 'Jute umber' ? .31 : 1.45)
      m.roughness = .78
    } else {
      const geo = node.geometry.clone()
      node.geometry = geo
      resources.push(geo)
      const pos = geo.attributes.position
      const rgb = new Float32Array(pos.count * 3)
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i)
        const layer = Math.round((y - .00066 * Math.sin(21 * (x + .124))) / .000701)
        const shade = (.75 + .86 * Math.cos(layer * 2.65) + .25 * Math.sin(1.26 * layer + x * 13)) *
          (1 - .55 * Math.exp(-(((x + .124) / .018) ** 2)))
        rgb.set([shade, shade * .92, shade * .76], 3 * i)
      }
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
      m.vertexColors = true
    }
  })
  return () => resources.forEach(r => r.dispose())
}
