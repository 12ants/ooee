import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { Canvas } from '@react-three/fiber'
import RotatingCube from './RotatingCube'

describe('RotatingCube', () => {
  it('renders a <mesh> inside a <Canvas> without throwing', () => {
    const { container } = render(
      <Canvas>
        <RotatingCube />
      </Canvas>,
    )
    expect(container).toBeInTheDocument()
  })

  it('renders with custom props', () => {
    const { container } = render(
      <Canvas>
        <RotatingCube position={[2, 0, 0]} color="#ff6b6b" speed={2} />
      </Canvas>,
    )
    expect(container).toBeInTheDocument()
  })
})
