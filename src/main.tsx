console.log('Main.tsx loading...');

import React from 'react';
import './index.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './components/AuthProvider';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';

window.addEventListener('error', (event) => {
  console.error('Global error caught:', event.error);
});

console.log('Initializing QueryClient...');
const queryClient = new QueryClient();

console.log('Finding root element...');
const rootElement = document.getElementById('root');

if (!rootElement) {
  console.error('Root element not found');
} else {
  // Ensure root is empty before React mounts to prevent conflicts with manual DOM updates
  rootElement.innerHTML = '';
  
  try {
    console.log('Mounting React app...');
    const root = createRoot(rootElement);
    const renderApp = () => {
      root.render(
        <React.StrictMode>
          <QueryClientProvider client={queryClient}>
            <BrowserRouter>
              <ErrorBoundary>
                <AuthProvider>
                  <App />
                </AuthProvider>
              </ErrorBoundary>
            </BrowserRouter>
          </QueryClientProvider>
        </React.StrictMode>
      );
    };
    
    renderApp();
    console.log('React app mounted successfully.');
    
    // Remove initial loader safely
    const loader = document.getElementById('initial-loader');
    if (loader) {
      setTimeout(() => {
        loader.style.opacity = '0';
        setTimeout(() => {
          if (loader.parentNode) {
            loader.parentNode.removeChild(loader);
          }
        }, 500);
      }, 500);
    }
  } catch (err) {
    console.error('Failed to mount React app:', err);
    rootElement.innerHTML = `<div style="padding: 40px; text-align: center; font-family: sans-serif; background: #1A56DB; color: white; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;">
      <h1>Erro ao iniciar aplicativo</h1>
      <p>Ocorreu um erro crítico na inicialização.</p>
      <pre style="background: rgba(0,0,0,0.2); padding: 10px; border-radius: 8px; margin-top: 10px;">${err instanceof Error ? err.message : String(err)}</pre>
      <button onclick="window.location.reload()" style="background: white; color: #1A56DB; border: none; padding: 12px 24px; border-radius: 12px; font-weight: bold; cursor: pointer; margin-top: 20px;">Recarregar</button>
    </div>`;
  }
}
