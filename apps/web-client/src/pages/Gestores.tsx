import React, { useState, useEffect, useMemo } from 'react';
import {
  Save,
  Search,
  Filter,
  Loader2,
  RefreshCw,
  X,
  UserPlus,
  Eye,
  Edit2,
  ShieldAlert,
  KeyRound,
  Mail,
  AtSign,
  CheckCircle
} from 'lucide-react';

import { useAuthStore } from '../store/authStore';
import api from '../services/axiosConfig';

export default function Gestores() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  
  const [personal, setPersonal] = useState<any[]>([]);
  const [niveles, setNiveles] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroRol, setFiltroRol] = useState('');

  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  const initialForm = {
    nombres: '', apellidos: '', username: '', correo: '',
    rol_enum: 'catequista', nivel_id: '', fecha_nacimiento: '', numero_telefono: '', observaciones: '',
    metodo_entrega: 'credenciales_manuales', password_temporal: ''
  };
  const [formData, setFormData] = useState(initialForm);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [resUsers, resNiveles] = await Promise.all([
        api.get('/iam/users'),
        api.get('/students/niveles')
      ]);
      setPersonal(Array.isArray(resUsers.data) ? resUsers.data : (resUsers.data.items || []));
      setNiveles(Array.isArray(resNiveles.data) ? resNiveles.data : (resNiveles.data.items || []));
    } catch (error) {
      console.error('Error cargando personal:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const personalFiltrado = useMemo(() => {
    return personal.filter((p) => {
      const matchSearch = searchTerm === '' || `${p.nombres} ${p.apellidos} ${p.username}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchRol = filtroRol === '' || p.rol_enum === filtroRol;
      return matchSearch && matchRol;
    });
  }, [personal, searchTerm, filtroRol]);

  const openCreateModal = () => {
    setFormData(initialForm);
    setFormMode('create');
  };

  // Autocompletar username al escribir el nombre (ej. esteban.paucar)
  const handleNameChange = (campo: 'nombres' | 'apellidos', valor: string) => {
    const newForm = { ...formData, [campo]: valor };
    if (formMode === 'create' && newForm.nombres && newForm.apellidos) {
      const first = newForm.nombres.split(' ')[0].toLowerCase();
      const last = newForm.apellidos.split(' ')[0].toLowerCase();
      newForm.username = `${first}.${last}`.replace(/[^a-z0-9.]/g, '');
    }
    setFormData(newForm);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      const payload: Record<string, any> = {
        nombres: formData.nombres, apellidos: formData.apellidos,
        rol_enum: formData.rol_enum, nivel_id: formData.nivel_id || null,
        fecha_nacimiento: formData.fecha_nacimiento, numero_telefono: formData.numero_telefono,
        observaciones: formData.observaciones
      };

      if (formMode === 'create') {
        payload.username = formData.username;
        payload.metodo_entrega = formData.metodo_entrega;
        payload.correo = formData.correo || null;
        if (formData.metodo_entrega === 'credenciales_manuales') {
          payload.password_temporal = formData.password_temporal;
        }
        await api.post('/iam/users', payload);
      } else {
        // En tu backend actual no veo un endpoint de update_staff (PUT /iam/users/{id}),
        // pero puedes dejarlo preparado o deshabilitar la edición por ahora.
        alert("La edición de personal debe habilitarse en el backend primero.");
        setIsSaving(false);
        return;
      }
      
      setFormMode(null);
      fetchData();
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.detail || 'Revisa tu conexión'}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-catepass-navy">Personal Parroquial (IAM)</h1>
          <p className="text-sm text-gray-500 mt-1">Gestiona accesos y asigna niveles a tus catequistas.</p>
        </div>
        
        <button onClick={openCreateModal} className="px-5 py-2.5 bg-catepass-navy hover:bg-catepass-navy-dark text-white font-bold rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer">
          <UserPlus className="w-5 h-5" /> Registrar Personal
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" placeholder="Buscar por nombres o username..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-catepass-blue"
          />
        </div>
        
        <div className="flex flex-wrap gap-3">
          <select value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)} className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-catepass-blue cursor-pointer">
            <option value="">Todos los Roles</option>
            <option value="admin">Administradores</option>
            <option value="catequista">Catequistas</option>
          </select>
          <button onClick={fetchData} className="p-2.5 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"><RefreshCw className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden min-h-[400px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-[400px]"><Loader2 className="w-10 h-10 text-catepass-gold animate-spin" /></div>
        ) : personalFiltrado.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-center p-8 text-gray-500">No se encontraron usuarios.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Usuario</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Credenciales / Contacto</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Nivel Asignado</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {personalFiltrado.map((p) => (
                  <tr key={p.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-catepass-gold text-catepass-navy-dark flex items-center justify-center font-bold">
                          {p.nombres.charAt(0)}{p.apellidos.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{p.nombres} {p.apellidos}</p>
                          <p className="text-xs font-semibold text-catepass-blue uppercase">{p.rol_enum}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <p className="text-xs font-mono bg-gray-100 px-2 py-1 rounded inline-flex items-center gap-1 text-gray-700">
                           <AtSign className="w-3 h-3"/> {p.username}
                        </p>
                        {p.correo && <p className="text-xs text-gray-500 flex items-center gap-1"><Mail className="w-3 h-3"/> {p.correo}</p>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {p.nivel_id ? (
                        <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-catepass-navy/10 text-catepass-navy border border-catepass-navy/20">
                          {p.nombre_nivel} ({p.paralelo})
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">Sin nivel (Global)</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {p.requiere_cambio_clave ? (
                         <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                           <ShieldAlert className="w-3 h-3"/> Pendiente Clave
                         </span>
                      ) : (
                         <span className="inline-flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded border border-green-200">
                           <CheckCircle className="w-3 h-3"/> Activo
                         </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-5 border-b border-gray-100">
              <h2 className="text-xl font-bold text-catepass-navy">Aprovisionar Personal</h2>
              <button onClick={() => setFormMode(null)} className="p-2 hover:bg-gray-100 rounded-full cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nombres *</label>
                  <input type="text" required value={formData.nombres} onChange={e => handleNameChange('nombres', e.target.value)} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Apellidos *</label>
                  <input type="text" required value={formData.apellidos} onChange={e => handleNameChange('apellidos', e.target.value)} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl space-y-4">
                <h3 className="font-bold text-catepass-navy text-sm flex items-center gap-2"><KeyRound className="w-4 h-4"/> Accesos al Sistema</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Username Único *</label>
                    <input type="text" required disabled={formMode !== 'create'} value={formData.username} onChange={e => setFormData({...formData, username: e.target.value.toLowerCase()})} className="w-full p-2.5 border rounded-lg text-sm font-mono" placeholder="ej. juan.perez" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Rol *</label>
                    <select value={formData.rol_enum} onChange={e => setFormData({...formData, rol_enum: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-white cursor-pointer">
                      <option value="catequista">Catequista</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>
                </div>

                {formMode === 'create' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Método de Entrega</label>
                      <select value={formData.metodo_entrega} onChange={e => setFormData({...formData, metodo_entrega: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-white border-blue-200 cursor-pointer">
                        <option value="credenciales_manuales">Generar Contraseña Temporal Manualmente</option>
                        <option value="invitacion_correo">Enviar Invitación a Correo Real</option>
                      </select>
                    </div>
                    
                    {formData.metodo_entrega === 'credenciales_manuales' ? (
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Contraseña Temporal (Min. 6) *</label>
                        <input type="text" required minLength={6} value={formData.password_temporal} onChange={e => setFormData({...formData, password_temporal: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" placeholder="Ej. catequesis2026" />
                        <p className="text-xs text-gray-500 mt-1">El sistema obligará a cambiarla al iniciar sesión.</p>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Correo Electrónico Real *</label>
                        <input type="email" required value={formData.correo} onChange={e => setFormData({...formData, correo: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" placeholder="correo@gmail.com" />
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nivel Asignado</label>
                  <select value={formData.nivel_id} onChange={e => setFormData({...formData, nivel_id: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-white cursor-pointer">
                    <option value="">(Ninguno / Global)</option>
                    {niveles.map(n => <option key={n.id_nivel} value={n.id_nivel}>{n.nombre_nivel} ({n.paralelo})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Teléfono</label>
                  <input type="tel" value={formData.numero_telefono} onChange={e => setFormData({...formData, numero_telefono: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Fecha de Nacimiento *</label>
                  <input type="date" required value={formData.fecha_nacimiento} onChange={e => setFormData({...formData, fecha_nacimiento: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm cursor-pointer" />
                </div>
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setFormMode(null)} className="px-5 py-2 rounded-lg text-gray-600 font-semibold hover:bg-gray-100 cursor-pointer">Cancelar</button>
                <button type="submit" disabled={isSaving} className="px-5 py-2 bg-catepass-navy text-white font-bold rounded-lg hover:bg-catepass-navy-dark flex items-center gap-2 cursor-pointer">
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Aprovisionar Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}