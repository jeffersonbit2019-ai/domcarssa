import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../components/AuthProvider';
import { 
  LayoutDashboard, Calendar, ClipboardList, Settings, 
  TrendingUp, Users, DollarSign, CheckCircle2, 
  Clock, Filter, MoreVertical, Search, Download,
  PauseCircle, PlayCircle, Lock, Unlock, X, LogOut,
  ChevronRight, Trash2, Save, BarChart3, Receipt,
  Eraser, AlertTriangle, CalendarDays, Plus, Edit2,
  ShieldCheck, UserX, RotateCcw
} from 'lucide-react';
import { collection, query, onSnapshot, orderBy, limit, doc, updateDoc, getDoc, setDoc, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth, archiveBookings, addCost, deleteCost, toggleUserBlock, deleteBooking } from '../firebase';
import { signOut } from 'firebase/auth';
import { Toaster, toast } from 'sonner';
import { Booking, AppSettings, AgendaPause, CostEntry, UserProfile } from '../types';
import { formatCurrency, downloadCSV } from '../utils';
import Reports from './Reports';
import ScheduleManagement from './ScheduleManagement';

const Admin: React.FC = () => {
  const { isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';
  
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [configs, setConfigs] = useState<AppSettings | null>(null);
  const [pauseStatus, setPauseStatus] = useState<AgendaPause | null>(null);
  const [costs, setCosts] = useState<CostEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isUpdatingValue, setIsUpdatingValue] = useState<{ id: string, value: number } | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  
  // Wipe State
  const [isWipeModalOpen, setIsWipeModalOpen] = useState(false);
  const [wipeType, setWipeType] = useState<'ALL' | 'MONTH'>('ALL');
  const [wipeMonth, setWipeMonth] = useState(new Date().toISOString().slice(0, 7));
  const [wipeConfirmText, setWipeConfirmText] = useState('');
  
  // Cost State
  const [isCostModalOpen, setIsCostModalOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    confirmVariant?: 'danger' | 'primary' | 'success';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });
  const [newCost, setNewCost] = useState<Omit<CostEntry, 'id' | 'createdAt'>>({
    description: '',
    category: 'material',
    value: 0,
    date: new Date().toISOString().slice(0, 10),
    month: new Date().toISOString().slice(0, 7)
  });

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      navigate('/');
    }
  }, [isAdmin, authLoading]);

  // Timer to refresh UI every minute for the pause status
  useEffect(() => {
    if (isAdmin && pauseStatus?.is_paused && pauseStatus?.pause_until) {
      const checkExpiration = () => {
        const now = new Date();
        const until = new Date(pauseStatus.pause_until!);
        if (now > until) {
          updateDoc(doc(db, 'agendaPause', 'status'), { 
            is_paused: false,
            pause_until: null
          }).catch(console.error);
        }
      };

      const timer = setInterval(checkExpiration, 60000);
      return () => clearInterval(timer);
    }
  }, [isAdmin, pauseStatus]);

  useEffect(() => {
    if (isAdmin) {
      // Don't force loading true if we already have data to avoid flicker on remount
      if (bookings.length === 0) setLoading(true);
      
      const q = query(
        collection(db, 'bookings'), 
        where('status', '!=', 'ARQUIVADO'),
        orderBy('createdAt', 'desc'), 
        limit(200)
      );
      const unsubscribe = onSnapshot(q, (snap) => {
        const newBookings = snap.docs.map(d => ({ id: d.id, ...d.data() } as Booking));
        setBookings(newBookings);
        setLoading(false);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, 'bookings');
        setLoading(false);
      });

      const unsubCosts = onSnapshot(query(collection(db, 'costs'), orderBy('date', 'desc')), (snap) => {
        setCosts(snap.docs.map(d => ({ id: d.id, ...d.data() } as CostEntry)));
      });

      const unsubConfigs = onSnapshot(doc(db, 'appSettings', 'global'), (snap) => {
        if (snap.exists()) {
          const data = snap.data() as AppSettings;
          setConfigs(prev => {
            if (prev && JSON.stringify(prev) === JSON.stringify(data)) return prev;
            return data;
          });
        }
      }, (err) => {
        handleFirestoreError(err, OperationType.GET, 'appSettings/global');
      });

      const unsubPause = onSnapshot(doc(db, 'agendaPause', 'status'), (snap) => {
        if (snap.exists()) {
          const data = snap.data() as AgendaPause;
          
          // Auto-unpause check on snapshot
          if (data.is_paused && data.pause_until) {
            const now = new Date();
            const until = new Date(data.pause_until);
            if (now > until) {
              updateDoc(doc(db, 'agendaPause', 'status'), { 
                is_paused: false,
                pause_until: null
              }).catch(console.error);
              return;
            }
          }

          setPauseStatus(prev => {
            if (prev && JSON.stringify(prev) === JSON.stringify(data)) return prev;
            return data;
          });
        }
      }, (err) => {
        handleFirestoreError(err, OperationType.GET, 'agendaPause/status');
      });

      const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
        setUsers(snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));
      });

      return () => {
        unsubscribe();
        unsubCosts();
        unsubConfigs();
        unsubPause();
        unsubUsers();
      };
    }
  }, [isAdmin]);

  const setActiveTab = useCallback((tab: string) => {
    setSearchParams({ tab });
  }, [setSearchParams]);

  const updateBookingStatus = async (id: string, status: string) => {
    setLoadingId(id);
    try {
      await updateDoc(doc(db, 'bookings', id), { status });
      
      const messages: Record<string, string> = {
        'APROVADO': 'Agendamento CONFIRMADO com sucesso!',
        'FINALIZADO': 'Agendamento FINALIZADO com sucesso!',
        'REAGENDADO': 'Agendamento marcado como REMARCADO!',
        'DESISTENCIA': 'Agendamento marcado como DESISTÊNCIA'
      };
      
      toast.success(messages[status] || 'Status atualizado com sucesso');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${id}`);
      toast.error('Erro ao atualizar status');
    } finally {
      setLoadingId(null);
    }
  };

  const togglePause = async (hours?: number) => {
    if (!pauseStatus) return;
    try {
      const isPausing = !pauseStatus.is_paused;
      const pauseUntil = isPausing && hours 
        ? new Date(Date.now() + hours * 60 * 60 * 1000).toISOString() 
        : null;

      await updateDoc(doc(db, 'agendaPause', 'status'), { 
        is_paused: isPausing,
        pause_until: pauseUntil
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'agendaPause/status');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  const handleToggleUserBlock = async (uid: string, isBlocked: boolean) => {
    setLoadingId(uid);
    try {
      await toggleUserBlock(uid, isBlocked);
      toast.success(isBlocked ? 'Cliente BLOQUEADO com sucesso' : 'Cliente DESBLOQUEADO com sucesso');
    } catch (error) {
      toast.error('Erro ao alterar status do cliente');
    } finally {
      setLoadingId(null);
    }
  };

  const handleDeleteBooking = async (id: string) => {
    setLoadingId(id);
    try {
      await deleteBooking(id);
      toast.success('Agendamento EXCLUÍDO com sucesso');
    } catch (error) {
      toast.error('Erro ao excluir agendamento');
    } finally {
      setLoadingId(null);
    }
  };

  const isUserBlocked = (uid?: string) => {
    if (!uid) return false;
    return users.find(u => u.uid === uid)?.is_blocked === true;
  };

  const filteredBookings = useMemo(() => {
    if (!bookings) return [];
    return bookings.filter(booking => {
      if (!booking) return false;
      const name = booking.customer_name || '';
      const phone = booking.customer_phone || '';
      const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           phone.includes(searchTerm);
      const matchesStatus = statusFilter === 'ALL' || booking.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [bookings, searchTerm, statusFilter]);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    return users.filter(user => {
      const name = user.displayName || '';
      const email = user.email || '';
      return name.toLowerCase().includes(userSearchTerm.toLowerCase()) || 
             email.toLowerCase().includes(userSearchTerm.toLowerCase());
    });
  }, [users, userSearchTerm]);

  const handleExportCSV = useCallback(() => {
    if (!filteredBookings.length) return;
    const data = filteredBookings.map(b => ({
      ID: b.id || '',
      Cliente: b.customer_name || '',
      Telefone: b.customer_phone || '',
      Email: b.customer_email || '',
      Data: b.service_date || '',
      Hora: b.service_time || '',
      Veiculo: b.vehicle_type || '',
      Status: b.status || '',
      Valor: b.final_value || 0,
      Endereco: b.address || '',
      CEP: b.cep || ''
    }));
    downloadCSV(data, `agendamentos-domcar-${new Date().toISOString().split('T')[0]}.csv`);
  }, [filteredBookings]);

  const nextBooking = useMemo(() => {
    if (!bookings || bookings.length === 0) return null;
    return [...bookings]
      .filter(b => b && b.status !== 'CANCELADO' && b.status !== 'FINALIZADO')
      .sort((a, b) => {
        const dateA = new Date(`${a?.service_date || ''}T${a?.service_time || '00:00'}`);
        const dateB = new Date(`${b?.service_date || ''}T${b?.service_time || '00:00'}`);
        return dateA.getTime() - dateB.getTime();
      })[0] || null;
  }, [bookings]);

  // No need for redundant auth check here as RotaProtegida handles it
  // This prevents the "double loader" flicker

  if (authLoading) {
    console.log('Admin: authLoading is true, returning null');
    return null;
  }

  console.log('Admin: rendering with isAdmin =', isAdmin);

  return (
    <div className="w-full min-h-screen overflow-x-hidden m-0 p-0 bg-slate-50 flex flex-col md:flex-row antialiased">
      <Toaster position="top-right" richColors />
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 p-6 flex flex-col gap-2 sticky top-0 h-auto md:h-screen z-20">
        <div className="mb-8 px-2">
          <h1 className="font-display font-bold text-xl">Painel Admin</h1>
          <p className="text-xs text-slate-500">DomCar SSA Management</p>
        </div>
        
        <nav className="flex-grow flex flex-col gap-1 overflow-y-auto pr-2">
          {[
            { id: 'dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
            { id: 'bookings', icon: <ClipboardList size={18} />, label: 'Agendamentos' },
            { id: 'users', icon: <Users size={18} />, label: 'Clientes' },
            { id: 'schedule', icon: <Calendar size={18} />, label: 'Disponibilidade' },
            { id: 'metrics', icon: <BarChart3 size={18} />, label: 'Métricas' },
            { id: 'costs', icon: <Receipt size={18} />, label: 'Custos' },
            { id: 'wipe', icon: <Eraser size={18} />, label: 'Limpeza' },
            { id: 'settings', icon: <Settings size={18} />, label: 'Configurações' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition-all text-sm ${
                activeTab === tab.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="mt-auto flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-red-600 hover:bg-red-50 transition-all"
        >
          <LogOut size={20} />
          Sair
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-6 md:p-10 overflow-y-scroll bg-slate-50 min-h-screen relative flex flex-col">
        <div className="flex-grow w-full max-w-7xl mx-auto">
          <div className="w-full">
            {activeTab === 'dashboard' && (
              <div className="space-y-8 w-full">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold">Visão Geral</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <div className={`w-2 h-2 rounded-full animate-pulse ${pauseStatus?.is_paused ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                    <p className="text-sm font-medium text-slate-500">
                      {pauseStatus?.is_paused 
                        ? `Agenda Pausada ${pauseStatus.pause_until ? `até ${new Date(pauseStatus.pause_until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}` 
                        : 'Agenda Ativa e Recebendo Pedidos'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                  <button 
                    onClick={() => togglePause(4)} 
                    className={`flex-grow md:flex-grow-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
                      pauseStatus?.is_paused ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                    }`}
                    disabled={pauseStatus?.is_paused}
                  >
                    <Clock size={16} />
                    Pausa 4h
                  </button>
                  <button 
                    onClick={() => togglePause()} 
                    className={`flex-grow md:flex-grow-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
                      pauseStatus?.is_paused ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' : 'bg-red-100 text-red-700 hover:bg-red-200'
                    }`}
                  >
                    {pauseStatus?.is_paused ? <PlayCircle size={16} /> : <PauseCircle size={16} />}
                    {pauseStatus?.is_paused ? 'Ativar Agora' : 'Pausar Indef.'}
                  </button>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {loading ? (
                  Array(4).fill(0).map((_, i) => (
                    <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm animate-pulse h-[168px]">
                      <div className="w-12 h-12 bg-slate-100 rounded-2xl mb-4"></div>
                      <div className="h-4 bg-slate-100 rounded w-1/2 mb-2"></div>
                      <div className="h-6 bg-slate-100 rounded w-1/4"></div>
                    </div>
                  ))
                ) : (
                  [
                    { label: 'Total Agendamentos', value: bookings.length, icon: <ClipboardList className="text-blue-600" />, color: 'bg-blue-50' },
                    { label: 'Aguardando Avaliação', value: bookings.filter(b => b.status === 'AGUARDANDO_AVALIACAO').length, icon: <Clock className="text-amber-600" />, color: 'bg-amber-50' },
                    { label: 'Finalizados', value: bookings.filter(b => b.status === 'FINALIZADO').length, icon: <CheckCircle2 className="text-emerald-600" />, color: 'bg-emerald-50' },
                    { label: 'Receita Estimada', value: formatCurrency(bookings.reduce((acc, b) => acc + (b.final_value || 0), 0)), icon: <DollarSign className="text-indigo-600" />, color: 'bg-indigo-50' }
                  ].map((stat, idx) => (
                    <div key={idx} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <div className={`${stat.color} w-12 h-12 rounded-2xl flex items-center justify-center mb-4`}>
                        {stat.icon}
                      </div>
                      <p className="text-sm font-medium text-slate-500 mb-1">{stat.label}</p>
                      <p className="text-2xl font-bold">{stat.value}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="grid lg:grid-cols-3 gap-8">
                {/* Next Appointment Card */}
                <div className="lg:col-span-1">
                  <div className="bg-blue-600 text-white p-8 rounded-3xl shadow-xl shadow-blue-900/20 relative overflow-hidden h-full min-h-[300px]">
                    <div className="relative z-10">
                      <h3 className="text-blue-100 text-sm font-bold uppercase tracking-wider mb-6">Próximo Atendimento</h3>
                      {loading ? (
                        <div className="animate-pulse space-y-4">
                          <div className="h-10 bg-white/20 rounded-xl w-3/4"></div>
                          <div className="h-4 bg-white/20 rounded-xl w-1/2"></div>
                          <div className="flex gap-4">
                            <div className="h-12 bg-white/20 rounded-xl w-24"></div>
                            <div className="h-12 bg-white/20 rounded-xl w-24"></div>
                          </div>
                        </div>
                      ) : nextBooking ? (
                        <div className="space-y-6">
                          <div>
                            <p className="text-3xl font-bold mb-1">{nextBooking.customer_name}</p>
                            <p className="text-blue-200 text-sm">{nextBooking.customer_phone}</p>
                          </div>
                          <div className="flex gap-4">
                            <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
                              <p className="text-[10px] uppercase font-bold text-blue-200">Data</p>
                              <p className="font-bold">{nextBooking.service_date}</p>
                            </div>
                            <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
                              <p className="text-[10px] uppercase font-bold text-blue-200">Hora</p>
                              <p className="font-bold">{nextBooking.service_time}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => setSelectedBooking(nextBooking)}
                            className="w-full bg-white text-blue-600 py-3 rounded-xl font-bold hover:bg-blue-50 transition-all"
                          >
                            Ver Detalhes
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-10 text-center">
                          <Calendar className="w-12 h-12 text-blue-200 mb-4 opacity-50" />
                          <p className="text-blue-100 font-medium">Nenhum agendamento pendente</p>
                        </div>
                      )}
                    </div>
                    {/* Decorative circles */}
                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
                    <div className="absolute -top-10 -left-10 w-40 h-40 bg-blue-400/20 rounded-full blur-3xl" />
                  </div>
                </div>

                {/* Recent Bookings */}
                <div className="lg:col-span-2">
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden h-full min-h-[400px]">
                    <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                      <h3 className="font-bold">Agendamentos Recentes</h3>
                      <button onClick={() => setActiveTab('bookings')} className="text-blue-600 text-sm font-bold hover:underline">Ver todos</button>
                    </div>
                    <div className="overflow-x-auto">
                      {loading ? (
                        <div className="p-6 space-y-4">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="h-16 bg-slate-50 rounded-xl animate-pulse"></div>
                          ))}
                        </div>
                      ) : (
                        <table className="w-full text-left">
                          <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                            <tr>
                              <th className="px-6 py-4 font-bold">Cliente</th>
                              <th className="px-6 py-4 font-bold">Data/Hora</th>
                              <th className="px-6 py-4 font-bold">Status</th>
                              <th className="px-6 py-4 font-bold text-right">Ações</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {bookings.slice(0, 5).map(booking => {
                              if (!booking) return null;
                              return (
                                <tr key={booking.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-6 py-4">
                                    <p className="font-bold text-sm">{booking.customer_name || 'Sem nome'}</p>
                                    <p className="text-xs text-slate-500">{booking.customer_phone || 'Sem telefone'}</p>
                                  </td>
                                  <td className="px-6 py-4">
                                    <p className="text-sm">{booking.service_date || '---'}</p>
                                    <p className="text-xs text-slate-500">{booking.service_time || '---'}</p>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded-md ${
                                      booking.status === 'FINALIZADO' ? 'bg-emerald-100 text-emerald-700' :
                                      booking.status === 'CANCELADO' ? 'bg-red-100 text-red-700' :
                                      'bg-blue-100 text-blue-700'
                                    }`}>
                                      {(booking.status || '').replace(/_/g, ' ')}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    <button onClick={() => setSelectedBooking(booking)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                                      <ChevronRight size={18} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-6 w-full">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Gestão de Clientes</h2>
                <div className="bg-white px-4 py-2 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-2">
                  <Users size={18} className="text-blue-600" />
                  <span className="text-sm font-bold">{users.length} Clientes Cadastrados</span>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-50 flex flex-col sm:flex-row gap-4 justify-between items-center">
                  <div className="relative w-full sm:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      placeholder="Buscar cliente por nome ou email..."
                      value={userSearchTerm}
                      onChange={(e) => setUserSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4 font-bold">Cliente</th>
                        <th className="px-6 py-4 font-bold">Email</th>
                        <th className="px-6 py-4 font-bold">Status</th>
                        <th className="px-6 py-4 font-bold text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map(user => (
                        <tr key={user.uid} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-xs">
                                {user.displayName?.charAt(0) || 'U'}
                              </div>
                              <p className="font-bold text-sm">{user.displayName || 'Sem Nome'}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600">{user.email}</td>
                          <td className="px-6 py-4">
                            {user.is_blocked ? (
                              <span className="px-2 py-1 bg-red-50 text-red-600 rounded-lg text-[10px] font-bold uppercase">Cliente Bloqueado</span>
                            ) : (
                              <span className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold uppercase">Cliente Ativo</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button 
                              disabled={loadingId === user.uid}
                              onClick={() => {
                                setConfirmModal({
                                  isOpen: true,
                                  title: user.is_blocked ? 'Desbloquear Cliente' : 'Bloquear Cliente',
                                  message: `Deseja ${user.is_blocked ? 'DESBLOQUEAR' : 'BLOQUEAR'} este cliente?`,
                                  onConfirm: () => handleToggleUserBlock(user.uid, !user.is_blocked),
                                  confirmText: user.is_blocked ? 'Desbloquear' : 'Bloquear',
                                  confirmVariant: user.is_blocked ? 'success' : 'danger'
                                });
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ml-auto ${
                                user.is_blocked 
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                                  : 'bg-red-50 text-red-600 hover:bg-red-100'
                              } ${loadingId === user.uid ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              {loadingId === user.uid && <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                              {user.is_blocked ? 'Desbloquear Cliente' : 'Bloquear Cliente'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-6 w-full">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-2xl font-bold">Todos os Agendamentos</h2>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                  <div className="relative flex-grow md:flex-grow-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      placeholder="Buscar cliente..." 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" 
                    />
                  </div>
                  <select 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ALL">Todos os Status</option>
                    <option value="AGUARDANDO_AVALIACAO">Aguardando Avaliação</option>
                    <option value="EM_AVALIACAO">Em Avaliação</option>
                    <option value="APROVADO">Aprovado</option>
                    <option value="EM_EXECUCAO">Em Execução</option>
                    <option value="FINALIZADO">Finalizado</option>
                    <option value="CANCELADO">Cancelado</option>
                  </select>
                  <button 
                    onClick={handleExportCSV}
                    className="p-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"
                  >
                    <Download size={18} />
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden min-h-[600px]">
                <div className="overflow-x-auto">
                  {loading ? (
                    <div className="p-6 space-y-4">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                        <div key={i} className="h-16 bg-slate-50 rounded-xl animate-pulse"></div>
                      ))}
                    </div>
                  ) : filteredBookings.length === 0 ? (
                    <div className="p-20 text-center">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Search className="text-slate-300" size={40} />
                      </div>
                      <p className="text-slate-500 font-medium">Nenhum agendamento encontrado</p>
                    </div>
                  ) : (
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                        <tr>
                          <th className="px-6 py-4 font-bold">Cliente</th>
                          <th className="px-6 py-4 font-bold">Local</th>
                          <th className="px-6 py-4 font-bold">Data/Hora</th>
                          <th className="px-6 py-4 font-bold">Status</th>
                          <th className="px-6 py-4 font-bold">Valor</th>
                          <th className="px-6 py-4 font-bold text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredBookings.map(booking => (
                          <tr key={booking.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4">
                              <p className="font-bold text-sm">{booking.customer_name}</p>
                              <p className="text-xs text-slate-500">{booking.customer_phone}</p>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-xs max-w-[150px] truncate">{booking.address}</p>
                              <p className="text-[10px] text-slate-400">CEP: {booking.cep}</p>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm">{booking.service_date}</p>
                              <p className="text-xs text-slate-500">{booking.service_time}</p>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-wrap gap-1">
                                {booking.status === 'AGUARDANDO_AVALIACAO' || booking.status === 'EM_AVALIACAO' ? (
                                  <button 
                                    disabled={loadingId === booking.id}
                                    onClick={() => {
                                      if (!booking.final_value) {
                                        setIsUpdatingValue({ id: booking.id!, value: 0 });
                                      } else {
                                        updateBookingStatus(booking.id!, 'APROVADO');
                                      }
                                    }}
                                    className={`flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-lg text-[10px] font-bold transition-colors ${loadingId === booking.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-100'}`}
                                    title="Confirmar"
                                  >
                                    {loadingId === booking.id ? <div className="w-3 h-3 border-2 border-blue-700 border-t-transparent rounded-full animate-spin" /> : <CheckCircle2 size={12} />}
                                    Confirmar
                                  </button>
                                ) : null}
                                
                                {booking.status === 'APROVADO' || booking.status === 'EM_EXECUCAO' ? (
                                  <button 
                                    disabled={loadingId === booking.id}
                                    onClick={() => updateBookingStatus(booking.id!, 'FINALIZADO')}
                                    className={`flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-[10px] font-bold transition-colors ${loadingId === booking.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-emerald-100'}`}
                                    title="Finalizar"
                                  >
                                    {loadingId === booking.id ? <div className="w-3 h-3 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin" /> : <ShieldCheck size={12} />}
                                    Finalizar
                                  </button>
                                ) : null}

                                <button 
                                  disabled={loadingId === booking.id}
                                  onClick={() => updateBookingStatus(booking.id!, 'REAGENDADO')}
                                  className={`flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold transition-colors ${loadingId === booking.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-amber-100'}`}
                                  title="Remarcou"
                                >
                                  {loadingId === booking.id ? <div className="w-3 h-3 border-2 border-amber-700 border-t-transparent rounded-full animate-spin" /> : <RotateCcw size={12} />}
                                  Remarcou
                                </button>

                                <button 
                                  disabled={loadingId === booking.id}
                                  onClick={() => updateBookingStatus(booking.id!, 'DESISTENCIA')}
                                  className={`flex items-center gap-1 px-2 py-1 bg-purple-50 text-purple-700 rounded-lg text-[10px] font-bold transition-colors ${loadingId === booking.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-purple-100'}`}
                                  title="Desistiu"
                                >
                                  {loadingId === booking.id ? <div className="w-3 h-3 border-2 border-purple-700 border-t-transparent rounded-full animate-spin" /> : <UserX size={12} />}
                                  Desistiu
                                </button>

                                {booking.uid && booking.uid !== 'anonymous' && (
                                  <button 
                                    disabled={loadingId === booking.uid}
                                    onClick={() => {
                                      const blocked = isUserBlocked(booking.uid);
                                      setConfirmModal({
                                        isOpen: true,
                                        title: blocked ? 'Desbloquear Cliente' : 'Bloquear Cliente',
                                        message: `Deseja ${blocked ? 'DESBLOQUEAR' : 'BLOQUEAR'} este cliente?`,
                                        onConfirm: () => handleToggleUserBlock(booking.uid!, !blocked),
                                        confirmText: blocked ? 'Desbloquear' : 'Bloquear',
                                        confirmVariant: blocked ? 'success' : 'danger'
                                      });
                                    }}
                                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                                      isUserBlocked(booking.uid)
                                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                        : 'bg-red-50 text-red-700 hover:bg-red-100'
                                    } ${loadingId === booking.uid ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    title={isUserBlocked(booking.uid) ? 'Desbloquear Cliente' : 'Bloquear Cliente'}
                                  >
                                    {loadingId === booking.uid ? (
                                      <div className={`w-3 h-3 border-2 ${isUserBlocked(booking.uid) ? 'border-emerald-700' : 'border-red-700'} border-t-transparent rounded-full animate-spin`} />
                                    ) : (
                                      isUserBlocked(booking.uid) ? <Unlock size={12} /> : <Lock size={12} />
                                    )}
                                    {isUserBlocked(booking.uid) ? 'Ativar' : 'Bloquear'}
                                  </button>
                                )}

                                <button 
                                  disabled={loadingId === booking.id}
                                  onClick={() => {
                                    setConfirmModal({
                                      isOpen: true,
                                      title: 'Excluir Agendamento',
                                      message: 'Tem certeza que deseja excluir este agendamento? Esta ação não pode ser desfeita.',
                                      onConfirm: () => handleDeleteBooking(booking.id!),
                                      confirmText: 'Excluir',
                                      confirmVariant: 'danger'
                                    });
                                  }}
                                  className={`flex items-center gap-1 px-2 py-1 bg-red-50 text-red-700 rounded-lg text-[10px] font-bold transition-colors ${loadingId === booking.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-100'}`}
                                  title="Excluir"
                                >
                                  {loadingId === booking.id ? <div className="w-3 h-3 border-2 border-red-700 border-t-transparent rounded-full animate-spin" /> : <Trash2 size={12} />}
                                  Excluir
                                </button>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {isUpdatingValue?.id === booking.id ? (
                                <div className="flex items-center gap-2">
                                  <input 
                                    type="number" 
                                    className="w-20 px-2 py-1 text-xs border border-blue-300 rounded outline-none"
                                    value={isUpdatingValue.value}
                                    onChange={(e) => setIsUpdatingValue({ ...isUpdatingValue, value: parseFloat(e.target.value) })}
                                    autoFocus
                                  />
                                  <button 
                                    disabled={loadingId === booking.id}
                                    onClick={async () => {
                                      setLoadingId(booking.id!);
                                      try {
                                        await updateDoc(doc(db, 'bookings', booking.id!), { 
                                          status: 'APROVADO', 
                                          final_value: isUpdatingValue.value 
                                        });
                                        setIsUpdatingValue(null);
                                        toast.success('Agendamento CONFIRMADO com sucesso!');
                                      } catch (error) {
                                        toast.error('Erro ao confirmar agendamento');
                                      } finally {
                                        setLoadingId(null);
                                      }
                                    }}
                                    className={`p-1 bg-blue-600 text-white rounded transition-all ${loadingId === booking.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-700'}`}
                                  >
                                    {loadingId === booking.id ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <CheckCircle2 size={14} />}
                                  </button>
                                </div>
                              ) : (
                                <p className="text-sm font-bold">{booking.final_value ? formatCurrency(booking.final_value) : '---'}</p>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-2">
                                <button 
                                  onClick={() => setSelectedBooking(booking)}
                                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                  <ClipboardList size={18} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="w-full">
              <Reports bookings={bookings} />
            </div>
          )}
          
          {activeTab === 'schedule' && (
            <div className="w-full">
              <ScheduleManagement />
            </div>
          )}

          {activeTab === 'metrics' && (
            <div className="space-y-8 w-full">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Análise de Performance</h2>
              </div>
              
              {/* Detailed Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: 'Total Histórico', value: bookings.length, icon: <ClipboardList />, color: 'bg-blue-50', text: 'text-blue-600' },
                  { label: 'Finalizados', value: bookings.filter(b => b.status === 'FINALIZADO').length, icon: <CheckCircle2 />, color: 'bg-emerald-50', text: 'text-emerald-600' },
                  { label: 'Cancelados', value: bookings.filter(b => b.status === 'CANCELADO').length, icon: <X />, color: 'bg-red-50', text: 'text-red-600' },
                  { label: 'Taxa de Conversão', value: `${((bookings.filter(b => b.status === 'FINALIZADO').length / (bookings.length || 1)) * 100).toFixed(1)}%`, icon: <TrendingUp />, color: 'bg-indigo-50', text: 'text-indigo-600' }
                ].map((stat, idx) => (
                  <div key={idx} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <div className={`${stat.color} ${stat.text} w-10 h-10 rounded-xl flex items-center justify-center mb-4`}>
                      {stat.icon}
                    </div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{stat.label}</p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-8">
                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                  <h3 className="font-bold mb-6 flex items-center gap-2">
                    <CalendarDays size={20} className="text-blue-600" />
                    Desempenho Mensal ({new Date().toLocaleDateString('pt-BR', { month: 'long' })})
                  </h3>
                  <div className="space-y-4">
                    {[
                      { label: 'Agendamentos no Mês', value: bookings.filter(b => b.service_date.startsWith(new Date().toISOString().slice(0, 7))).length },
                      { label: 'Serviços Realizados', value: bookings.filter(b => b.service_date.startsWith(new Date().toISOString().slice(0, 7)) && b.status === 'FINALIZADO').length },
                      { label: 'Cancelamentos no Mês', value: bookings.filter(b => b.service_date.startsWith(new Date().toISOString().slice(0, 7)) && b.status === 'CANCELADO').length },
                      { label: 'Faturamento Mensal', value: formatCurrency(bookings.filter(b => b.service_date.startsWith(new Date().toISOString().slice(0, 7)) && b.status === 'FINALIZADO').reduce((acc, b) => acc + (b.final_value || 0), 0)) }
                    ].map((item, i) => (
                      <div key={i} className="flex justify-between items-center py-3 border-b border-slate-50 last:border-0">
                        <span className="text-slate-600 font-medium">{item.label}</span>
                        <span className="font-bold text-slate-900">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                  <h3 className="font-bold mb-6 flex items-center gap-2">
                    <Users size={20} className="text-blue-600" />
                    Base de Clientes
                  </h3>
                  <div className="flex items-center justify-center h-48">
                    <div className="text-center">
                      <p className="text-5xl font-bold text-blue-600 mb-2">
                        {new Set(bookings.map(b => b.customer_phone)).size}
                      </p>
                      <p className="text-slate-500 font-medium">Clientes Únicos Atendidos</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'costs' && (
            <div className="space-y-8 w-full">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Controle de Custos</h2>
                <button 
                  onClick={() => setIsCostModalOpen(true)}
                  className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/20"
                >
                  <Plus size={18} />
                  Novo Custo
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Custo Total (Mês)</p>
                  <p className="text-2xl font-bold text-red-600">
                    {formatCurrency(costs.filter(c => c.month === new Date().toISOString().slice(0, 7)).reduce((acc, c) => acc + c.value, 0))}
                  </p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Média por Atendimento</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {formatCurrency(
                      costs.filter(c => c.month === new Date().toISOString().slice(0, 7)).reduce((acc, c) => acc + c.value, 0) / 
                      (bookings.filter(b => b.service_date.startsWith(new Date().toISOString().slice(0, 7)) && b.status === 'FINALIZADO').length || 1)
                    )}
                  </p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Lucro Estimado (Mês)</p>
                  <p className="text-2xl font-bold text-emerald-600">
                    {formatCurrency(
                      bookings.filter(b => b.service_date.startsWith(new Date().toISOString().slice(0, 7)) && b.status === 'FINALIZADO').reduce((acc, b) => acc + (b.final_value || 0), 0) -
                      costs.filter(c => c.month === new Date().toISOString().slice(0, 7)).reduce((acc, c) => acc + c.value, 0)
                    )}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                  <h3 className="font-bold">Lançamentos Recentes</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4 font-bold">Descrição</th>
                        <th className="px-6 py-4 font-bold">Categoria</th>
                        <th className="px-6 py-4 font-bold">Data</th>
                        <th className="px-6 py-4 font-bold">Valor</th>
                        <th className="px-6 py-4 font-bold text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {costs.map(cost => (
                        <tr key={cost.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 font-medium text-sm">{cost.description}</td>
                          <td className="px-6 py-4">
                            <span className="text-[10px] uppercase font-bold px-2 py-1 rounded-md bg-slate-100 text-slate-600">
                              {cost.category}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-500">{new Date(cost.date).toLocaleDateString('pt-BR')}</td>
                          <td className="px-6 py-4 font-bold text-red-600">{formatCurrency(cost.value)}</td>
                          <td className="px-6 py-4 text-right">
                            <button 
                              onClick={() => deleteCost(cost.id!)}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {costs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-slate-400 italic">
                            Nenhum custo registrado
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'wipe' && (
            <div className="max-w-2xl space-y-8 w-full">
              <div className="flex flex-col gap-2">
                <h2 className="text-2xl font-bold">Limpeza de Dados</h2>
                <p className="text-slate-500 text-sm">Gerencie o histórico de agendamentos para manter o sistema organizado.</p>
              </div>

              <div className="grid gap-6">
                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
                    <CalendarDays size={32} />
                  </div>
                  <div className="flex-grow text-center md:text-left">
                    <h3 className="font-bold text-lg mb-1">Limpeza Mensal</h3>
                    <p className="text-sm text-slate-500 mb-4">Arquiva todos os agendamentos de um mês específico.</p>
                    <div className="flex flex-wrap justify-center md:justify-start gap-4">
                      <input 
                        type="month" 
                        value={wipeMonth}
                        onChange={(e) => setWipeMonth(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button 
                        onClick={() => {
                          setWipeType('MONTH');
                          setIsWipeModalOpen(true);
                        }}
                        className="bg-amber-600 text-white px-6 py-2 rounded-xl font-bold text-sm hover:bg-amber-700 transition-all"
                      >
                        Limpar Mês
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-red-100 shadow-sm flex flex-col md:flex-row items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center text-red-600 shrink-0">
                    <AlertTriangle size={32} />
                  </div>
                  <div className="flex-grow text-center md:text-left">
                    <h3 className="font-bold text-lg mb-1">Limpeza Total</h3>
                    <p className="text-sm text-slate-500 mb-4">Arquiva TODOS os agendamentos do sistema. Ação irreversível.</p>
                    <button 
                      onClick={() => {
                        setWipeType('ALL');
                        setIsWipeModalOpen(true);
                      }}
                      className="bg-red-600 text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-red-700 transition-all shadow-lg shadow-red-900/20"
                    >
                      Zerar Todos os Agendamentos
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
                <h4 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
                  <Settings size={18} />
                  Nota sobre Segurança
                </h4>
                <p className="text-xs text-blue-800 leading-relaxed">
                  A função "Zerar" não deleta permanentemente os dados do banco de dados. 
                  Os agendamentos são marcados como <strong>ARQUIVADOS</strong>, o que os remove da visualização operacional 
                  e libera a agenda, mas mantém o histórico para fins de auditoria e relatórios avançados se necessário.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-8 w-full">
              <h2 className="text-2xl font-bold">Configurações do Sistema</h2>
              
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">WhatsApp de Atendimento</label>
                  <input 
                    type="text" 
                    value={configs?.whatsapp_number || ''}
                    onChange={e => setConfigs(prev => prev ? {...prev, whatsapp_number: e.target.value} : null)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Início do Expediente</label>
                    <input 
                      type="time" 
                      value={configs?.start_time || ''}
                      onChange={e => setConfigs(prev => prev ? {...prev, start_time: e.target.value} : null)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Fim do Expediente</label>
                    <input 
                      type="time" 
                      value={configs?.end_time || ''}
                      onChange={e => setConfigs(prev => prev ? {...prev, end_time: e.target.value} : null)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Intervalo entre Serviços (minutos)</label>
                  <input 
                    type="number" 
                    value={configs?.interval_minutes || 0}
                    onChange={e => setConfigs(prev => prev ? {...prev, interval_minutes: parseInt(e.target.value)} : null)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="pt-6 border-t border-slate-100">
                  <h3 className="text-lg font-bold mb-4">Mensagem de Pausa da Agenda</h3>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Texto Exibido quando Pausado</label>
                    <textarea 
                      value={pauseStatus?.pause_message || ''}
                      onChange={e => setPauseStatus(prev => prev ? {...prev, pause_message: e.target.value} : null)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 h-24 resize-none"
                      placeholder="Ex: Estamos em manutenção. Voltaremos em breve."
                    />
                  </div>
                </div>

                <button 
                  onClick={async () => {
                    try {
                      if (configs) await setDoc(doc(db, 'appSettings', 'global'), configs);
                      if (pauseStatus) await setDoc(doc(db, 'agendaPause', 'status'), pauseStatus);
                      // alert('Configurações salvas!');
                    } catch (error) {
                      handleFirestoreError(error, OperationType.UPDATE, 'settings');
                    }
                  }}
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/20"
                >
                  Salvar Alterações
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      </main>

      {/* Cost Modal */}
      {isCostModalOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-lg">Registrar Novo Custo</h3>
              <button onClick={() => setIsCostModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Descrição</label>
                <input 
                  type="text" 
                  value={newCost.description}
                  onChange={e => setNewCost({...newCost, description: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: Compra de Shampoo"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Valor (R$)</label>
                  <input 
                    type="number" 
                    value={newCost.value}
                    onChange={e => setNewCost({...newCost, value: parseFloat(e.target.value)})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Categoria</label>
                  <select 
                    value={newCost.category}
                    onChange={e => setNewCost({...newCost, category: e.target.value as any})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="material">Material</option>
                    <option value="deslocamento">Deslocamento</option>
                    <option value="manutenção">Manutenção</option>
                    <option value="água">Água/Luz</option>
                    <option value="outros">Outros</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Data</label>
                <input 
                  type="date" 
                  value={newCost.date}
                  onChange={e => setNewCost({...newCost, date: e.target.value, month: e.target.value.slice(0, 7)})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="p-6 bg-slate-50 flex gap-3">
              <button 
                onClick={() => setIsCostModalOpen(false)}
                className="flex-grow py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-all"
              >
                Cancelar
              </button>
              <button 
                onClick={async () => {
                  if (!newCost.description || newCost.value <= 0) return;
                  await addCost(newCost);
                  setIsCostModalOpen(false);
                  setNewCost({
                    description: '',
                    category: 'material',
                    value: 0,
                    date: new Date().toISOString().slice(0, 10),
                    month: new Date().toISOString().slice(0, 7)
                  });
                }}
                className="flex-grow bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all"
              >
                Salvar Custo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-8 text-center">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 ${
                confirmModal.confirmVariant === 'danger' ? 'bg-red-50 text-red-600' : 
                confirmModal.confirmVariant === 'success' ? 'bg-emerald-50 text-emerald-600' : 
                'bg-blue-50 text-blue-600'
              }`}>
                {confirmModal.confirmVariant === 'danger' ? <AlertTriangle size={32} /> : 
                 confirmModal.confirmVariant === 'success' ? <ShieldCheck size={32} /> : 
                 <CheckCircle2 size={32} />}
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">{confirmModal.title}</h3>
              <p className="text-slate-500 text-sm">{confirmModal.message}</p>
            </div>
            <div className="p-6 bg-slate-50 flex gap-3">
              <button 
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="flex-grow py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-all text-sm"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(prev => ({ ...prev, isOpen: false }));
                }}
                className={`flex-grow py-3 rounded-xl font-bold text-white transition-all text-sm ${
                  confirmModal.confirmVariant === 'danger' ? 'bg-red-600 hover:bg-red-700' : 
                  confirmModal.confirmVariant === 'success' ? 'bg-emerald-600 hover:bg-emerald-700' : 
                  'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {confirmModal.confirmText || 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wipe Confirmation Modal */}
      {isWipeModalOpen && (
        <div className="fixed inset-0 z-[120] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border-2 border-red-100">
            <div className="p-8 text-center">
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 text-red-600">
                <AlertTriangle size={40} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Confirmar Limpeza</h3>
              <p className="text-slate-500 mb-6">
                Você está prestes a arquivar {wipeType === 'ALL' ? 'TODOS os agendamentos' : `os agendamentos de ${wipeMonth}`}. 
                Esta ação não pode ser desfeita facilmente.
              </p>
              
              <div className="space-y-4 text-left">
                <label className="text-xs font-bold text-slate-500 uppercase">Para confirmar, digite <strong>DOMCAR-LIMPAR</strong> abaixo:</label>
                <input 
                  type="text" 
                  value={wipeConfirmText}
                  onChange={e => setWipeConfirmText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500 font-mono text-center"
                  placeholder="DOMCAR-LIMPAR"
                />
              </div>
            </div>
            <div className="p-6 bg-slate-50 flex gap-3">
              <button 
                onClick={() => {
                  setIsWipeModalOpen(false);
                  setWipeConfirmText('');
                }}
                className="flex-grow py-4 rounded-2xl font-bold text-slate-600 hover:bg-slate-200 transition-all"
              >
                Cancelar
              </button>
              <button 
                disabled={wipeConfirmText !== 'DOMCAR-LIMPAR'}
                onClick={async () => {
                  const count = await archiveBookings(wipeType === 'MONTH' ? wipeMonth : undefined);
                  setIsWipeModalOpen(false);
                  setWipeConfirmText('');
                  // alert(`${count} agendamentos arquivados com sucesso.`);
                }}
                className={`flex-grow py-4 rounded-2xl font-bold text-white transition-all ${
                  wipeConfirmText === 'DOMCAR-LIMPAR' ? 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-900/20' : 'bg-slate-300 cursor-not-allowed'
                }`}
              >
                Confirmar Limpeza
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-xl font-bold">Detalhes do Agendamento</h3>
                <p className="text-xs text-slate-500">ID: {selectedBooking.id}</p>
              </div>
              <button 
                onClick={() => setSelectedBooking(null)}
                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="flex-grow overflow-auto p-8">
              <div className="grid md:grid-cols-2 gap-10">
                {/* Info Section */}
                <div className="space-y-8">
                  <section>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Informações do Cliente</h4>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                          <Users size={20} />
                        </div>
                        <div>
                          <p className="font-bold">{selectedBooking.customer_name}</p>
                          <p className="text-sm text-slate-500">{selectedBooking.customer_phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                          <Search size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{selectedBooking.address}</p>
                          <p className="text-xs text-slate-400">CEP: {selectedBooking.cep}</p>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Serviço e Veículo</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Tipo de Veículo</p>
                        <p className="font-bold">{selectedBooking.vehicle_type}</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Transporte Animal</p>
                        <p className="font-bold">{selectedBooking.animal_transport}</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl col-span-2">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Uso Intensivo</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {(selectedBooking.intensive_use || []).length > 0 ? (
                            (selectedBooking.intensive_use || []).map((item, idx) => (
                              <span key={idx} className="text-xs bg-white border border-slate-200 px-2 py-1 rounded-md font-medium">
                                {item}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400 italic">Nenhum item selecionado</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Agendamento</h4>
                    <div className="flex gap-4">
                      <div className="flex-grow p-4 bg-blue-50 rounded-2xl border border-blue-100">
                        <div className="flex items-center gap-2 text-blue-600 mb-1">
                          <Calendar size={16} />
                          <p className="text-[10px] uppercase font-bold">Data</p>
                        </div>
                        <p className="font-bold text-blue-900">{selectedBooking.service_date}</p>
                      </div>
                      <div className="flex-grow p-4 bg-blue-50 rounded-2xl border border-blue-100">
                        <div className="flex items-center gap-2 text-blue-600 mb-1">
                          <Clock size={16} />
                          <p className="text-[10px] uppercase font-bold">Horário</p>
                        </div>
                        <p className="font-bold text-blue-900">{selectedBooking.service_time}</p>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Media Section */}
                <div className="space-y-8">
                  <section>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Localização no Mapa</h4>
                    <div className="aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative">
                      {selectedBooking.latitude && selectedBooking.longitude ? (
                        <iframe
                          width="100%"
                          height="100%"
                          frameBorder="0"
                          scrolling="no"
                          marginHeight={0}
                          marginWidth={0}
                          src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedBooking.longitude-0.005}%2C${selectedBooking.latitude-0.005}%2C${selectedBooking.longitude+0.005}%2C${selectedBooking.latitude+0.005}&layer=mapnik&marker=${selectedBooking.latitude}%2C${selectedBooking.longitude}`}
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <p className="text-sm text-slate-400">Coordenadas não disponíveis</p>
                        </div>
                      )}
                    </div>
                    {selectedBooking.latitude && selectedBooking.longitude && (
                      <a 
                        href={`https://www.google.com/maps/search/?api=1&query=${selectedBooking.latitude},${selectedBooking.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 text-xs text-blue-600 font-bold flex items-center gap-1 hover:underline"
                      >
                        Ver no Google Maps
                      </a>
                    )}
                  </section>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                  selectedBooking.status === 'FINALIZADO' ? 'bg-emerald-100 text-emerald-700' :
                  selectedBooking.status === 'CANCELADO' ? 'bg-red-100 text-red-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {(selectedBooking.status || '').replace(/_/g, ' ')}
                </span>
                <p className="text-lg font-bold">{selectedBooking.final_value ? formatCurrency(selectedBooking.final_value) : 'Valor não definido'}</p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setSelectedBooking(null)}
                  className="px-6 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-all"
                >
                  Fechar
                </button>
                <button 
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/20"
                  onClick={() => {
                    const msg = `Olá ${selectedBooking.customer_name}, sou da DomCar SSA. Gostaria de falar sobre seu agendamento do dia ${selectedBooking.service_date}...`;
                    let phone = (selectedBooking.customer_phone || '').replace(/\D/g, '');
                    // Se o número não começar com 55 e tiver 10 ou 11 dígitos, adiciona o 55
                    if (phone.length >= 10 && phone.length <= 11 && !phone.startsWith('55')) {
                      phone = '55' + phone;
                    }
                    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
                  }}
                >
                  Contatar via WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Admin;
