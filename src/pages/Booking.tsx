import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  User, Mail, Phone, MapPin, Calendar as CalendarIcon, Clock, 
  Car, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft,
  Info, Check, Dog, Ban, PawPrint, ShieldCheck, 
  LayoutGrid, Smartphone, Search, MessageSquare,
  ClipboardList, Maximize, Droplets, Zap
} from 'lucide-react';
import { collection, addDoc, query, where, getDocs, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Booking, AppSettings, ScheduleBlock, AgendaPause } from '../types';
import CepLocationFinder from '../components/CepLocationFinder';
import { buildBookingMessage } from '../utils';

import { useAuth } from '../components/AuthProvider';

const BookingPage: React.FC = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isBlocked = profile?.is_blocked === true;
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [configs, setConfigs] = useState<AppSettings | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [pauseMessage, setPauseMessage] = useState('');
  const [horariosDisponiveis, setHorariosDisponiveis] = useState<string[]>([]);
  
  // Form State
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    cep: '',
    address: '',
    latitude: 0,
    longitude: 0,
    service_date: '',
    service_time: '',
    vehicle_type: '',
    animal_transport: 'Não' as string,
    intensive_use: [] as string[],
    observations: '',
    agreed: false
  });

  const [lastBookingId, setLastBookingId] = useState<string>('');

  // Draft persistence
  useEffect(() => {
    const rascunho = localStorage.getItem('domcar_rascunho');
    if (rascunho) {
      try {
        const parsed = JSON.parse(rascunho);
        if (parsed && typeof parsed === 'object') {
          setFormData(prev => ({ ...prev, ...parsed }));
        }
      } catch (e) {
        // Erro ao recuperar rascunho
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('domcar_rascunho', JSON.stringify(formData));
  }, [formData]);

  useEffect(() => {
    if (!formData.service_date) {
      if (configs) {
        const times: string[] = [];
        const start = configs.start_time || "08:00";
        const end = configs.end_time || "18:00";
        const interval = configs.interval_minutes || 60;
        let current = new Date(`2000-01-01T${start}:00`);
        const endTime = new Date(`2000-01-01T${end}:00`);
        while (current <= endTime) {
          times.push(current.toTimeString().slice(0, 5));
          current = new Date(current.getTime() + interval * 60000);
        }
        setHorariosDisponiveis(times);
      } else {
        setHorariosDisponiveis(["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"]);
      }
      return;
    }

    // Listeners para bookings e bloqueios manuais
    const qBookings = query(
      collection(db, 'bookings'),
      where('service_date', '==', formData.service_date),
      where('status', '!=', 'CANCELADO')
    );
    
    const qBlocks = query(
      collection(db, 'scheduleBlocks'),
      where('block_date', '==', formData.service_date)
    );

    let occupiedBookings: string[] = [];
    let manualBlocks: ScheduleBlock[] = [];

    const updateAvailableSlots = () => {
      // Se houver um bloqueio de dia inteiro, nenhum horário fica disponível
      if (manualBlocks.some(b => b.is_full_day)) {
        setHorariosDisponiveis([]);
        if (formData.service_time) setFormData(prev => ({ ...prev, service_time: '' }));
        return;
      }

      const blockedTimes = manualBlocks.filter(b => !b.is_full_day && b.block_time).map(b => b.block_time!);
      const allOccupied = [...occupiedBookings, ...blockedTimes];
      
      const times: string[] = [];
      const start = configs?.start_time || "08:00";
      const end = configs?.end_time || "18:00";
      const interval = configs?.interval_minutes || 60;

      let current = new Date(`2000-01-01T${start}:00`);
      const endTime = new Date(`2000-01-01T${end}:00`);

      while (current <= endTime) {
        const timeStr = current.toTimeString().slice(0, 5);
        if (!allOccupied.includes(timeStr)) {
          times.push(timeStr);
        }
        current = new Date(current.getTime() + interval * 60000);
      }
      
      setHorariosDisponiveis(times);
      
      if (formData.service_time && !times.includes(formData.service_time)) {
        setFormData(prev => ({ ...prev, service_time: '' }));
      }
    };

    const unsubBookings = onSnapshot(qBookings, (snapshot) => {
      occupiedBookings = snapshot.docs.map(doc => (doc.data() as Booking).service_time);
      updateAvailableSlots();
    }, (err) => {
      console.error('Erro ao escutar bookings:', err);
    });

    const unsubBlocks = onSnapshot(qBlocks, (snapshot) => {
      manualBlocks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ScheduleBlock));
      updateAvailableSlots();
    }, (err) => {
      console.error('Erro ao escutar bloqueios:', err);
    });

    return () => {
      unsubBookings();
      unsubBlocks();
    };
  }, [formData.service_date, configs]);

  const intensiveUseOptions = [
    "Viagem recente",
    "Uso em praia (areia/salitre)",
    "Uso na estrada de barro, lama ou mato",
    "Mudança ou transporte de objetos",
    "Nenhuma das opções acima"
  ];

  const animalOptions = [
    "Não",
    "Sim, com frequência (uso diário)",
    "Sim, ocasional (uma vez ou outra)"
  ];

  useEffect(() => {
    const fetchConfigs = async () => {
      try {
        const settingsSnap = await getDoc(doc(db, 'appSettings', 'global'));
        if (settingsSnap.exists()) {
          setConfigs(settingsSnap.data() as AppSettings);
        } else {
          // Default configs if not set
          setConfigs({
            whatsapp_number: '5571987551129',
            start_time: '08:00',
            end_time: '18:00',
            interval_minutes: 60
          });
        }
      } catch (err) {
        // Non-critical: Failed to fetch app configs in Booking
        console.error('Error fetching configs:', err);
        
        // Handle firestore error if it's a permission issue
        if (err instanceof Error && (err.message.includes('permission') || err.message.includes('insufficient'))) {
          handleFirestoreError(err, OperationType.GET, 'appSettings/global');
        }

        // Set defaults on error to keep app working
        setConfigs({
          whatsapp_number: '5571987551129',
          start_time: '08:00',
          end_time: '18:00',
          interval_minutes: 60
        });
      }
    };

    fetchConfigs();

    // Real-time pause status
    const unsubPause = onSnapshot(doc(db, 'agendaPause', 'status'), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as AgendaPause;
        
        // Check if pause has expired
        if (data.is_paused && data.pause_until) {
          const now = new Date();
          const until = new Date(data.pause_until);
          if (now > until) {
            setIsPaused(false);
            return;
          }
        }
        
        setIsPaused(data.is_paused);
        setPauseMessage(data.pause_message || '');
      }
    }, (err) => {
      console.error('Error listening to pause status:', err);
    });

    return () => unsubPause();
  }, []);

  // Timer to check for pause expiration if the user is on the pause screen
  useEffect(() => {
    if (isPaused) {
      const checkExpiration = async () => {
        try {
          const pauseSnap = await getDoc(doc(db, 'agendaPause', 'status'));
          if (pauseSnap.exists()) {
            const data = pauseSnap.data() as AgendaPause;
            if (data.is_paused && data.pause_until) {
              const now = new Date();
              const until = new Date(data.pause_until);
              if (now > until) {
                setIsPaused(false);
              }
            } else if (!data.is_paused) {
              setIsPaused(false);
            }
          }
        } catch (e) {
          console.error('Error checking pause expiration:', e);
        }
      };

      const timer = setInterval(checkExpiration, 30000); // Check every 30s
      return () => clearInterval(timer);
    }
  }, [isPaused]);

  const handleFinalize = async () => {
    if (!formData.agreed) return;
    
    if (isBlocked) {
      window.open(getWhatsAppUrl(), '_blank');
      return;
    }

    // Basic validation before starting
    if (!formData.customer_name || !formData.customer_phone || !formData.service_date || !formData.service_time || !formData.vehicle_type) {
      alert('Por favor, preencha todos os campos obrigatórios antes de finalizar.');
      return;
    }

    setLoading(true);
    
    try {
      const bookingData = {
        customer_name: formData.customer_name.trim(),
        customer_email: formData.customer_email.trim(),
        customer_phone: formData.customer_phone.trim(),
        cep: formData.cep.trim(),
        address: formData.address.trim(),
        latitude: formData.latitude,
        longitude: formData.longitude,
        service_date: formData.service_date,
        service_time: formData.service_time,
        vehicle_type: formData.vehicle_type,
        animal_transport: formData.animal_transport,
        intensive_use: formData.intensive_use || [],
        observations: formData.observations.trim(),
        status: 'AGUARDANDO_AVALIACAO',
        uid: auth.currentUser?.uid || 'anonymous',
        createdAt: new Date().toISOString()
      };

      try {
        const docRef = await addDoc(collection(db, 'bookings'), bookingData);
        setLastBookingId(docRef.id);
      } catch (dbErr) {
        console.error("Erro ao salvar no Firestore:", dbErr);
        handleFirestoreError(dbErr, OperationType.CREATE, 'bookings');
      }
      
      localStorage.removeItem('domcar_rascunho');
      
      // Clear loading states BEFORE changing step to avoid DOM errors
      setLoading(false);
      setStep(3); // Move to success step
    } catch (err) {
      console.error("Erro ao finalizar agendamento:", err);
      let errorMessage = 'Ocorreu um erro ao salvar seu agendamento. Por favor, tente novamente.';
      
      if (err instanceof Error) {
        errorMessage = err.message;
        try {
          // Check if it's our JSON error format
          const parsed = JSON.parse(err.message);
          if (parsed.error && (parsed.error.includes('permission') || parsed.error.includes('insufficient'))) {
            errorMessage = 'Você não tem permissão para realizar esta ação. Por favor, faça login novamente.';
          } else if (parsed.error) {
            errorMessage = `Erro: ${parsed.error}`;
          }
        } catch (e) {
          // Not a JSON error, use the message directly
        }
      }
      
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getWhatsAppUrl = () => {
    try {
      const message = buildBookingMessage({
        ...formData,
        id: lastBookingId,
        status: 'AGUARDANDO_AVALIACAO',
        createdAt: new Date().toISOString(),
        intensive_use: formData.intensive_use || []
      } as any, window.location.origin);
      
      const rawPhone = configs?.whatsapp_number || '5571987551129';
      const phone = rawPhone.replace(/\D/g, '');
      return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    } catch (e) {
      console.error('Erro ao gerar URL do WhatsApp:', e);
      return '#';
    }
  };

  if (isPaused || isBlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
          <div className={`${isBlocked ? 'bg-blue-100' : 'bg-amber-100'} w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6`}>
            {isBlocked ? <MessageSquare className="text-blue-600" size={32} /> : <AlertCircle className="text-amber-600" size={32} />}
          </div>
          <h1 className="text-2xl font-bold mb-4">
            {isBlocked ? 'Autoatendimento DomCar' : 'Agenda Temporariamente Pausada'}
          </h1>
          <p className="text-slate-600 mb-8">
            {isBlocked 
              ? 'Para realizar seu agendamento, por favor entre em contato diretamente com nosso suporte via WhatsApp.'
              : (pauseMessage || 'Estamos realizando manutenções em nossa agenda. Voltaremos em breve!')}
          </p>
          {isBlocked ? (
            <a 
              href="https://wa.me/5571987551129" 
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-emerald-500 text-white px-8 py-3 rounded-2xl font-bold hover:bg-emerald-600 transition-all shadow-lg"
            >
              Falar no WhatsApp
            </a>
          ) : (
            <Link to="/" className="text-blue-600 font-bold hover:underline">Voltar para o Início</Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen overflow-x-hidden m-0 p-0 bg-[#F0F4FF] pb-20">
      {/* Header Area */}
      <div className="w-full px-5 pt-14 pb-10 mb-8 rounded-b-[40px] shadow-lg relative overflow-hidden bg-[#1A56DB]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-20 -mb-20 blur-2xl"></div>
        
        <div className="w-full relative z-10">
          <Link to="/" className="inline-flex items-center gap-2 text-white/80 hover:text-white mb-6 transition-colors font-medium">
            <ArrowLeft size={18} />
            Voltar
          </Link>
          <h1 className="text-3xl font-bold text-white mb-2">Agendamento</h1>
          <p className="text-white/70 text-sm font-medium">Reserve seu serviço em poucos passos</p>
        </div>
      </div>

      <div className="w-full px-5">
        {/* Progress Bar */}
        <div className="flex items-center justify-between mb-10 px-2">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-center flex-1 last:flex-none">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold transition-all shadow-md ${
                step >= i 
                  ? 'bg-[#1A56DB] text-white' 
                  : 'bg-white text-[#718096] border border-[#E2E8F0]'
              }`}>
                {step > i || (step === 3 && i <= 2) ? <Check size={20} /> : i}
              </div>
              {i < 2 && (
                <div className={`h-1 flex-1 mx-3 rounded-full ${step > i || step === 3 ? 'bg-[#1A56DB]' : 'bg-white border border-[#E2E8F0]'}`}></div>
              )}
            </div>
          ))}
        </div>

        <div className="w-full">
          {step === 1 && (
            <div className="space-y-6">
              {/* Seção: Dados Pessoais */}
              <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[#E2E8F0]">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#EBF2FF] flex items-center justify-center text-[#1A56DB]">
                    <User size={20} />
                  </div>
                  <h2 className="text-[18px] font-bold text-[#1A1A2E]">Dados Pessoais</h2>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-[#4A5568] mb-2">Nome Completo</label>
                    <div className="relative">
                      <input
                        type="text"
                        className="w-full pl-11 pr-4 py-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#1A56DB] focus:border-[#1A56DB] transition-all outline-none text-[#1A1A2E]"
                        placeholder="Seu nome"
                        value={formData.customer_name}
                        onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                      />
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#718096]" size={18} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#4A5568] mb-2">E-mail</label>
                    <div className="relative">
                      <input
                        type="email"
                        className="w-full pl-11 pr-4 py-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#1A56DB] focus:border-[#1A56DB] transition-all outline-none text-[#1A1A2E]"
                        placeholder="seu@email.com"
                        value={formData.customer_email}
                        onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                      />
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#718096]" size={18} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#4A5568] mb-2">WhatsApp</label>
                    <div className="relative">
                      <input
                        type="tel"
                        className="w-full pl-11 pr-4 py-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#1A56DB] focus:border-[#1A56DB] transition-all outline-none text-[#1A1A2E]"
                        placeholder="(00) 00000-0000"
                        value={formData.customer_phone}
                        onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                      />
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#718096]" size={18} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Seção: Localização */}
              <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[#E2E8F0]">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#EBF2FF] flex items-center justify-center text-[#1A56DB]">
                    <MapPin size={20} />
                  </div>
                  <h2 className="text-[18px] font-bold text-[#1A1A2E]">Localização</h2>
                </div>

                <div className="space-y-4 mb-6">
                  <label className="block text-sm font-medium text-[#4A5568] mb-2">CEP</label>
                  <div className="relative">
                    <input
                      type="text"
                      maxLength={8}
                      className="w-full pl-11 pr-4 py-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#1A56DB] focus:border-[#1A56DB] transition-all outline-none text-[#1A1A2E]"
                      placeholder="00000000"
                      value={formData.cep}
                      onChange={(e) => setFormData({ ...formData, cep: e.target.value.replace(/\D/g, '') })}
                    />
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#718096]" size={18} />
                  </div>
                </div>
                
                <CepLocationFinder 
                  cep={formData.cep} 
                  onLocationConfirmed={(lat, lng, addr) => setFormData({...formData, latitude: lat, longitude: lng, address: addr})} 
                />

                <div className="mt-6 pt-6 border-t border-[#F0F4FF]">
                  <label className="block text-sm font-medium text-[#4A5568] mb-2">Endereço Completo</label>
                  <textarea 
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-4 py-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#1A56DB] focus:border-[#1A56DB] transition-all outline-none h-24 resize-none text-[#1A1A2E]"
                    placeholder="Rua, número, complemento, bairro..."
                  />
                </div>
              </div>

              {/* Seção: Data e Horário */}
              <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[#E2E8F0]">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#EBF2FF] flex items-center justify-center text-[#1A56DB]">
                    <CalendarIcon size={20} />
                  </div>
                  <h2 className="text-[18px] font-bold text-[#1A1A2E]">Data e Horário</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-[#4A5568] mb-2">Data</label>
                    <div className="relative">
                      <input
                        type="date"
                        className="w-full pl-11 pr-4 py-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#1A56DB] focus:border-[#1A56DB] transition-all outline-none text-[#1A1A2E]"
                        value={formData.service_date}
                        onChange={(e) => setFormData({ ...formData, service_date: e.target.value })}
                      />
                      <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-[#718096]" size={18} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#4A5568] mb-2">Horário Disponível</label>
                    <div className="relative">
                      <select
                        className="w-full pl-11 pr-4 py-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#1A56DB] focus:border-[#1A56DB] transition-all outline-none appearance-none text-[#1A1A2E]"
                        value={formData.service_time}
                        onChange={(e) => setFormData({ ...formData, service_time: e.target.value })}
                      >
                        <option value="">Selecione o horário</option>
                        {horariosDisponiveis.map(h => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                      <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#718096]" size={18} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Seção: Veículo */}
              <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[#E2E8F0]">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#EBF2FF] flex items-center justify-center text-[#1A56DB]">
                    <Car size={20} />
                  </div>
                  <h2 className="text-[18px] font-bold text-[#1A1A2E]">Veículo</h2>
                </div>

                <div className="space-y-8">
                  <div>
                    <label className="block text-sm font-medium text-[#4A5568] mb-4">Tipo de veículo</label>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Pequeno (Hatch)', value: 'Pequeno (Hatch)' },
                        { label: 'Médio (Sedan)', value: 'Médio (Sedan)' },
                        { label: 'SUV / Caminhonete', value: 'SUV / Caminhonete' },
                        { label: 'Moto', value: 'Moto' }
                      ].map((type) => (
                        <button
                          key={type.value}
                          onClick={() => setFormData({ ...formData, vehicle_type: type.value })}
                          className={`py-3.5 px-4 rounded-xl border text-sm font-bold transition-all ${
                            formData.vehicle_type === type.value
                              ? 'bg-[#EBF2FF] border-[#1A56DB] text-[#1A56DB] shadow-sm'
                              : 'bg-white border-[#E2E8F0] text-[#4A5568] hover:border-[#CBD5E1]'
                          }`}
                        >
                          {type.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#F0F4FF]">
                    <label className="block text-sm font-medium text-[#4A5568] mb-4">Transporta animais?</label>
                    <div className="grid grid-cols-1 gap-3">
                      {[
                        { label: 'Não', value: 'Não', icon: Ban },
                        { label: 'Sim, com frequência (uso diário)', value: 'Sim, com frequência (uso diário)', icon: Dog },
                        { label: 'Sim, ocasional (uma vez ou outra)', value: 'Sim, ocasional (uma vez ou outra)', icon: PawPrint }
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => setFormData({ ...formData, animal_transport: opt.value })}
                          className={`flex items-center gap-4 p-4 rounded-xl border transition-all text-left ${
                            formData.animal_transport === opt.value
                              ? 'bg-[#EBF2FF] border-[#1A56DB] text-[#1A56DB] shadow-sm'
                              : 'bg-white border-[#E2E8F0] text-[#718096] hover:border-[#CBD5E1]'
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                            formData.animal_transport === opt.value ? 'bg-[#1A56DB] text-white' : 'bg-[#F8FAFC] text-[#718096]'
                          }`}>
                            <opt.icon size={20} />
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-[14px]">{opt.label}</span>
                            <span className="text-[12px] opacity-80">Selecione esta opção</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#F0F4FF]">
                    <label className="block text-sm font-medium text-[#4A5568] mb-4">Uso Intenso (Selecione se houver)</label>
                    <div className="space-y-3">
                      {intensiveUseOptions.map((option) => (
                        <button
                          key={option}
                          onClick={() => {
                            const current = formData.intensive_use;
                            const updated = current.includes(option)
                              ? current.filter(i => i !== option)
                              : [...current, option];
                            setFormData({ ...formData, intensive_use: updated });
                          }}
                          className={`w-full flex items-center gap-3 p-4 rounded-xl border transition-all text-left ${
                            formData.intensive_use.includes(option)
                              ? 'bg-[#EBF2FF] border-[#1A56DB] text-[#1A56DB] shadow-sm'
                              : 'bg-white border-[#E2E8F0] text-[#4A5568]'
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all ${
                            formData.intensive_use.includes(option)
                              ? 'bg-[#1A56DB] border-[#1A56DB]'
                              : 'bg-white border-[#CBD5E1]'
                          }`}>
                            {formData.intensive_use.includes(option) && <Check size={14} className="text-white" />}
                          </div>
                          <span className="text-sm font-bold">{option}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#F0F4FF]">
                    <label className="block text-sm font-medium text-[#4A5568] mb-4">Observações (Opcional)</label>
                    <div className="relative">
                      <textarea
                        className="w-full px-4 py-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#1A56DB] focus:border-[#1A56DB] transition-all outline-none h-32 resize-none text-[#1A1A2E]"
                        placeholder="Ex: Carro com muitos pelos de cachorro, manchas no banco traseiro, etc..."
                        value={formData.observations}
                        onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setStep(2)}
                disabled={!formData.customer_name || !formData.customer_phone || !formData.service_date || !formData.service_time || !formData.vehicle_type}
                className="w-full bg-[#1A56DB] text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-200 hover:bg-[#0A3EBF] disabled:opacity-50 disabled:shadow-none transition-all mt-8 mb-10"
              >
                Próximo Passo
                <ArrowRight size={20} />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              {/* Resumo do Agendamento */}
              <div className="bg-white rounded-[20px] p-8 shadow-sm border border-[#E2E8F0] text-center">
                <div className="w-20 h-20 rounded-[28px] bg-[#EBF2FF] flex items-center justify-center text-[#1A56DB] mx-auto mb-6 shadow-inner">
                  <ShieldCheck size={40} />
                </div>
                <h2 className="text-2xl font-bold text-[#1A1A2E] mb-2">Quase lá!</h2>
                <p className="text-[#718096] mb-8 font-medium">Confira os detalhes do seu agendamento.</p>

                <div className="bg-[#F8FAFC] rounded-2xl p-6 text-left space-y-5 border border-[#F1F5F9]">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <CalendarIcon size={20} />
                    </div>
                    <div>
                      <p className="text-[11px] text-[#718096] font-bold uppercase tracking-widest mb-0.5">Data e Hora</p>
                      <p className="text-[#1A1A2E] font-bold text-lg">{new Date(formData.service_date).toLocaleDateString('pt-BR')} às {formData.service_time}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <p className="text-[11px] text-[#718096] font-bold uppercase tracking-widest mb-0.5">Local de Atendimento</p>
                      <p className="text-[#1A1A2E] font-bold text-sm leading-relaxed">{formData.address}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <Car size={20} />
                    </div>
                    <div>
                      <p className="text-[11px] text-[#718096] font-bold uppercase tracking-widest mb-0.5">Veículo Selecionado</p>
                      <p className="text-[#1A1A2E] font-bold text-lg">{formData.vehicle_type}</p>
                      <p className="text-[13px] text-[#718096] font-medium">{formData.animal_transport === 'Não' ? 'Sem transporte de animais' : 'Com transporte de animais'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Seção: Critérios do Serviço */}
              <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[#E2E8F0]">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#EBF2FF] flex items-center justify-center text-[#1A56DB]">
                    <ClipboardList size={20} />
                  </div>
                  <h2 className="text-[18px] font-bold text-[#1A1A2E]">CRITÉRIOS DO SERVIÇO</h2>
                </div>

                <p className="text-sm text-[#718096] mb-8 leading-relaxed">
                  Para garantir qualidade, organização e segurança no atendimento, pedimos atenção aos seguintes critérios:
                </p>

                <div className="space-y-8">
                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <LayoutGrid size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#1A1A2E] mb-1">Organização do interior do veículo</h4>
                      <p className="text-xs text-[#718096] leading-relaxed">
                        O veículo deve estar com o interior organizado, sem excesso de objetos pessoais. Recomendamos retirar materiais de trabalho, documentos, papéis, bolsas, mochilas e itens do dia a dia.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#1A1A2E] mb-1">Conferência inicial do veículo</h4>
                      <p className="text-xs text-[#718096] leading-relaxed">
                        Antes do início do serviço, realizamos junto com o cliente uma conferência geral do veículo, garantindo transparência e alinhamento.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <Maximize size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#1A1A2E] mb-1">Espaço para execução</h4>
                      <p className="text-xs text-[#718096] leading-relaxed">
                        O local deve possuir espaço adequado para a execução do serviço, garantindo segurança e eficiência.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <Droplets size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#1A1A2E] mb-1">Equipamentos Independentes</h4>
                      <p className="text-xs text-[#718096] leading-relaxed">
                        Nossa operação é 100% independente. Utilizamos equipamentos de lavagem portátil com reservatório próprio, garantindo autonomia total durante o atendimento.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <Zap size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#1A1A2E] mb-1">Energia elétrica</h4>
                      <p className="text-xs text-[#718096] leading-relaxed">
                        Não utilizamos energia elétrica do cliente. Todos os equipamentos são a bateria.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#1A56DB] shrink-0">
                      <MessageSquare size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#1A1A2E] mb-1">Avaliação, orçamento e pagamento</h4>
                      <p className="text-xs text-[#718096] leading-relaxed">
                        Após o envio das informações, o orçamento final e o pagamento são tratados via WhatsApp (autoatendimento).
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-[#F0F4FF]">
                  <p className="text-xs text-[#718096] italic text-center">
                    Ao continuar, você confirma que leu e concorda com estes critérios.
                  </p>
                </div>
              </div>

              {/* Checkbox de Concordância */}
              <div className="bg-white rounded-[20px] p-2 shadow-sm border border-[#E2E8F0]">
                <label className="flex items-center gap-4 p-5 bg-[#F0F4FF] rounded-2xl cursor-pointer transition-all hover:bg-[#EBF2FF] text-left border border-[#D1E0FF]">
                  <input
                    type="checkbox"
                    className="w-6 h-6 text-[#1A56DB] rounded-lg border-[#CBD5E1] focus:ring-[#1A56DB]"
                    checked={formData.agreed}
                    onChange={(e) => setFormData({ ...formData, agreed: e.target.checked })}
                  />
                  <span className="text-sm text-[#1A56DB] font-bold">Li e concordo com os critérios do serviço</span>
                </label>
              </div>

              <div className="flex flex-col gap-4 mb-10">
                <div className="flex gap-4">
                  <button
                    onClick={() => setStep(1)}
                    disabled={loading}
                    className="flex-1 bg-white text-[#4A5568] py-5 rounded-2xl font-bold border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-all disabled:opacity-50"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={handleFinalize}
                    disabled={loading || !formData.agreed}
                    className="flex-[2] bg-[#1A56DB] text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-200 hover:bg-[#0A3EBF] disabled:opacity-50 transition-all"
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Finalizando...
                      </>
                    ) : (
                      <>
                        Finalizar Agendamento
                        <ArrowRight size={20} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="bg-white rounded-[32px] p-10 shadow-xl border border-[#E2E8F0] text-center">
              <div className="w-24 h-24 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mx-auto mb-8">
                <CheckCircle2 size={48} />
              </div>
              <h2 className="text-3xl font-bold text-[#1A1A2E] mb-4">Agendamento Realizado!</h2>
              <p className="text-[#718096] mb-10 text-lg">
                Seu pedido foi enviado com sucesso. Para agilizar a confirmação, clique no botão abaixo para nos enviar os detalhes via WhatsApp.
              </p>
              
              <div className="space-y-4">
                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#25D366] text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-emerald-200 hover:bg-[#128C7E] transition-all text-lg"
                >
                  <MessageSquare size={24} />
                  Enviar via WhatsApp
                </a>
                
                <Link
                  to="/"
                  className="w-full bg-white text-[#4A5568] py-5 rounded-2xl font-bold border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-all flex items-center justify-center"
                >
                  Voltar para o Início
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingPage;
