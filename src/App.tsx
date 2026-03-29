import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './components/AuthProvider';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import Home from './pages/Home';
import BookingPage from './pages/Booking';
import MyBookings from './pages/MyBookings';
import Admin from './pages/Admin';
import ServiceCriteria from './pages/ServiceCriteria';
import { ErrorBoundary } from './components/ErrorBoundary';
import BookingAgent from './components/BookingAgent';

export default function App() {
  console.log('App component rendering...');
  const { user, profile, isAdmin, loading } = useAuth();
  const location = useLocation();

  console.log('App state:', { user: !!user, profile: !!profile, isAdmin, loading, path: location.pathname });

  console.log('App Render:', { user: user?.email, isAdmin, loading, path: location.pathname });

  // Simple fix for interaction lockouts on route change
  useEffect(() => {
    const resetPointerEvents = () => {
      // Force reset pointer events and overflow on every route change
      document.body.style.pointerEvents = 'auto';
      document.body.style.overflow = 'auto';
      document.body.style.visibility = 'visible';
      document.body.style.opacity = '1';
      document.body.classList.remove('pointer-events-none');
    };
    
    resetPointerEvents();
    
    // Also run it after a short delay to catch anything that opens/closes during transition
    const timer = setTimeout(resetPointerEvents, 300);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#1A56DB]">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
        </div>
        <div className="mt-6 text-center">
          <h1 className="text-white text-xl font-bold tracking-tight">DomCar SSA</h1>
          <p className="text-blue-100 mt-2 animate-pulse">Carregando...</p>
        </div>
      </div>
    );
  }

  const RotaProtegida = ({ children, adminOnly = false }: { children: React.ReactNode, adminOnly?: boolean }) => {
    if (!user) {
      return <Navigate to="/auth" replace />;
    }
    if (adminOnly && !isAdmin) {
      return <Navigate to="/" replace />;
    }
    return <>{children}</>;
  };

  return (
    <ErrorBoundary>
      <div className="font-sans min-h-screen w-full overflow-x-hidden m-0 p-0 bg-white text-slate-900">
        <Routes>
          {/* Rota "/" é agora a Home pública */}
          <Route path="/" element={<Home />} />
          
          {/* Rota de Autenticação separada */}
          <Route path="/auth" element={
            user ? <Navigate to="/" replace /> : <Auth />
          } />

          {/* Rota "/home" redireciona para "/" para manter compatibilidade */}
          <Route path="/home" element={<Navigate to="/" replace />} />

          {/* Rotas Protegidas com Layout */}
          <Route element={<Layout />}>
            <Route path="/booking" element={
              <RotaProtegida>
                <BookingPage />
              </RotaProtegida>
            } />

            <Route path="/my-bookings" element={
              <RotaProtegida>
                <MyBookings />
              </RotaProtegida>
            } />
          </Route>

          {/* Critérios é público */}
          <Route path="/criteria" element={<ServiceCriteria />} />
          
          {/* Rotas Admin - Agora centralizadas no Admin.tsx */}
          <Route path="/admin" element={
            <RotaProtegida adminOnly>
              <Admin />
            </RotaProtegida>
          } />
          
          {/* Mantendo estas rotas para compatibilidade, mas redirecionando para o novo Admin unificado */}
          <Route path="/reports" element={<Navigate to="/admin?tab=reports" replace />} />
          <Route path="/schedule" element={<Navigate to="/admin?tab=schedule" replace />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <BookingAgent />
      </div>
    </ErrorBoundary>
  );
}
