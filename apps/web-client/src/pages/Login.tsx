import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/axiosConfig';
import { LogIn, KeyRound, User, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import logo from '../assets/logo.png';

const loginSchema = z.object({
  identificador: z.string().min(3, 'El usuario o correo es muy corto'),
  password: z.string().min(6, 'La contraseña es requerida'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const setAuth = useAuthStore((state) => state.setAuth);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setErrorMsg('');
    try {
      // Usamos la instancia 'api'. El baseURL ya es 'http://localhost:8000/api/v1'
      const res = await api.post('/iam/login', data);
      setAuth(res.data.access_token, res.data.user);
      window.location.href = '/';
    } catch (error: any) {
      setErrorMsg(
        error.response?.data?.detail || 'Error de conexión con el servidor.'
      );
    }
  };

  const inputClass =
    'w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 ' +
    'focus:bg-white focus:ring-2 focus:ring-catepass-sky/40 focus:border-catepass-blue outline-none transition-all';

  return (
    <div className="min-h-screen flex">
      {/* Panel izquierdo: identidad (solo escritorio) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-catepass-navy via-catepass-navy to-catepass-navy-dark items-center justify-center p-12">
        {/* Círculos decorativos */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full border-[28px] border-catepass-gold/10" />
        <div className="absolute -bottom-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-catepass-blue/20 blur-3xl" />
        <div className="absolute bottom-20 left-10 w-40 h-40 rounded-full border-4 border-catepass-gold/20" />

        <div className="relative text-center max-w-md">
          <div className="mx-auto w-64 h-64 rounded-full bg-white p-2 ring-8 ring-catepass-gold/80 shadow-2xl overflow-hidden">
            <img src={logo} alt="Logo CatePass" className="w-full h-full object-contain" />
          </div>
          <h1 className="mt-10 text-4xl font-bold text-white tracking-wide">CatePass</h1>
          <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-catepass-gold" />
          <p className="mt-4 text-lg text-blue-100">San Juan Bautista</p>
          <p className="mt-2 text-sm text-blue-200/70">
            Sistema de gestión de catequesis
          </p>
        </div>
      </div>

      {/* Panel derecho: formulario */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-gray-50 px-6 py-10">
        <div className="w-full max-w-md">
          {/* Logo en móvil */}
          <div className="lg:hidden text-center mb-8">
            <div className="mx-auto w-28 h-28 rounded-full bg-white p-1 ring-4 ring-catepass-gold shadow-lg overflow-hidden">
              <img src={logo} alt="Logo CatePass" className="w-full h-full object-contain" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-catepass-navy">CatePass</h1>
            <p className="text-sm text-gray-500">San Juan Bautista</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl shadow-catepass-navy/10 border border-gray-100 p-8 sm:p-10">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-catepass-navy">Acceso Administrativo</h2>
              <p className="text-sm text-gray-500 mt-1">
                Ingresa tus credenciales para continuar
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 flex items-start gap-2 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Usuario o Correo
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    autoComplete="username"
                    {...register('identificador')}
                    className={inputClass}
                    placeholder="admin.cero"
                  />
                </div>
                {errors.identificador && (
                  <p className="mt-1.5 text-sm text-red-600">{errors.identificador.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    {...register('password')}
                    className={`${inputClass} pr-12`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-catepass-navy transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-sm text-red-600">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-catepass-gold to-catepass-gold-dark hover:from-catepass-gold-dark hover:to-catepass-gold-dark text-catepass-navy-dark font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-catepass-gold/30 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  'Autenticando...'
                ) : (
                  <>
                    <LogIn className="w-5 h-5" />
                    Ingresar al Sistema
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            © {new Date().getFullYear()} CatePass · Parroquia San Juan Bautista
          </p>
        </div>
      </div>
    </div>
  );
}