import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <main className="error-boundary-page">
        <section className="error-boundary-card">
          <h1>Une erreur est survenue</h1>
          <button type="button" className="primary-button" onClick={() => window.location.reload()}>Recharger</button>
        </section>
      </main>;
    }
    return this.props.children;
  }
}
