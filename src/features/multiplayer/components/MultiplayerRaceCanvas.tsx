import { Component, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import type { GraphicsSettings } from '../../racing/renderer/config/graphicsConfig'

interface MultiplayerRaceCanvasProps {
  readonly graphicsSettings: GraphicsSettings
  readonly children: ReactNode
  readonly onCanvasClick?: () => void
}

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error) {
    console.warn('Wordpace: Multiplayer WebGL Canvas error, falling back:', error)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

export function MultiplayerRaceCanvas({
  graphicsSettings,
  children,
  onCanvasClick,
}: MultiplayerRaceCanvasProps) {
  return (
    <div className="w-full h-full relative cursor-pointer" onClick={onCanvasClick}>
      <CanvasErrorBoundary
        fallback={
          <div className="w-full h-full flex items-center justify-center bg-midnight text-amber-300 font-mono text-xs">
            WebGL rendering context lost. Switching to 2D view.
          </div>
        }
      >
        <Canvas
          shadows={graphicsSettings.shadows}
          dpr={Math.min(window.devicePixelRatio, graphicsSettings.dpr)}
          camera={{
            fov: 50,
            near: 0.1,
            far: 400,
            position: [0, 6, 8],
          }}
          gl={{
            antialias: graphicsSettings.preset !== 'low',
            powerPreference: 'high-performance',
            preserveDrawingBuffer: false,
          }}
          style={{ width: '100%', height: '100%' }}
        >
          {children}
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  )
}
