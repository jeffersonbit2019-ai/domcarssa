import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, ChevronDown, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { agentKnowledge, fallbackResponse, welcomeMessage, suggestions } from '../data/agentKnowledge';

const BookingAgent: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([
    { role: 'model', text: welcomeMessage }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const findResponse = (userInput: string): string => {
    const normalizedInput = userInput.toLowerCase();
    
    // Procura por correspondência de palavras-chave
    for (const item of agentKnowledge) {
      if (item.keywords.some(keyword => normalizedInput.includes(keyword.toLowerCase()))) {
        return item.response;
      }
    }
    
    return fallbackResponse;
  };

  const handleSend = async (text?: string) => {
    const messageToSend = text || input.trim();
    if (!messageToSend || loading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: messageToSend }]);
    setLoading(true);

    // Simula um pequeno delay para parecer mais natural
    setTimeout(() => {
      const response = findResponse(messageToSend);
      setMessages(prev => [...prev, { role: 'model', text: response }]);
      setLoading(false);
    }, 600);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      {isOpen && (
        <div
          className="absolute bottom-20 right-0 w-[350px] sm:w-[400px] bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col"
          style={{ height: '500px' }}
        >
            {/* Header */}
            <div className="bg-blue-600 p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl">
                  <Bot size={20} />
                </div>
                <div>
                  <p className="font-bold text-sm">Assistente DomCar</p>
                  <p className="text-[10px] opacity-80 uppercase tracking-wider font-bold">Online agora</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="hover:bg-white/10 p-1 rounded-lg transition-colors">
                <ChevronDown size={20} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-50">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-900/10' 
                      : 'bg-white text-slate-700 rounded-tl-none border border-slate-100 shadow-sm'
                  }`}>
                    <div className="prose prose-sm max-w-none prose-p:leading-relaxed">
                      <ReactMarkdown>
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {!loading && messages[messages.length - 1]?.role === 'model' && (
                <div className="flex flex-wrap gap-2 pt-2 pb-2">
                  {suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(suggestion)}
                      className="text-xs bg-white border border-blue-100 text-blue-600 px-3 py-1.5 rounded-full hover:bg-blue-50 transition-colors flex items-center gap-1 shadow-sm"
                    >
                      <Sparkles size={10} />
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
              <input 
                type="text" 
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Tire sua dúvida aqui..."
                className="flex-grow bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
              <button 
                onClick={() => handleSend()}
                disabled={loading || !input.trim()}
                className="bg-blue-600 text-white p-2 rounded-xl hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-[#1A56DB] text-white p-4 rounded-2xl shadow-2xl shadow-blue-900/20 hover:bg-[#0A3EBF] transition-all flex items-center gap-3 group border border-white/10"
      >
        <div className="relative">
          <MessageSquare className="group-hover:scale-110 transition-transform" />
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 border-2 border-[#1A56DB] rounded-full"></div>
        </div>
        <span className="font-bold pr-2 hidden sm:inline">Dúvidas?</span>
      </button>
    </div>
  );
};

export default React.memo(BookingAgent);
