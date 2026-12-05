import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import AdminLayout from './layouts/AdminLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import PadronParalelos from './pages/PadronParalelos';
import AsistenciaQR from './pages/AsistenciaQR';
import Gestores from './pages/Gestores';
import NivelesCRUD from './pages/NivelesCRUD';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = useAuthStore((state) => state.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export default function App() {
  const token = useAuthStore((state) => state.token);

  return (
    <BrowserRouter>
      <Routes>
        {/* Ruta pública */}
        <Route
          path="/login"
          element={token ? <Navigate to="/" replace /> : <Login />}
        />

        {/* Ruta principal: Dashboard (Resumen) */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <Dashboard />
              </AdminLayout>
            </ProtectedRoute>
          }
        />

        {/* Ruta del módulo de Padrón */}
        <Route
          path="/padron"
          element={
            <ProtectedRoute>
               <AdminLayout>
                 <PadronParalelos />
               </AdminLayout>
             </ProtectedRoute>
          }
        />
        
        {/* Ruta del módulo de Asistencia */}
        <Route
          path="/asistencia"
          element={
            <ProtectedRoute>
               <AdminLayout>
                 <AsistenciaQR />
               </AdminLayout>
             </ProtectedRoute>
          }
        />
        <Route
          path="/gestores"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <Gestores />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/niveles"
          element={
            <ProtectedRoute>
               <AdminLayout>
                 <NivelesCRUD />
               </AdminLayout>
             </ProtectedRoute>
          }
        />




        {/* Ruta de captura: Si no encuentra la URL, redirige al inicio o al login */}
        <Route path="*" element={<Navigate to={token ? '/' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  );
}