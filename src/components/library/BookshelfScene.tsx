import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { CanvasTexture, Group, MathUtils, PerspectiveCamera, SRGBColorSpace } from 'three'
import { demoShelfObjects, type LibraryDocument } from '../../content/library'

type Sample = { id: string; title: string; color: string; edge: string; tilt: number }
type Props = { books: LibraryDocument[]; ta: boolean; selected: string | null; onSelect: (id: string) => void }

function makeCoverTexture(color: string, edge: string, title: string, id: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const context = canvas.getContext('2d')
  if (!context) return null
  context.fillStyle = color
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#00000018'
  context.fillRect(0, 0, 20, canvas.height)
  context.strokeStyle = edge
  context.lineWidth = 5
  context.strokeRect(39, 40, canvas.width - 78, canvas.height - 80)
  context.fillStyle = '#fff1d6'
  context.font = '600 46px serif'
  context.textAlign = 'center'
  const lines: string[] = []
  for (const word of title.split(' ')) {
    const last = lines.length - 1
    if (last >= 0 && context.measureText(`${lines[last]} ${word}`).width < 390) lines[last] += ` ${word}`
    else lines.push(word)
  }
  lines.slice(0, 8).forEach((line, index) => context.fillText(index === 7 && lines.length > 8 ? `${line}…` : line, 256, 150 + index * 62, 400))
  context.fillStyle = edge
  context.font = '600 40px sans-serif'
  context.fillText(id, 256, 690)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function Book({ item, index, selected, onSelect }: { item: Sample; index: number; selected: boolean; onSelect: () => void }) {
  const root = useRef<Group>(null)
  const cover = useRef<Group>(null)
  const [hovered, setHovered] = useState(false)
  const texture = useMemo(() => makeCoverTexture(item.color, item.edge, item.title, item.id), [item.color, item.edge, item.title, item.id])
  const row = Math.floor(index / 4)
  const column = index % 4
  const width = 0.66 + (index % 2) * 0.05
  const height = 0.86 + (index % 3) * 0.06
  const x = (column - 1.5) * 1.15
  const y = row === 0 ? 0.58 : -0.68

  useEffect(() => () => texture?.dispose(), [texture])
  useFrame((_, delta) => {
    if (root.current) {
      root.current.position.z = MathUtils.damp(root.current.position.z, selected ? 0.32 : 0, 7, delta)
      const highlight = selected || hovered ? 1.045 : 1
      root.current.scale.setScalar(MathUtils.damp(root.current.scale.x, highlight, 9, delta))
    }
    if (cover.current) cover.current.rotation.y = MathUtils.damp(cover.current.rotation.y, selected ? 2.18 : 0, 6, delta)
  })

  return <group ref={root} position={[x, y, 0]} rotation={[0, item.tilt, 0]} onClick={event => { event.stopPropagation(); onSelect() }} onPointerOver={event => { event.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHovered(false); document.body.style.cursor = '' }}>
    <mesh castShadow receiveShadow position={[0, 0, 0]}><boxGeometry args={[width - 0.035, height - 0.045, 0.15]}/><meshStandardMaterial color="#e3d1ab" roughness={0.94}/></mesh>
    <mesh castShadow position={[0, 0, -0.095]}><boxGeometry args={[width, height, 0.035]}/><meshStandardMaterial color={item.color} roughness={0.84}/></mesh>
    <mesh castShadow position={[-width / 2 + 0.014, 0, -0.01]}><boxGeometry args={[0.035, height, 0.19]}/><meshStandardMaterial color={item.edge} roughness={0.72}/></mesh>
    <group ref={cover} position={[-width / 2 + 0.03, 0, 0.085]}>
      <mesh castShadow receiveShadow position={[width / 2 - 0.03, 0, 0]}>
        <boxGeometry args={[width - 0.03, height, 0.035]}/>
        <meshStandardMaterial color="#fff1d6" map={texture ?? undefined} roughness={0.72} metalness={0.04}/>
      </mesh>
    </group>
  </group>
}

function ShelfStructure() {
  return <group>
    <mesh castShadow receiveShadow position={[0, -1.22, 0]}><boxGeometry args={[5.65, 0.18, 0.7]}/><meshStandardMaterial color="#4a2a1b" roughness={0.56}/></mesh>
    <mesh castShadow receiveShadow position={[0, 0.0, 0]}><boxGeometry args={[5.65, 0.18, 0.7]}/><meshStandardMaterial color="#5b351f" roughness={0.55}/></mesh>
    {[-2.72, 2.72].map(x => <mesh key={x} castShadow receiveShadow position={[x, -0.05, 0]}><boxGeometry args={[0.2, 2.6, 0.72]}/><meshStandardMaterial color="#402518" roughness={0.58}/></mesh>)}
    {[-1.17, 0.05, 1.27].map(y => <mesh key={y} receiveShadow position={[0, y, -0.34]}><boxGeometry args={[5.25, 0.025, 0.025]}/><meshStandardMaterial color="#c08a4c" metalness={0.68} roughness={0.36}/></mesh>)}
  </group>
}

function CameraMotion({ selected, books }: { selected: string | null; books: LibraryDocument[] }) {
  const { camera } = useThree()
  const activeCamera = useRef(camera)
  useEffect(() => {
    if (activeCamera.current instanceof PerspectiveCamera) {
      activeCamera.current.fov = 34
      activeCamera.current.updateProjectionMatrix()
    }
  }, [camera])
  useFrame((_, delta) => {
    const targetX = selected ? ((books.findIndex(item => item.id === selected) % 4) - 1.5) * 0.15 : 0
    activeCamera.current.position.x = MathUtils.damp(activeCamera.current.position.x, targetX, 2.2, delta)
    activeCamera.current.position.y = MathUtils.damp(activeCamera.current.position.y, selected ? 0.28 : 0.24, 2.2, delta)
    activeCamera.current.position.z = MathUtils.damp(activeCamera.current.position.z, selected ? 6.8 : 7.2, 2.2, delta)
    activeCamera.current.lookAt(targetX * 0.55, 0.18, 0)
  })
  return null
}

function Scene({ books, ta, selected, onSelect }: Props) {
  return <>
    <color attach="background" args={['#092326']}/>
    <ambientLight intensity={0.65}/>
    <directionalLight position={[-3.5, 5, 4]} intensity={2.3} color="#ffe1ad" castShadow shadow-mapSize={[1024, 1024]}/>
    <pointLight position={[3.8, 2.1, 2.7]} intensity={38} distance={9} color="#ff9c4b"/>
    <pointLight position={[-3, -0.2, 1]} intensity={12} distance={7} color="#6fa6a0"/>
    <group scale={1.35}>
      <ShelfStructure/>
      {books.slice(0, 8).map((document, index) => <Book key={`${document.id}-${ta}`} item={{ ...demoShelfObjects[index % demoShelfObjects.length], id: document.id, title: ta ? document.titleTa : document.titleEn }} index={index} selected={selected === document.id} onSelect={() => onSelect(document.id)}/>)}
      <ContactShadows position={[0, -1.35, 0]} opacity={0.34} scale={7} blur={2.8} far={2.6}/>
    </group>
    <CameraMotion selected={selected} books={books}/>
  </>
}

export function BookshelfScene(props: Props) {
  return <Canvas shadows dpr={[1, 1.45]} camera={{ position: [0, 0.24, 4.7], fov: 34 }} gl={{ antialias: true, alpha: false }} aria-label="Interactive three-dimensional bookshelf">
    <Scene {...props}/>
  </Canvas>
}
