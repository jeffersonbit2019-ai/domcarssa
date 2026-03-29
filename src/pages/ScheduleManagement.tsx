import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ScheduleBlock } from '../types';
import { Calendar as CalendarIcon, Clock, Trash2, Plus, AlertCircle, Info } from 'lucide-react';

const ScheduleManagement: React.FC = () => {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newBlock, setNewBlock] = useState<Partial<ScheduleBlock>>({
    block_date: '',
    block_time: '',
    reason: '',
    is_full_day: false
  });

  useEffect(() => {
    const q = query(collection(db, 'scheduleBlocks'), orderBy('block_date', 'asc'));
    const unsubscribe = onSnapshot(q, (snap) => {
      setBlocks(snap.docs.map(d => ({ id: d.id, ...d.data() } as ScheduleBlock)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'scheduleBlocks');
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlock.block_date) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'scheduleBlocks'), {
        ...newBlock,
        createdAt: new Date().toISOString()
      });
      setNewBlock({ block_date: '', block_time: '', reason: '', is_full_day: false });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'scheduleBlocks');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBlock = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'scheduleBlocks', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'scheduleBlocks');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold">Gerenciamento de Agenda</h2>
        <p className="text-slate-500">Bloqueie datas e horários específicos para agendamentos</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm sticky top-8">
            <h3 className="font-bold mb-6 flex items-center gap-2">
              <Plus size={20} className="text-blue-600" />
              Novo Bloqueio
            </h3>
            <form onSubmit={handleAddBlock} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data</label>
                <input
                  type="date"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={newBlock.block_date}
                  onChange={e => setNewBlock({ ...newBlock, block_date: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-2 mb-4">
                <input
                  type="checkbox"
                  id="fullDay"
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  checked={newBlock.is_full_day}
                  onChange={e => setNewBlock({ ...newBlock, is_full_day: e.target.checked })}
                />
                <label htmlFor="fullDay" className="text-sm font-medium text-slate-700">Dia Inteiro</label>
              </div>

              {!newBlock.is_full_day && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Horário</label>
                  <input
                    type="time"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newBlock.block_time}
                    onChange={e => setNewBlock({ ...newBlock, block_time: e.target.value })}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Motivo (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ex: Manutenção, Feriado..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={newBlock.reason}
                  onChange={e => setNewBlock({ ...newBlock, reason: e.target.value })}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50 flex items-center justify-center"
              >
                {isSubmitting ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Adicionar Bloqueio'}
              </button>
            </form>
          </div>
        </div>

        {/* List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold">Bloqueios Ativos</h3>
              <span className="text-xs font-bold bg-slate-200 text-slate-600 px-2.5 py-1 rounded-full">
                {blocks.length} Bloqueios
              </span>
            </div>

            <div className="divide-y divide-slate-50">
                {loading ? (
                  <div className="p-12 text-center flex justify-center">
                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : blocks.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Info className="text-slate-300" size={32} />
                    </div>
                    <p className="text-slate-500">Nenhum bloqueio configurado</p>
                  </div>
                ) : (
                  blocks.map(block => (
                    <div
                      key={block.id}
                      className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${block.is_full_day ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                          {block.is_full_day ? <CalendarIcon size={20} /> : <Clock size={20} />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-900">
                              {block.block_date ? new Date(block.block_date + 'T00:00:00').toLocaleDateString('pt-BR') : 'Data inválida'}
                            </p>
                            {block.is_full_day && (
                              <span className="text-[10px] uppercase tracking-wider font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md">
                                Dia Inteiro
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-500">
                            {block.is_full_day ? 'Bloqueio total' : `Horário: ${block.block_time}`}
                            {block.reason && ` • ${block.reason}`}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => block.id && handleDeleteBlock(block.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))
                )}
            </div>
          </div>

          <div className="mt-6 bg-blue-50 p-6 rounded-3xl border border-blue-100 flex gap-4">
            <AlertCircle className="text-blue-600 shrink-0" size={24} />
            <p className="text-sm text-blue-800 leading-relaxed">
              <strong>Dica:</strong> Bloqueios de dia inteiro impedem qualquer agendamento na data selecionada. 
              Bloqueios de horário impedem apenas o slot específico.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default React.memo(ScheduleManagement);
