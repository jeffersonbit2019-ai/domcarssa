import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import { Booking } from '../types';
import { formatCurrency, downloadCSV } from '../utils';
import { Download, TrendingUp, DollarSign, CheckCircle2, Users, ClipboardList } from 'lucide-react';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

interface ReportsProps {
  bookings: Booking[];
}

const Reports: React.FC<ReportsProps> = ({ bookings }) => {
  // Data Processing
  const totalRevenue = bookings.reduce((acc, b) => acc + (b.final_value || 0), 0);
  const completedCount = bookings.filter(b => b.status === 'FINALIZADO').length;
  const avgTicket = completedCount > 0 ? totalRevenue / completedCount : 0;
  const uniqueClients = new Set(bookings.map(b => b.customer_email)).size;

  // Status Distribution
  const statusData = Object.entries(
    bookings.reduce((acc, b) => {
      const status = b.status || 'DESCONHECIDO';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name: (name || '').replace(/_/g, ' '), value }));

  // Revenue by Date
  const revenueByDate = Object.entries(
    bookings.reduce((acc, b) => {
      const date = b.service_date;
      acc[date] = (acc[date] || 0) + (b.final_value || 0);
      return acc;
    }, {} as Record<string, number>)
  ).map(([date, revenue]) => ({ date, revenue })).sort((a, b) => a.date.localeCompare(b.date));

  // Vehicle Type Distribution
  const vehicleData = Object.entries(
    bookings.reduce((acc, b) => {
      const type = b.vehicle_type || 'OUTRO';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }));

  const handleExportCSV = () => {
    const data = bookings.map(b => ({
      ID: b.id,
      Cliente: b.customer_name,
      Telefone: b.customer_phone,
      Email: b.customer_email,
      Data: b.service_date,
      Hora: b.service_time,
      Veiculo: b.vehicle_type,
      Status: b.status,
      Valor: b.final_value || 0,
      Endereco: b.address,
      CEP: b.cep
    }));
    downloadCSV(data, `relatorio-domcar-${new Date().toISOString().split('T')[0]}.csv`);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Relatórios e Métricas</h2>
          <p className="text-slate-500">Análise de desempenho da DomCar SSA</p>
        </div>
        <button 
          onClick={handleExportCSV}
          className="bg-white border border-slate-200 text-slate-700 px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
        >
          <Download size={18} />
          Exportar CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {[
          { label: 'Receita Total', value: formatCurrency(totalRevenue), icon: <DollarSign className="text-blue-600" />, color: 'bg-blue-50' },
          { label: 'Ticket Médio', value: formatCurrency(avgTicket), icon: <TrendingUp className="text-emerald-600" />, color: 'bg-emerald-50' },
          { label: 'Agendamentos', value: bookings.length, icon: <ClipboardList className="text-slate-600" />, color: 'bg-slate-50' },
          { label: 'Taxa de Conclusão', value: `${((completedCount / (bookings.length || 1)) * 100).toFixed(1)}%`, icon: <CheckCircle2 className="text-amber-600" />, color: 'bg-amber-50' },
          { label: 'Clientes Únicos', value: uniqueClients, icon: <Users className="text-indigo-600" />, color: 'bg-indigo-50' }
        ].map((kpi, idx) => (
          <div key={idx} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className={`${kpi.color} w-12 h-12 rounded-2xl flex items-center justify-center mb-4`}>
              {kpi.icon}
            </div>
            <p className="text-sm font-medium text-slate-500 mb-1">{kpi.label}</p>
            <p className="text-2xl font-bold">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Revenue Chart */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="font-bold mb-8">Tendência de Receita</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueByDate}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} dot={{ r: 4, fill: '#2563eb' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="font-bold mb-8">Distribuição por Status</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vehicle Type Distribution */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="font-bold mb-8">Tipos de Veículo</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vehicleData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="value" fill="#2563eb" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default React.memo(Reports);
