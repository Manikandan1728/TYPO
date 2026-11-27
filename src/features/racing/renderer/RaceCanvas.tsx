import { Component, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import type { RaceStateSnapshot } from '../types/race.types'
import type { CameraMode, GraphicsSettings } from './config/graphicsConfig'
import { RaceScene } from './RaceScene'
import { RaceRendererFallback } from './RaceRendererFallback'

interface RaceCanvasProps {
  readonly snapshot: RaceStateSnapshot
  readonly cameraMode: CameraMode
  readonly graphicsSettings: GraphicsSettings
  readonly correctStreak?: number
  readonly isTypingError?: boolean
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
    console.warn('Wordpace: WebGL Canvas failed to render, falling back to 2D:', error)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

export function RaceCanvas({
  snapshot,
  cameraMode,
  graphicsSettings,
  correctStreak = 0,
  isTypingError = false,
  onCanvasClick,
}: RaceCanvasProps) {
  return (
    <CanvasErrorBoundary
      fallback={
        <RaceRendererFallback
          snapshot={snapshot}
          reason="WebGL context could not be initialized or crashed."
        />
      }
    >
      <div
        onClick={onCanvasClick}
        className="relative h-64 sm:h-80 w-full rounded-2xl overflow-hidden bg-midnight border border-subtle shadow-2xl cursor-text select-none"
      >
        <Canvas
          shadows={graphicsSettings.shadows}
          dpr={[1, graphicsSettings.dpr]}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            stencil: false,
            depth: true,
          }}
          camera={{ position: [0, 10, 15], fov: 48, near: 0.1, far: 300 }}
        >
          <RaceScene
            snapshot={snapshot}
            cameraMode={cameraMode}
            graphicsSettings={graphicsSettings}
            correctStreak={correctStreak}
            isTypingError={isTypingError}
          />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  )
}
