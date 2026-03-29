import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Booking } from '../types';
import { ClipboardList, Clock, CheckCircle2, XCircle, LayoutGrid, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyBookings: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'bookings'),
      where('uid', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      setBookings(snap.docs.map(d => ({ id: d.id, ...d.data() } as Booking)));
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'bookings');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'FINALIZADO': return 'bg-emerald-100 text-emerald-700';
      case 'CANCELADO': return 'bg-red-100 text-red-700';
      case 'PENDENTE': return 'bg-amber-100 text-amber-700';
      default: return 'bg-blue-100 text-blue-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'FINALIZADO': return <CheckCircle2 size={16} />;
      case 'CANCELADO': return <XCircle size={16} />;
      default: return <Clock size={16} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F0F4FF]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F4FF] pb-20">
      <div className="bg-blue-600 p-8 rounded-b-[40px] shadow-lg mb-8">
        <Link to="/home" className="inline-flex items-center gap-2 text-white/80 hover:text-white mb-6 transition-colors font-medium">
          <ArrowLeft size={18} />
          Voltar
        </Link>
        <h1 className="text-3xl font-bold text-white">Meus Agendamentos</h1>
        <p className="text-white/70 text-sm">Acompanhe o status dos seus pedidos</p>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-6">
        {bookings.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl shadow-sm text-center border border-slate-100">
            <ClipboardList size={64} className="mx-auto text-slate-200 mb-4" />
            <h2 className="text-xl font-bold text-slate-800 mb-2">Nenhum agendamento encontrado</h2>
            <p className="text-slate-500 mb-8">Você ainda não realizou nenhum agendamento conosco.</p>
            <Link to="/booking" className="inline-block bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all">
              Agendar Agora
            </Link>
          </div>
        ) : (
          bookings.map((booking) => (
            <div
              key={booking.id}
              className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden"
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{booking.vehicle_type}</h3>
                    <p className="text-sm text-slate-500">{new Date(booking.service_date).toLocaleDateString('pt-BR')} às {booking.service_time}</p>
                  </div>
                  <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getStatusColor(booking.status)}`}>
                    {getStatusIcon(booking.status)}
                    {booking.status.replace('_', ' ')}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm text-slate-600 flex items-center gap-2">
                    <span className="font-bold">Endereço:</span> {booking.address}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default MyBookings;
