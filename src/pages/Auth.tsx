import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthProvider';
import { auth } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider 
} from 'firebase/auth';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  User as UserIcon, 
  Phone, 
  Droplet, 
  AlertCircle
} from 'lucide-react';

const Auth: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Validation states
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const validateEmail = (email: string) => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const numbers = value.replace(/\D/g, '');
    
    let formatted = numbers;
    if (numbers.length > 0) {
      formatted = '(' + numbers.substring(0, 2);
      if (numbers.length > 2) {
        formatted += ') ' + numbers.substring(2, 7);
        if (numbers.length > 7) {
          formatted += '-' + numbers.substring(7, 11);
        }
      }
    }
    setPhone(formatted);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrors({});
    
    const newErrors: Record<string, string> = {};
    if (!email) newErrors.email = 'E-mail é obrigatório';
    else if (!validateEmail(email)) newErrors.email = 'E-mail inválido';
    if (!password) newErrors.password = 'Senha é obrigatória';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError('E-mail ou senha incorretos.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrors({});
    
    const newErrors: Record<string, string> = {};
    if (!name) newErrors.name = 'Nome é obrigatório';
    if (!email) newErrors.email = 'E-mail é obrigatório';
    else if (!validateEmail(email)) newErrors.email = 'E-mail inválido';
    if (!phone) newErrors.phone = 'Telefone é obrigatório';
    if (!password) newErrors.password = 'Senha é obrigatória';
    else if (password.length < 6) newErrors.password = 'Mínimo 6 caracteres';
    if (confirmPassword !== password) newErrors.confirmPassword = 'As senhas não coincidem';
    if (!acceptTerms) newErrors.terms = 'Você deve aceitar os termos';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError('Erro ao criar conta. Verifique os dados ou tente outro e-mail.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      navigate('/');
    } catch (err) {
      console.error(err);
      setError('Erro ao entrar com Google.');
    } finally {
      setLoading(false);
    }
  };

  const inputClasses = (errorKey: string) => `
    w-full h-[52px] pl-12 pr-4 bg-white border-[1.5px] rounded-[12px] outline-none transition-all 
    focus:border-[#1A56DB] focus:ring-4 focus:ring-[#1A56DB]/10 
    ${errors[errorKey] ? 'border-red-500' : 'border-[#E2E8F0]'}
  `;

  const labelClasses = "text-[13px] font-semibold text-[#374151] ml-1 block mb-1.5";

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* Top Section */}
      <div className="bg-[linear-gradient(160deg,#1A56DB,#0A3EBF)] pt-[48px] pb-[32px] px-6 text-center text-white">
        <div className="flex flex-col items-center gap-2">
          <Droplet className="text-white w-12 h-12" />
          <h1 className="text-3xl font-bold tracking-tight mt-2">DomCar SSA</h1>
          <p className="text-white font-medium">Lavagem Automotiva a Domicílio</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-white border-b border-[#E2E8F0]">
        <button 
          onClick={() => setActiveTab('login')}
          className={`flex-1 py-4 text-center font-bold transition-all relative ${
            activeTab === 'login' ? 'text-[#1A56DB]' : 'text-[#9CA3AF]'
          }`}
        >
          ENTRAR
          {activeTab === 'login' && (
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#1A56DB]" />
          )}
        </button>
        <button 
          onClick={() => setActiveTab('register')}
          className={`flex-1 py-4 text-center font-bold transition-all relative ${
            activeTab === 'register' ? 'text-[#1A56DB]' : 'text-[#9CA3AF]'
          }`}
        >
          CADASTRAR
          {activeTab === 'register' && (
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#1A56DB]" />
          )}
        </button>
      </div>

      {/* Auth Form Container */}
      <div className="flex-grow px-6 pt-8 pb-12 max-w-md mx-auto w-full">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-[14px] flex items-center gap-3 text-red-600 text-sm">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {activeTab === 'login' ? (
          <form 
            onSubmit={handleLogin}
            className="space-y-5"
          >
              {/* Email Field */}
              <div>
                <label className={labelClasses}>E-mail</label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-4 text-[#9CA3AF]" size={18} />
                  <input 
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClasses('email')}
                  />
                </div>
                {errors.email && <p className="text-[11px] text-red-500 mt-1 ml-1">{errors.email}</p>}
              </div>

              {/* Password Field */}
              <div>
                <label className={labelClasses}>Senha</label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-4 text-[#9CA3AF]" size={18} />
                  <input 
                    type={showPassword ? "text" : "password"}
                    placeholder="Sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClasses('password')}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-[#9CA3AF] hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className="text-[11px] text-red-500 mt-1 ml-1">{errors.password}</p>}
              </div>

              <div className="text-right">
                <button type="button" className="text-[13px] font-semibold text-[#1A56DB] hover:underline">
                  Esqueci minha senha
                </button>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full h-[56px] bg-[#1A56DB] text-white rounded-[14px] font-bold text-lg shadow-[0_4px_16px_rgba(26,86,219,0.4)] hover:bg-[#0A3EBF] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Entrar"
                )}
              </button>

              <div className="flex items-center gap-4 py-2">
                <div className="flex-grow h-[1px] bg-[#E2E8F0]" />
                <span className="text-[#9CA3AF] text-xs font-bold uppercase tracking-wider">— OU —</span>
                <div className="flex-grow h-[1px] bg-[#E2E8F0]" />
              </div>

              <button 
                type="button"
                onClick={handleGoogleLogin}
                className="w-full h-[52px] bg-white border-[1.5px] border-[#E2E8F0] text-[#374151] rounded-[14px] font-bold flex items-center justify-center gap-3 hover:bg-slate-50 transition-all"
              >
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                Continuar com Google
              </button>
            </form>
          ) : (
            <form 
              onSubmit={handleRegister}
              className="space-y-4"
            >
              {/* Name Field */}
              <div>
                <label className={labelClasses}>Nome Completo</label>
                <div className="relative flex items-center">
                  <UserIcon className="absolute left-4 text-[#9CA3AF]" size={18} />
                  <input 
                    type="text"
                    placeholder="Seu nome completo"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClasses('name')}
                  />
                </div>
                {errors.name && <p className="text-[11px] text-red-500 mt-1 ml-1">{errors.name}</p>}
              </div>

              {/* Email Field */}
              <div>
                <label className={labelClasses}>E-mail</label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-4 text-[#9CA3AF]" size={18} />
                  <input 
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClasses('email')}
                  />
                </div>
                {errors.email && <p className="text-[11px] text-red-500 mt-1 ml-1">{errors.email}</p>}
              </div>

              {/* Phone Field */}
              <div>
                <label className={labelClasses}>Telefone</label>
                <div className="relative flex items-center">
                  <Phone className="absolute left-4 text-[#9CA3AF]" size={18} />
                  <input 
                    type="tel"
                    placeholder="(00) 00000-0000"
                    value={phone}
                    onChange={handlePhoneChange}
                    className={inputClasses('phone')}
                  />
                </div>
                {errors.phone && <p className="text-[11px] text-red-500 mt-1 ml-1">{errors.phone}</p>}
              </div>

              {/* Password Field */}
              <div>
                <label className={labelClasses}>Senha</label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-4 text-[#9CA3AF]" size={18} />
                  <input 
                    type={showPassword ? "text" : "password"}
                    placeholder="Crie uma senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClasses('password')}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-[#9CA3AF] hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className="text-[11px] text-red-500 mt-1 ml-1">{errors.password}</p>}
              </div>

              {/* Confirm Password Field */}
              <div>
                <label className={labelClasses}>Confirmar Senha</label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-4 text-[#9CA3AF]" size={18} />
                  <input 
                    type="password"
                    placeholder="Confirme sua senha"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClasses('confirmPassword')}
                  />
                </div>
                {errors.confirmPassword && <p className="text-[11px] text-red-500 mt-1 ml-1">{errors.confirmPassword}</p>}
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-start gap-3 pt-2">
                <div className="relative flex items-center h-5">
                  <input 
                    type="checkbox"
                    id="terms"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className={`w-5 h-5 rounded border-[1.5px] outline-none transition-all cursor-pointer ${
                      errors.terms ? 'border-red-500' : 'border-[#E2E8F0]'
                    }`}
                  />
                </div>
                <label htmlFor="terms" className="text-[13px] text-[#374151] leading-tight cursor-pointer">
                  Li e aceito os <Link to="/criteria" className="text-[#1A56DB] font-semibold hover:underline">Termos de Uso</Link>
                </label>
              </div>
              {errors.terms && <p className="text-[11px] text-red-500 mt-1 ml-1">{errors.terms}</p>}

              <button 
                type="submit"
                disabled={loading}
                className="w-full h-[56px] bg-[#1A56DB] text-white rounded-[14px] font-bold text-lg shadow-[0_4px_16px_rgba(26,86,219,0.4)] hover:bg-[#0A3EBF] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 mt-4"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Criar Conta"
                )}
              </button>
            </form>
          )}
      </div>
    </div>
  );
};

export default Auth;
