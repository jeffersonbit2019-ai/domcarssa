import React from 'react';
import { Link } from 'react-router-dom';
import { Battery, Droplets, MapPin, CheckCircle2, ArrowRight, MessageSquare } from 'lucide-react';
import { useAuth } from '../components/AuthProvider';

const Home: React.FC = () => {
  const { profile } = useAuth();
  const isBlocked = profile?.is_blocked === true;

  return (
    <div className="w-full min-h-screen overflow-x-hidden m-0 p-0 bg-[#0044ff]">
      {/* Hero Section */}
      <section className="relative min-h-[95vh] flex items-center bg-[#0044ff] overflow-hidden">
        {/* Background Elements - Replicating the exact blue from the image */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[#0044ff]"></div>
        </div>

        <div className="w-full px-4 sm:px-6 lg:px-8 relative z-10 py-12 flex flex-col items-center">
          <div className="flex flex-col items-center mb-4">
            {/* Logo and Branding - Matching the image exactly */}
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-2">
                <Droplets className="w-20 h-20 text-white fill-[#00ccff]/40" />
              </div>
              <h1 className="text-7xl md:text-9xl font-display font-black text-white tracking-tight flex items-baseline gap-2">
                DomCar <span className="text-[#55ccff]">SSA</span>
              </h1>
              <p className="text-xl md:text-3xl text-white font-medium tracking-wide mt-1 opacity-100">
                Lavagem Automotiva a Domicílio
              </p>
            </div>
          </div>

          {/* Hero Image - Silver BMW 7 Series matching the image exactly */}
          <div className="relative w-full max-w-5xl mx-auto">
            <img 
              src="https://i.ibb.co/S4nMD3kH/IMG-20260318-181953.png" 
              alt="Silver BMW 7 Series" 
              className="w-full h-auto object-contain relative z-10 drop-shadow-[0_35px_35px_rgba(0,0,0,0.4)]"
              referrerPolicy="no-referrer"
            />
            
            {/* The glowing ring from the image */}
            <div className="absolute bottom-[12%] left-1/2 -translate-x-1/2 w-[90%] h-[20%] border-b-[4px] border-[#00ccff] rounded-[100%] blur-[1px] shadow-[0_15px_40px_rgba(0,204,255,0.9)] opacity-80"></div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-6 mt-8">
            {!isBlocked ? (
              <Link 
                to="/booking" 
                className="bg-white text-blue-700 px-12 py-4 rounded-2xl font-black text-xl flex items-center justify-center gap-3 hover:bg-blue-50 transition-all shadow-xl group"
              >
                Agendar Agora
                <ArrowRight size={24} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            ) : (
              <a 
                href="https://wa.me/5571987551129" 
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-500 text-white px-12 py-4 rounded-2xl font-black text-xl flex items-center justify-center gap-3 hover:bg-emerald-600 transition-all shadow-xl group"
              >
                Autoatendimento WhatsApp
                <MessageSquare size={24} />
              </a>
            )}
            <Link 
              to="/criteria" 
              className="bg-blue-900/40 backdrop-blur-md text-white border border-white/20 px-12 py-4 rounded-2xl font-bold text-xl flex items-center justify-center gap-2 hover:bg-blue-800/60 transition-all"
            >
              Ver Critérios
            </Link>
          </div>
        </div>
      </section>

      {/* Differentials */}
      <section className="py-24 bg-white w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">Por que escolher a DomCar?</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">Tecnologia e sustentabilidade unidas para oferecer o melhor cuidado para o seu veículo.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Battery className="w-8 h-8 text-blue-600" />,
                title: "100% a Bateria",
                desc: "Nossos equipamentos são totalmente autônomos. Não precisamos da sua energia elétrica."
              },
              {
                icon: <Droplets className="w-8 h-8 text-blue-600" />,
                title: "Sem Mangueira",
                desc: "Lavagem ecológica de alta performance com baixíssimo consumo de água e zero sujeira no local."
              },
              {
                icon: <MapPin className="w-8 h-8 text-blue-600" />,
                title: "Onde Você Estiver",
                desc: "Atendemos em condomínios, empresas ou residências em toda Salvador com total conveniência."
              }
            ].map((item, idx) => (
              <div 
                key={idx}
                className="bg-slate-50 p-8 rounded-3xl border border-slate-100 transition-all hover:-translate-y-2"
              >
                <div className="bg-white w-16 h-16 rounded-2xl shadow-sm flex items-center justify-center mb-6">
                  {item.icon}
                </div>
                <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                <p className="text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 bg-slate-50 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">Como Funciona?</h2>
              <p className="text-slate-600 mb-8 font-medium">
                Para garantir qualidade, organização e segurança no atendimento, seguimos alguns critérios importantes antes da execução do serviço.
              </p>
              <div className="space-y-8">
                {[
                  { 
                    step: "01", 
                    title: "Organização do interior do veículo", 
                    desc: "O veículo deve estar com o interior organizado, sem excesso de objetos pessoais. Recomendamos retirar materiais de trabalho, documentos, papéis, bolsas, mochilas e itens do dia a dia para facilitar a execução do serviço e garantir um melhor resultado na higienização." 
                  },
                  { 
                    step: "02", 
                    title: "Conferência inicial do veículo", 
                    desc: "Antes do início do serviço, realizamos junto com o cliente uma conferência geral do veículo, garantindo transparência, alinhamento e segurança sobre o atendimento que será executado." 
                  },
                  { 
                    step: "03", 
                    title: "Espaço para execução", 
                    desc: "O local deve possuir espaço adequado para a execução do serviço, permitindo uma operação segura, organizada e eficiente." 
                  },
                  { 
                    step: "04", 
                    title: "Equipamentos Independentes", 
                    desc: "Nossa operação é 100% independente. Utilizamos equipamentos de lavagem portátil com reservatório próprio, garantindo autonomia total durante o atendimento." 
                  },
                  { 
                    step: "05", 
                    title: "Energia elétrica", 
                    desc: "Não utilizamos energia elétrica do cliente. Todos os nossos equipamentos são 100% a bateria." 
                  },
                  { 
                    step: "06", 
                    title: "Avaliação, orçamento e pagamento", 
                    desc: "Após o envio das informações necessárias, a avaliação do atendimento, o orçamento final e o pagamento são tratados pelo WhatsApp, por meio do nosso autoatendimento." 
                  }
                ].map((item, idx) => (
                  <div key={idx} className="flex gap-6">
                    <span className="text-4xl font-display font-black text-blue-200 leading-none">{item.step}</span>
                    <div>
                      <h4 className="text-xl font-bold mb-2">{item.title}</h4>
                      <p className="text-slate-600 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl">
                <img 
                  src="https://i.ibb.co/dsRYHWN8/Funcion-rio-da-Dom-Car-SSA-lavando-o-carro.png" 
                  alt="Lavagem automotiva profissional DomCar SSA" 
                  className="w-full h-full object-cover rounded-2xl"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="absolute -bottom-8 -left-8 bg-blue-600 p-8 rounded-3xl text-white shadow-xl hidden md:block">
                <div className="flex items-center gap-4 mb-2">
                  <CheckCircle2 size={32} />
                  <span className="text-3xl font-bold">100%</span>
                </div>
                <p className="font-medium opacity-90">Satisfação Garantida</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-blue-600 relative overflow-hidden w-full">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500 rounded-full blur-3xl opacity-50 -mr-48 -mt-48"></div>
        <div className="w-full px-4 text-center relative z-10">
          <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-8">Pronto para deixar seu carro como novo?</h2>
          <p className="text-blue-100 text-xl mb-12">Agende agora e experimente o futuro da lavagem automotiva.</p>
          <Link 
            to="/booking" 
            className="inline-block bg-white text-blue-600 px-10 py-5 rounded-2xl font-bold text-xl hover:bg-blue-50 transition-all shadow-xl"
          >
            Começar Agendamento
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
