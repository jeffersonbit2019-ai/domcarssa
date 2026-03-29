import React from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, CheckCircle2, Maximize, Droplets, Zap, Info, LayoutGrid, MessageSquare } from 'lucide-react';

const ServiceCriteria: React.FC = () => {
  {/* CRITICAL: DO NOT CHANGE THESE CRITERIA WITHOUT EXPLICIT USER APPROVAL */}
  const criteria = [
    {
      icon: <LayoutGrid className="text-blue-600" />,
      title: "Organização do interior do veículo",
      desc: "O veículo deve estar com o interior organizado, sem excesso de objetos pessoais. Recomendamos retirar materiais de trabalho, documentos, papéis, bolsas, mochilas e itens do dia a dia."
    },
    {
      icon: <CheckCircle2 className="text-blue-600" />,
      title: "Conferência inicial do veículo",
      desc: "Antes do início do serviço, realizamos junto com o cliente uma conferência geral do veículo, garantindo transparência e alinhamento."
    },
    {
      icon: <Maximize className="text-blue-600" />,
      title: "Espaço para execução",
      desc: "O local deve possuir espaço adequado para a execução do serviço, garantindo segurança e eficiência."
    },
    {
      icon: <Droplets className="text-blue-600" />,
      title: "Equipamentos Independentes",
      desc: "Nossa operação é 100% independente. Utilizamos equipamentos de lavagem portátil com reservatório próprio, garantindo autonomia total durante o atendimento."
    },
    {
      icon: <Zap className="text-blue-600" />,
      title: "Energia elétrica",
      desc: "Não utilizamos energia elétrica do cliente. Todos os equipamentos são a bateria."
    },
    {
      icon: <MessageSquare className="text-blue-600" />,
      title: "Avaliação, orçamento e pagamento",
      desc: "Após o envio das informações, o orçamento final e o pagamento são tratados via WhatsApp (autoatendimento)."
    }
  ];

  return (
    <div className="w-full min-h-screen overflow-x-hidden m-0 p-0 bg-slate-50 py-16">
      <div className="w-full px-4">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-display font-bold mb-4 uppercase">Critérios do Serviço</h1>
          <p className="text-slate-600 max-w-2xl mx-auto">Para garantir qualidade, praticidade e o melhor resultado no seu veículo, pedimos atenção aos pontos abaixo:</p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-8 md:p-12 space-y-12">
            {criteria.map((item, idx) => (
              <div key={idx} className="flex gap-6">
                <div className="bg-blue-50 w-12 h-12 rounded-xl flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                  <p className="text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-blue-600 p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="bg-white/20 p-3 rounded-full">
                <Info size={24} />
              </div>
              <div>
                <p className="font-bold text-lg">Dúvidas sobre o local?</p>
                <p className="text-blue-100">Fale conosco pelo WhatsApp antes de agendar.</p>
              </div>
            </div>
            <Link 
              to="/booking" 
              className="bg-white text-blue-600 px-8 py-3 rounded-xl font-bold hover:bg-blue-50 transition-all whitespace-nowrap"
            >
              Agendar Agora
            </Link>
          </div>
        </div>

        <div className="mt-12 text-center">
          <p className="text-slate-500 text-sm">
            Ao realizar um agendamento, você declara estar ciente e de acordo com os critérios acima.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ServiceCriteria;
