import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <div className="text-4xl">⚠️</div>
        <h1 className="mt-4 text-xl font-bold text-ink-950">Something went wrong</h1>
        <p className="mt-2 max-w-sm text-sm text-ink-500">
          An unexpected error occurred. Try reloading the page — if it keeps happening, please let us know.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 rounded-full bg-ink-950 px-6 py-2.5 font-semibold text-white hover:bg-ink-800"
        >
          Reload page
        </button>
      </div>
    );
  }
}
