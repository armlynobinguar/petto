import { Component, type ErrorInfo, type ReactNode } from 'react';
import { PetSvg } from './PetSvg';

interface State {
  error: Error | null;
}

/** Catches render crashes so one broken page doesn't blank the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Petto crashed:', error, info.componentStack);
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    // Navigating to another page clears the error.
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container page" role="alert" style={{ alignItems: 'center', textAlign: 'center' }}>
        <PetSvg species="blobby" mood="critical" size={140} />
        <h1 style={{ fontSize: 44 }}>SOMETHING BROKE</h1>
        <p style={{ maxWidth: 480, lineHeight: 1.5 }}>This page hit an unexpected error. Your pets are fine. Try again, or head back to the zoo.</p>
        <div className="row" style={{ gap: 10, justifyContent: 'center' }}>
          <button type="button" className="btn btn--primary" onClick={() => this.setState({ error: null })}>
            TRY AGAIN
          </button>
          <a className="btn" href="/zoo">
            MY ZOO
          </a>
        </div>
      </div>
    );
  }
}
