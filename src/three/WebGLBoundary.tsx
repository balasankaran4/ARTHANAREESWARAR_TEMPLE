import { Component, type ReactNode } from 'react'
import { useRendering } from '../state/rendering'

type Props = { children: ReactNode, fallback: ReactNode }

class SceneBoundary extends Component<Props> {
  state = { error: '' }

  static getDerivedStateFromError(error: Error) {
    return { error: error.message || String(error) }
  }

  componentDidCatch(error: Error) {
    console.error('Scene failed', error)

  }

  render() {
    if (!this.state.error) return this.props.children
    return <div role="alert" className="absolute inset-0 z-50 grid place-content-center bg-midnight p-8">
      <strong>Unable to load the temple scene</strong>
      {import.meta.env.DEV && <pre className="whitespace-pre-wrap">{this.state.error}</pre>}
      <button onClick={() => location.reload()}>Retry</button>
    </div>
  }
}

export function WebGLBoundary(props: Props) {
  const available = useRendering(state => state.available)
  return available ? <SceneBoundary {...props} /> : props.fallback
}
