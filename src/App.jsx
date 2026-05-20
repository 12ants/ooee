import { Suspense, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useControls, button, Leva } from 'leva'
import * as THREE from 'three'

/* ─── Scene Object ─────────────────────────────────────────────────────────── */

function RotatingCube() {
  const meshRef = useRef()
  const [hovered, setHovered] = useState(false)

  const { color, speed, scale } = useControls({
    color: '#61dafb',
    speed: { value: 1, min: 0, max: 5, step: 0.1 },
    scale: { value: 1, min: 0.1, max: 3, step: 0.1 },
  })

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += delta * speed * 0.3
      meshRef.current.rotation.y += delta * speed
    }
  })

  return (
    <mesh
      ref={meshRef}
      scale={scale}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={hovered ? '#ff6b6b' : color} metalness={0.5} roughness={0.2} />
    </mesh>
  )
}

/* ─── Camera rig ───────────────────────────────────────────────────────────── */

function CameraRig() {
  const ref = useRef()
  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.05
    }
  })
  return (
    <group ref={ref}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 5, 5]} intensity={1} />
      <pointLight position={[-5, -5, -5]} intensity={0.5} color="#ff6b6b" />
      <RotatingCube />
    </group>
  )
}

/* ─── Dev overlay ──────────────────────────────────────────────────────────── */

function DevStats() {
  return (
    <mesh position={[0, -2, 0]}>
      <planeGeometry args={[6, 0.5]} />
      <meshBasicMaterial color="#111118" transparent opacity={0.8} />
    </mesh>
  )
}

/* ─── App ──────────────────────────────────────────────────────────────────── */

export default function App() {
  return (
    <>
      <Leva collapsed />
      <div id="r3f-root">
        <Canvas
          camera={{ position: [0, 0, 5], fov: 50 }}
          dpr={[1, 2]}
          gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }}
        >
          <color attach="background" args={['#111118']} />
          <fog attach="fog" args={['#111118', 8, 20]} />
          <Suspense fallback={null}>
            <CameraRig />
          </Suspense>
        </Canvas>
      </div>
    </>
  )
}
