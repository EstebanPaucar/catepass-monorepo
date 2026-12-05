import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  QrCode,
  FileSpreadsheet,
  LogOut,
  Menu,
  X,
  CalendarClock,
  UserCog,
  Layers,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import logo from '../assets/logo.png';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
  { label: 'Resumen', path: '/', icon: LayoutDashboard, ready: true },
  { label: 'Padrón y Paralelos', path: '/padron', icon: Users, ready: true },
  { label: 'Asistencia y QR', path: '/asistencia', icon: QrCode, ready: true },
  { label: 'Gestión de Personal', path: '/gestores', icon: UserCog, ready: true },
  { label: 'Reportes y Excel', path: '/reportes', icon: FileSpreadsheet, ready: false },
  { label: 'Cursos y Niveles', path: '/niveles', icon: Layers, ready: true },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Overlay móvil */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-catepass-navy-dark/60 backdrop-blur-sm z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-30 w-72 bg-gradient-to-b from-catepass-navy to-catepass-navy-dark text-white flex flex-col justify-between border-r-4 border-catepass-gold transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="overflow-y-auto">
          {/* Cabecera institucional con logo */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-14 h-14 shrink-0 rounded-full bg-white p-0.5 ring-2 ring-catepass-gold shadow-lg overflow-hidden">
                <img
                  src={logo}
                  alt="Logo CatePass"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-bold leading-tight tracking-wide">
                  CatePass
                </h1>
                <p className="text-xs text-blue-200 truncate">
                  San Juan Bautista
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-blue-200 hover:text-white"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Horario oficial */}
          <div className="mx-4 mt-5 p-4 rounded-xl bg-white/5 border border-catepass-gold/30 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-catepass-gold-light">
              <CalendarClock className="w-4 h-4 shrink-0" />
              <span>Horario Oficial</span>
            </div>
            <p className="text-blue-100">Sábados: 14:00 – 16:00</p>
            <p className="text-blue-100">Misas domingos: 10:00 – 11:00</p>
          </div>

          {/* Navegación */}
          <p className="px-6 mt-6 mb-2 text-[11px] uppercase tracking-widest font-semibold text-blue-300/70">
            Menú
          </p>
          <nav className="px-4 pb-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    if (item.ready) {
                      navigate(item.path);
                      setSidebarOpen(false);
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    item.ready ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-catepass-gold to-catepass-gold-light text-catepass-navy-dark font-semibold shadow-md shadow-black/20'
                      : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {!item.ready && (
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-blue-200">
                      Pronto
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Usuario y cierre de sesión */}
        <div className="p-4 border-t border-white/10 bg-black/10">
          <div className="mb-3 px-1 flex items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-full bg-catepass-gold text-catepass-navy-dark font-bold flex items-center justify-center">
              {user?.nombres?.charAt(0) ?? 'A'}
              {user?.apellidos?.charAt(0) ?? ''}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {user?.nombres} {user?.apellidos}
              </p>
              <p className="text-xs text-blue-200 truncate">
                @{user?.username} · {user?.rol_enum}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-white/20 hover:bg-red-500/90 hover:border-red-500 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Contenido principal */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white/90 backdrop-blur border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-catepass-navy hover:bg-gray-100"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-catepass-navy">
                Panel de Control
              </h2>
              <p className="text-xs text-gray-500">
                Backend conectado en puerto 8000 · Supabase Cloud
              </p>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-catepass-blue/10 text-catepass-blue border border-catepass-blue/20">
            6 Niveles · Paralelos Único / A / B
          </span>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}