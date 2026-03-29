export type BookingStatus = 'PENDENTE' | 'AGUARDANDO_AVALIACAO' | 'EM_AVALIACAO' | 'APROVADO' | 'EM_EXECUCAO' | 'FINALIZADO' | 'CANCELADO' | 'ARQUIVADO' | 'REAGENDADO' | 'DESISTENCIA';
export type OperationalStatus = 'AGENDADO' | 'FEITO' | 'CANCELADO' | 'REAGENDADO';
export type AnimalTransport = string;

export interface Booking {
  id?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  cep: string;
  address: string;
  latitude?: number;
  longitude?: number;
  service_date: string;
  service_time: string;
  animal_transport: AnimalTransport;
  intensive_use: string[];
  vehicle_type: string;
  status: BookingStatus;
  operational_status?: OperationalStatus;
  service_type?: string;
  final_value?: number;
  admin_notes?: string;
  observations?: string;
  uid?: string;
  createdAt: string;
}

export interface AppSettings {
  whatsapp_number: string;
  start_time: string;
  end_time: string;
  interval_minutes: number;
}

export interface ScheduleBlock {
  id?: string;
  block_date: string;
  block_time?: string;
  reason?: string;
  is_full_day: boolean;
}

export interface AgendaPause {
  is_paused: boolean;
  pause_message: string;
  pause_until?: string; // ISO string
}

export interface CostEntry {
  id?: string;
  description: string;
  category: 'material' | 'deslocamento' | 'manutenção' | 'água' | 'outros';
  value: number;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: 'admin' | 'user';
  is_blocked?: boolean;
}
