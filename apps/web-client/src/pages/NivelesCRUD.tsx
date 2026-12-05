import React, { useState, useEffect } from 'react';
import { Layers, Loader2, RefreshCw, X, Plus, Edit2, Trash2, CheckCircle, ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import api from '../services/axiosConfig';

export default function NivelesCRUD() {
  const token = useAuthStore((state) => state.token);
  const isAdmin = useAuthStore((state) => state.user?.rol_enum === 'admin');
  
  const [niveles, setNiveles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const initialForm = { nombre_nivel: '', paralelo: 'Único', horario: 'Sábados 14:00 - 16:00 | Misa Domingos 10:00 - 11:00', estado_activo: true };
  const [formData, setFormData] = useState(initialForm);

  const fetchNiveles = async () => {
    setIsLoading(true);
    try {
      // Usamos ?solo_activos=false para poder ver y editar todos los niveles (activos e inactivos)
      const res = await api.get('/students/niveles?solo_activos=false');
      setNiveles(Array.isArray(res.data) ? res.data : (res.data.items || []));
    } catch (error) {
      console.error("Error cargando niveles:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchNiveles(); }, [token]);

  const openCreate = () => { setFormData(initialForm); setFormMode('create'); };
  const openEdit = (nivel: any) => { 
    setFormData({ nombre_nivel: nivel.nombre_nivel, paralelo: nivel.paralelo, horario: nivel.horario, estado_activo: nivel.estado_activo });
    setEditingId(nivel.id_nivel);
    setFormMode('edit'); 
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (formMode === 'create') {
        const payload = {
            nombre_nivel: formData.nombre_nivel,
            paralelo: formData.paralelo,
            horario: formData.horario
        };
        await api.post('/students/niveles', payload);
      } else {
        const payload = {
            nombre_nivel: formData.nombre_nivel,
            paralelo: formData.paralelo,
            horario: formData.horario,
            estado_activo: formData.estado_activo
        };
        await api.put(`/students/niveles/${editingId}`, payload);
      }
      setFormMode(null);
      fetchNiveles();
    } catch (error: any) {
      let errorMessage = 'Revisa tu conexión o el servidor está apagado.';
      
      if (error.response?.data) {
        if (typeof error.response.data.detail === 'string') {
          errorMessage = error.response.data.detail;
        } else if (Array.isArray(error.response.data.detail)) {
          // Error 422 de validación de FastAPI
          errorMessage = error.response.data.detail.map((err: any) => `${err.loc.join('.')}: ${err.msg}`).join('\n');
        } else {
          errorMessage = JSON.stringify(error.response.data);
        }
      }
      alert(`Error guardando nivel:\n${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("¿Dar de baja este nivel? No aparecerá para nuevos estudiantes.")) return;
    try {
      await api.delete(`/students/niveles/${id}`);
      fetchNiveles();
    } catch (error) {
      alert("Error al dar de baja el nivel.");
    }
  };

  if (!isAdmin) {
    return <div className="p-8 text-center text-red-500 font-bold">Acceso Denegado. Solo administradores pueden configurar los cursos.</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-catepass-navy">Gestión de Niveles y Cursos</h1>
          <p className="text-sm text-gray-500 mt-1">Configura las aulas, horarios y paralelos de catequesis.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={fetchNiveles} className="p-2.5 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-100 transition-colors"><RefreshCw className="w-5 h-5" /></button>
          <button onClick={openCreate} className="px-5 py-2.5 bg-catepass-navy hover:bg-catepass-navy-dark text-white font-bold rounded-xl shadow-md flex items-center gap-2 transition-all">
            <Plus className="w-5 h-5" /> Nuevo Nivel
          </button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden min-h-[300px]">
        {isLoading ? (
          <div className="flex justify-center items-center h-[300px]"><Loader2 className="w-10 h-10 text-catepass-gold animate-spin" /></div>
        ) : niveles.length === 0 ? (
          <div className="flex justify-center items-center h-[300px] text-gray-500">No hay niveles registrados.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Nombre del Nivel</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Paralelo</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Horario</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Estado</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {niveles.map((n) => (
                <tr key={n.id_nivel} className={`hover:bg-blue-50/30 transition-colors ${!n.estado_activo ? 'opacity-60 bg-gray-50' : ''}`}>
                  <td className="px-6 py-4 font-bold text-gray-900">{n.nombre_nivel}</td>
                  <td className="px-6 py-4 font-semibold text-catepass-navy">{n.paralelo}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{n.horario}</td>
                  <td className="px-6 py-4">
                    {n.estado_activo ? 
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-100 px-2 py-1 rounded"><CheckCircle className="w-3 h-3"/> ACTIVO</span> : 
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-100 px-2 py-1 rounded"><ShieldAlert className="w-3 h-3"/> INACTIVO</span>
                    }
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openEdit(n)} className="p-2 text-gray-500 hover:text-catepass-gold-dark hover:bg-yellow-50 rounded-lg" title="Editar"><Edit2 className="w-4 h-4" /></button>
                      {n.estado_activo && (
                        <button onClick={() => handleDelete(n.id_nivel)} className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg" title="Dar de baja"><Trash2 className="w-4 h-4" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {formMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg flex flex-col">
            <div className="flex justify-between items-center p-5 border-b border-gray-100">
              <h2 className="text-xl font-bold text-catepass-navy">{formMode === 'create' ? 'Crear Nivel' : 'Editar Nivel'}</h2>
              <button onClick={() => setFormMode(null)} className="p-2 hover:bg-gray-100 rounded-full cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nombre del Nivel *</label>
                <input type="text" required value={formData.nombre_nivel} onChange={e => setFormData({...formData, nombre_nivel: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" placeholder="Ej. Primero de Comunión" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Paralelo *</label>
                <input type="text" required value={formData.paralelo} onChange={e => setFormData({...formData, paralelo: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" placeholder="Ej. Único, A, B..." />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Horario Oficial *</label>
                <input type="text" required value={formData.horario} onChange={e => setFormData({...formData, horario: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" placeholder="Ej. Sábados 14:00 - 16:00" />
              </div>
              
              {formMode === 'edit' && (
                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.estado_activo} onChange={e => setFormData({...formData, estado_activo: e.target.checked})} className="w-4 h-4 text-catepass-blue rounded border-gray-300" />
                    <span className="text-sm font-bold text-gray-700">Nivel Activo (Visible en padrones y menús)</span>
                  </label>
                </div>
              )}
              
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 mt-6">
                <button type="button" onClick={() => setFormMode(null)} className="px-5 py-2 rounded-lg text-gray-600 font-semibold hover:bg-gray-100 cursor-pointer">Cancelar</button>
                <button type="submit" disabled={isSaving} className="px-5 py-2 bg-catepass-navy text-white font-bold rounded-lg hover:bg-catepass-navy-dark flex items-center gap-2 cursor-pointer">
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />} Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}