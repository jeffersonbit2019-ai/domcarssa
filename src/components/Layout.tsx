import React from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { Droplets, Calendar, ClipboardList, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';

const Layout: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-white">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link to="/" className="flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded-lg">
                <Droplets className="text-white w-6 h-6" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">DomCar SSA</span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-8">
              <Link to="/" className="text-slate-600 hover:text-blue-600 font-medium transition-colors">Início</Link>
              <Link to="/my-bookings" className="text-slate-600 hover:text-blue-600 font-medium transition-colors">Meus Pedidos</Link>
              <Link to="/booking" className="text-slate-600 hover:text-blue-600 font-medium transition-colors">Agendar</Link>
              <Link to="/criteria" className="text-slate-600 hover:text-blue-600 font-medium transition-colors">Critérios</Link>
              
              {isAdmin && (
                <div className="flex items-center gap-4 border-l border-slate-200 pl-8">
                  <Link to="/admin" className="text-slate-600 hover:text-blue-600 font-medium flex items-center gap-1.5">
                    <LayoutDashboard size={18} />
                    Painel
                  </Link>
                </div>
              )}

              {user ? (
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-slate-600 hover:text-red-600 font-medium transition-colors"
                >
                  <LogOut size={18} />
                  Sair
                </button>
              ) : (
                <Link to="/auth" className="bg-blue-600 text-white px-5 py-2 rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-sm">
                  Entrar
                </Link>
              )}
            </nav>

            {/* Mobile Menu Toggle */}
            <button 
              className="md:hidden p-2 text-slate-600"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {isMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-100 p-4 flex flex-col gap-4 shadow-lg">
            <Link to="/" onClick={() => setIsMenuOpen(false)} className="text-slate-600 font-medium p-2">Início</Link>
            <Link to="/my-bookings" onClick={() => setIsMenuOpen(false)} className="text-slate-600 font-medium p-2">Meus Pedidos</Link>
            <Link to="/booking" onClick={() => setIsMenuOpen(false)} className="text-slate-600 font-medium p-2">Agendar</Link>
            <Link to="/criteria" onClick={() => setIsMenuOpen(false)} className="text-slate-600 font-medium p-2">Critérios</Link>
            {isAdmin && (
              <Link to="/admin" onClick={() => setIsMenuOpen(false)} className="text-slate-600 font-medium p-2 flex items-center gap-2">
                <LayoutDashboard size={18} />
                Painel Admin
              </Link>
            )}
            {user ? (
              <button onClick={handleLogout} className="text-red-600 font-medium p-2 text-left flex items-center gap-2">
                <LogOut size={18} />
                Sair
              </button>
            ) : (
              <Link to="/auth" onClick={() => setIsMenuOpen(false)} className="bg-blue-600 text-white px-5 py-2 rounded-xl font-semibold text-center">
                Entrar
              </Link>
            )}
          </div>
        )}
      </header>

      <main className="flex-grow">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-400 py-12 px-4">
        <div className="w-full grid md:grid-cols-3 gap-12">
          <div>
            <div className="flex items-center gap-2 text-white mb-4">
              <Droplets className="text-blue-500 w-6 h-6" />
              <span className="font-display font-bold text-xl">DomCar SSA</span>
            </div>
            <p className="text-sm leading-relaxed">
              Lavagem automotiva a domicílio em Salvador/BA. 
              Tecnologia 100% a bateria, sem mangueiras e sem desperdício.
            </p>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-4">Links Úteis</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/criteria" className="hover:text-white transition-colors">Critérios do Serviço</Link></li>
              <li><Link to="/booking" className="hover:text-white transition-colors">Agendar Agora</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-4">Contato</h3>
            <p className="text-sm mb-2">Salvador, Bahia</p>
            <p className="text-sm">
              WhatsApp: <a href="https://wa.me/5571987551129" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">(71) 98755-1129</a>
            </p>
          </div>
        </div>
        <div className="w-full mt-12 pt-8 border-t border-slate-800 text-center text-xs">
          <p>&copy; {new Date().getFullYear()} DomCar SSA. Todos os direitos reservados.</p>
          <p className="mt-2 text-slate-500 italic">Equipamentos 100% a bateria. Sustentabilidade em cada detalhe.</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
