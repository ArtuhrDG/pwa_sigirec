import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, info: null };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
    this.setState({ error, info });
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-6 m-4 bg-red-50 border border-red-200 rounded-lg">
          <h2 className="text-lg font-bold text-red-800 mb-2">Error en el componente</h2>
          <p className="text-red-700 mb-2">{this.state.error.message}</p>
          <details className="text-sm text-red-600">
            <summary>Ver detalle técnico</summary>
            <pre className="mt-2 whitespace-pre-wrap">{this.state.error.stack}</pre>
          </details>
          <button type="button" onClick={() => this.setState({ error: null, info: null })} className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
            Reintentar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
