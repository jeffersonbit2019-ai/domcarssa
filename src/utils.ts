import { Booking } from './types';

export const buildBookingMessage = (booking: Booking, appUrl: string): string => {
  const mapsLink = (booking.latitude && booking.longitude)
    ? `\n📍 Localização: https://www.google.com/maps?q=${booking.latitude},${booking.longitude}`
    : '';

  return `Olá DomCar SSA! Gostaria de agendar uma lavagem.

👤 Nome: ${booking.customer_name}
📧 Email: ${booking.customer_email}
📞 Tel: ${booking.customer_phone}
🚗 Veículo: ${booking.vehicle_type}
📅 Data: ${booking.service_date}
⏰ Hora: ${booking.service_time}
📮 CEP: ${booking.cep}
🏠 Endereço: ${booking.address}${mapsLink}
🐾 Animais: ${booking.animal_transport}
💪 Uso Intenso: ${(booking.intensive_use || []).join(', ') || 'Nenhum'}
📝 Observações: ${booking.observations || 'Nenhuma'}

Por favor, confirme meu agendamento.`;
};

export const buildCepCheckMessage = (cep: string): string => {
  return `Olá DomCar SSA! Gostaria de verificar a disponibilidade para o CEP: ${cep}`;
};

export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const downloadCSV = (data: any[], filename: string) => {
  if (data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row => 
      headers.map(fieldName => {
        const value = row[fieldName];
        const escaped = ('' + value).replace(/"/g, '""');
        return `"${escaped}"`;
      }).join(',')
    )
  ];
  
  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    if (link.parentNode === document.body) {
      document.body.removeChild(link);
    }
  }
};
