import React from 'react';
import {
  Layers,
  Users,
  QrCode,
  CheckCircle2,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);

  const stats = [
    {
      title: 'Niveles Oficiales',
      value: '6',
      subtitle: 'Catequesis parroquial activa',
      icon: Layers,
      accent: 'text-catepass-navy bg-catepass-navy/10',
      bar: 'bg-catepass-navy',
    },
    {
      title: 'Paralelos Soportados',
      value: 'Único · A · B',
      subtitle: 'Organización nativa por grupo',
      icon: Users,
      accent: 'text-catepass-blue bg-catepass-blue/10',
      bar: 'bg-catepass-blue',
    },
    {
      title: 'Credenciales y Asistencia',
      value: 'QR + PDF/Excel',
      subtitle: 'Listos para conectar endpoints',
      icon: QrCode,
      accent: 'text-amber-700 bg-catepass-gold/20',
      bar: 'bg-catepass-gold',
    },
  ];

  const milestones = [
    {
      phase: 'Fases 0, 1 y 2',
      title: 'Monorepo, Supabase Cloud y Monolito FastAPI',
      status: 'Completado',
      done: true,
    },
    {
      phase: 'Fase 3 (Actual)',
      title: 'Login, Layout Administrativo y Vista de Resumen',
      status: 'En progreso',
      done: true,
    },
    {
      phase: 'Siguiente bloque',
      title: 'Carga de Padrón Excel, Gestión de Paralelos y QR',
      status: 'Pendiente',
      done: false,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Banner de bienvenida */}
      <div className="relative overflow-hidden bg-gradient-to-br from-catepass-navy to-catepass-navy-dark rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5 shadow-lg shadow-catepass-navy/20">
        <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full border-[22px] border-catepass-gold/10" />
        <div className="absolute -bottom-20 right-40 w-48 h-48 rounded-full bg-catepass-sky/10 blur-2xl" />

        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-widest text-catepass-gold-light">
            Parroquia San Juan Bautista
          </p>
          <h3 className="text-2xl md:text-3xl font-bold text-white mt-1">
            Hola, {user?.nombres || 'Administrador'}
          </h3>
          <div className="mt-3 h-1 w-14 rounded-full bg-catepass-gold" />
          <p className="text-sm text-blue-100 mt-3 max-w-xl">
            Sesión verificada con JWT. Desde aquí coordinarás el padrón, los
            paralelos y el control de asistencia.
          </p>
        </div>

        <button
          type="button"
          className="relative inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-catepass-gold to-catepass-gold-dark hover:from-catepass-gold-light hover:to-catepass-gold text-catepass-navy-dark text-sm font-bold shadow-lg shadow-black/20 transition-all shrink-0 cursor-pointer"
        >
          <span>Cargar Padrón (Próximo paso)</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Tarjetas de métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="relative overflow-hidden bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className={`absolute left-0 top-0 h-full w-1 ${item.bar}`} />
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-600">
                  {item.title}
                </span>
                <div className={`p-2 rounded-xl ${item.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-bold text-catepass-navy">
                {item.value}
              </p>
              <p className="text-xs text-gray-500 mt-1">{item.subtitle}</p>
            </div>
          );
        })}
      </div>

      {/* Estado de avance y horarios */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h4 className="text-base font-bold text-catepass-navy mb-4">
            Estado del Proyecto
          </h4>
          <div className="space-y-3">
            {milestones.map((m) => (
              <div
                key={m.phase}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-100"
              >
                <div className="flex items-start gap-3">
                  {m.done ? (
                    <CheckCircle2 className="w-5 h-5 text-catepass-blue mt-0.5 shrink-0" />
                  ) : (
                    <Clock className="w-5 h-5 text-catepass-gold-dark mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      {m.phase}
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {m.title}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                    m.done
                      ? 'bg-catepass-blue/10 text-catepass-blue'
                      : 'bg-catepass-gold/20 text-amber-700'
                  }`}
                >
                  {m.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h4 className="text-base font-bold text-catepass-navy mb-1">
            Franjas Parroquiales
          </h4>
          <p className="text-xs text-gray-500 mb-4">
            Configuración unificada en Supabase Cloud.
          </p>
          <div className="space-y-3 text-sm">
            <div className="p-3.5 rounded-xl border border-catepass-blue/25 bg-catepass-blue/5">
              <p className="font-semibold text-catepass-blue">
                Formación Sabatina
              </p>
              <p className="text-gray-700">Sábados · 14:00 – 16:00</p>
            </div>
            <div className="p-3.5 rounded-xl border border-catepass-gold/40 bg-catepass-gold/10">
              <p className="font-semibold text-amber-700">
                Celebración Dominical
              </p>
              <p className="text-gray-700">Misas domingos · 10:00 – 11:00</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}