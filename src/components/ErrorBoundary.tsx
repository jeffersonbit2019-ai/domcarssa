import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center">
            <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle size={40} />
            </div>
            
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Ops! Algo deu errado</h1>
            <p className="text-slate-500 mb-8 leading-relaxed">
              Ocorreu um erro inesperado na aplicação. Nossa equipe técnica já foi notificada.
            </p>

            {this.state.error && (
              <div className="mb-8 p-4 bg-slate-50 rounded-2xl text-left overflow-hidden">
                <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Detalhes do Erro</p>
                <p className="text-xs font-mono text-red-600 break-words">
                  {(() => {
                    try {
                      const parsed = JSON.parse(this.state.error.message);
                      if (parsed.error && parsed.operationType) {
                        return (
                          <>
                            <span className="block font-bold mb-1">Operação: {parsed.operationType}</span>
                            <span className="block mb-1">Caminho: {parsed.path || 'N/A'}</span>
                            <span className="block">{parsed.error}</span>
                          </>
                        );
                      }
                    } catch (e) {
                      // Not a JSON error
                    }
                    return this.state.error.message;
                  })()}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => window.location.reload()}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-all"
              >
                <RefreshCw size={18} />
                Recarregar
              </button>
              <button
                onClick={this.handleReset}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/20"
              >
                <Home size={18} />
                Início
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
