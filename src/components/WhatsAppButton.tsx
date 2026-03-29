import React from 'react';
import { MessageSquare } from 'lucide-react';
import { Booking } from '../types';

interface WhatsAppButtonProps {
  booking: Partial<Booking>;
  type?: 'booking' | 'cep';
}

const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({ booking, type = 'booking' }) => {
  const buildBookingMessage = (b: Partial<Booking>) => {
    const mapsLink = b.latitude && b.longitude 
      ? `\n📍 Localização: https://www.google.com/maps?q=${b.latitude},${b.longitude}`
      : '';

    return `*Novo Agendamento - DomCar SSA*
    
👤 Cliente: ${b.customer_name}
📞 Telefone: ${b.customer_phone}
🚗 Veículo: ${b.vehicle_type}
📅 Data: ${b.service_date}
⏰ Horário: ${b.service_time}
🏠 CEP: ${b.cep}
📍 Endereço: ${b.address}${mapsLink}

⚠️ Uso Intenso: ${(b.intensive_use || []).join(', ') || 'Nenhum'}
🐾 Animais: ${b.animal_transport === 'no' ? 'Não' : b.animal_transport === 'frequent' ? 'Frequente' : 'Ocasional'}

_Enviado via DomCar App_`;
  };

  const message = type === 'booking' 
    ? buildBookingMessage(booking)
    : `Olá, gostaria de consultar o CEP ${booking.cep} para atendimento.`;

  const whatsappUrl = `https://wa.me/5571987551129?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="w-full bg-green-600 text-white py-4 rounded-2xl font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-600/20"
    >
      <MessageSquare size={20} /> Finalizar pelo WhatsApp
    </a>
  );
};

export default WhatsAppButton;
