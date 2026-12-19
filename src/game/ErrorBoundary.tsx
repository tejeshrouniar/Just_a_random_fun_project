import { Component, type ReactNode } from 'react';

interface State {
  hasError: boolean;
}

export class GameErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Car game scene error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fullscreen-state" role="alert">
          <div className="state-card">
            <h2>WebGL unavailable</h2>
            <p>Could not start the 3D renderer on this device or browser.</p>
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
