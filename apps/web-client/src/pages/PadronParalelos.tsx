import { Save } from "lucide-react";
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { UploadCloud, Search, Filter, FileText, Loader2, RefreshCw, X, UserPlus, Eye, Edit2, Trash2, QrCode } from 'lucide-react';
import QRCode from 'react-qr-code';
import { useAuthStore } from '../store/authStore';
import axios from 'axios';
import logo from '../assets/logo.png';

export default function PadronParalelos() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.rol_enum === 'admin';
  
  const [padron, setPadron] = useState<any[]>([]);
  const [nivelesDb, setNivelesDb] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNivelId, setSelectedNivelId] = useState('');

  const [qrStudent, setQrStudent] = useState<any>(null);
  const [profileStudent, setProfileStudent] = useState<any>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialForm = {
    nombres: '', apellidos: '', nivel_id: '', fecha_nacimiento: '', edad_registrada: '',
    nombre_representante: '', numero_representante: '',
    pase_nivel: 'no_requiere', fe_bautizo: 'faltante', observaciones: ''
  };
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [resPadron, resNiveles] = await Promise.all([
        axios.get('http://localhost:8000/api/v1/students/', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:8000/api/v1/students/niveles', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setPadron(Array.isArray(resPadron.data) ? resPadron.data : (resPadron.data.items || []));
      setNivelesDb(Array.isArray(resNiveles.data) ? resNiveles.data : (resNiveles.data.items || []));
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const padronFiltrado = useMemo(() => {
    return padron.filter((est) => {
      // Filtrar siempre los inactivos
      if (est.estado_activo === false) return false;
      
      const matchSearch = searchTerm === '' || `${est.nombres} ${est.apellidos}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchNivel = selectedNivelId === '' || est.nivel_id === selectedNivelId;
      return matchSearch && matchNivel;
    });
  }, [padron, searchTerm, selectedNivelId]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.append('file', file);
    setIsUploading(true);
    try {
      await axios.post('http://localhost:8000/api/v1/students/upload-excel', data, { headers: { Authorization: `Bearer ${token}` } });
      alert('Padrón importado correctamente');
      fetchData();
    } catch (error: any) {
      alert(`Error al importar el Excel:\n${error.response?.data?.detail || error.message}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const downloadQRPdf = async () => {
    if (!selectedNivelId) return;
    setIsDownloading(true);
    try {
      const res = await axios.get(`http://localhost:8000/api/v1/students/niveles/${selectedNivelId}/qr-pdf`, {
        headers: { Authorization: `Bearer ${token}` }, responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      const nivelObj = nivelesDb.find(n => n.id_nivel === selectedNivelId);
      link.setAttribute('download', nivelObj ? `QRs_${nivelObj.nombre_nivel}_${nivelObj.paralelo}.pdf` : `QRs.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      alert('Error al generar el PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  const openCreateModal = () => {
    setFormData(initialForm);
    setFormMode('create');
  };

  const openEditModal = (est: any) => {
    setFormData({
      nombres: est.nombres || '', apellidos: est.apellidos || '', nivel_id: est.nivel_id || '',
      fecha_nacimiento: est.fecha_nacimiento || '', edad_registrada: est.edad_registrada || '',
      nombre_representante: est.nombre_representante || '', numero_representante: est.numero_representante || '',
      pase_nivel: est.pase_nivel || 'no_requiere', fe_bautizo: est.fe_bautizo || 'faltante',
      observaciones: est.observaciones || ''
    });
    setEditingId(est.id_estudiante);
    setFormMode('edit');
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    let calculatedAge = '';
    if (newDate) {
      const birthDate = new Date(newDate);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      calculatedAge = age.toString();
    }
    setFormData({ ...formData, fecha_nacimiento: newDate, edad_registrada: calculatedAge });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: Record<string, any> = {
        nombres: formData.nombres, apellidos: formData.apellidos, nivel_id: formData.nivel_id,
        nombre_representante: formData.nombre_representante, numero_representante: formData.numero_representante,
        pase_nivel: formData.pase_nivel, fe_bautizo: formData.fe_bautizo, observaciones: formData.observaciones
      };

      if (formData.fecha_nacimiento && formData.fecha_nacimiento.trim() !== '') {
        payload.fecha_nacimiento = formData.fecha_nacimiento;
        if (formData.edad_registrada) {
             payload.edad_registrada = parseInt(formData.edad_registrada);
        }
      }

      if (formMode === 'create') {
        await axios.post('http://localhost:8000/api/v1/students/', payload, { headers: { Authorization: `Bearer ${token}` } });
      } else {
        await axios.put(`http://localhost:8000/api/v1/students/${editingId}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      }
      setFormMode(null);
      fetchData();
    } catch (error: any) {
      alert(`Error guardando: ${error.response?.data?.detail || 'Revisa tu conexión'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Está seguro de dar de baja a este estudiante? Se ocultará del padrón pero mantendrá su historial de asistencia.")) {
      try {
        await axios.delete(`http://localhost:8000/api/v1/students/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        fetchData();
      } catch (error) {
        alert("Error al dar de baja.");
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 relative">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-catepass-navy">Padrón Oficial de Estudiantes</h1>
          <p className="text-sm text-gray-500 mt-1">Gestiona los perfiles y el material QR de la catequesis.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <>
              <input type="file" accept=".xlsx, .csv" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
              <button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="px-4 py-2 bg-white border-2 border-catepass-gold text-catepass-navy-dark font-bold rounded-xl hover:bg-catepass-gold/10 transition-colors flex items-center gap-2 cursor-pointer">
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                Importar Excel
              </button>
              <button onClick={openCreateModal} className="px-5 py-2.5 bg-gradient-to-r from-catepass-gold to-catepass-gold-dark text-catepass-navy-dark font-bold rounded-xl shadow-md flex items-center gap-2 hover:shadow-lg transition-all cursor-pointer">
                <UserPlus className="w-5 h-5" /> Nuevo Estudiante
              </button>
            </>
          )}
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" placeholder="Buscar por nombres o apellidos..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-catepass-blue"
          />
        </div>
        
        <div className="flex flex-wrap gap-3">
          <select value={selectedNivelId} onChange={(e) => setSelectedNivelId(e.target.value)} className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-catepass-blue min-w-[180px]">
            <option value="">Todos los Niveles</option>
            {nivelesDb.map(nivel => <option key={nivel.id_nivel} value={nivel.id_nivel}>{nivel.nombre_nivel} ({nivel.paralelo})</option>)}
          </select>
          
          {selectedNivelId && (
            <button onClick={downloadQRPdf} disabled={isDownloading} className="px-4 py-2.5 bg-catepass-navy text-white font-semibold rounded-xl flex items-center gap-2 hover:bg-catepass-navy-dark disabled:opacity-70 cursor-pointer">
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} QRs
            </button>
          )}

          <button onClick={fetchData} className="p-2.5 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"><RefreshCw className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden min-h-[400px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-[400px]"><Loader2 className="w-10 h-10 text-catepass-gold animate-spin" /></div>
        ) : padronFiltrado.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-center p-8 text-gray-500">
            No hay estudiantes que coincidan con los filtros.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Estudiante</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase">Nivel</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase text-center">QR</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {padronFiltrado.map((est) => (
                  <tr key={est.id_estudiante} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-gray-900">{est.apellidos}</p>
                      <p className="text-sm text-gray-600">{est.nombres}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-catepass-navy/10 text-catepass-navy border border-catepass-navy/20">
                        {est.niveles?.nombre_nivel} ({est.niveles?.paralelo})
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button onClick={() => setQrStudent(est)} className="p-2 text-catepass-blue bg-blue-50 rounded-lg hover:bg-catepass-blue hover:text-white transition-colors cursor-pointer" title="Ver QR de Asistencia">
                        <QrCode className="w-5 h-5 mx-auto" />
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setProfileStudent(est)} className="p-2 text-gray-500 hover:text-catepass-navy hover:bg-gray-100 rounded-lg cursor-pointer" title="Ver Perfil">
                          <Eye className="w-4 h-4" />
                        </button>
                        
                        {isAdmin && (
                          <>
                            <button onClick={() => openEditModal(est)} className="p-2 text-gray-500 hover:text-catepass-gold-dark hover:bg-yellow-50 rounded-lg cursor-pointer" title="Editar">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(est.id_estudiante)} className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg cursor-pointer" title="Dar de baja">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Formulario Crear/Editar */}
      {formMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-5 border-b border-gray-100">
              <h2 className="text-xl font-bold text-catepass-navy">{formMode === 'create' ? 'Inscribir Estudiante' : 'Editar Datos'}</h2>
              <button onClick={() => setFormMode(null)} className="p-2 hover:bg-gray-100 rounded-full cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nombres *</label>
                  <input type="text" required value={formData.nombres} onChange={e => setFormData({...formData, nombres: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Apellidos *</label>
                  <input type="text" required value={formData.apellidos} onChange={e => setFormData({...formData, apellidos: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nivel *</label>
                  <select required value={formData.nivel_id} onChange={e => setFormData({...formData, nivel_id: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-white cursor-pointer">
                    <option value="">Seleccione un nivel...</option>
                    {nivelesDb.map(n => <option key={n.id_nivel} value={n.id_nivel}>{n.nombre_nivel} ({n.paralelo})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Fecha Nacimiento</label>
                  <input type="date" value={formData.fecha_nacimiento} onChange={handleDateChange} className="w-full p-2.5 border rounded-lg text-sm cursor-pointer" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Edad Calculada (Años)</label>
                  <input type="text" value={formData.edad_registrada} readOnly className="w-full p-2.5 border rounded-lg text-sm bg-gray-100 text-gray-600 cursor-not-allowed" placeholder="Se calcula auto..." />
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl space-y-4">
                <h3 className="font-bold text-gray-700 text-sm">Datos del Representante</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nombre Completo *</label>
                    <input type="text" required value={formData.nombre_representante} onChange={e => setFormData({...formData, nombre_representante: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Teléfono (WhatsApp) *</label>
                    <input type="tel" required value={formData.numero_representante} onChange={e => setFormData({...formData, numero_representante: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Fe de Bautizo</label>
                  <select value={formData.fe_bautizo} onChange={e => setFormData({...formData, fe_bautizo: e.target.value as any})} className="w-full p-2.5 border rounded-lg text-sm bg-white cursor-pointer">
                    <option value="faltante">Faltante</option>
                    <option value="entregado">Entregado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pase de Nivel</label>
                  <select value={formData.pase_nivel} onChange={e => setFormData({...formData, pase_nivel: e.target.value as any})} className="w-full p-2.5 border rounded-lg text-sm bg-white cursor-pointer">
                    <option value="no_requiere">No Requiere</option>
                    <option value="faltante">Faltante</option>
                    <option value="entregado">Entregado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Observaciones</label>
                <textarea rows={2} value={formData.observaciones} onChange={e => setFormData({...formData, observaciones: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm resize-none" placeholder="Alergias, notas médicas, etc..."></textarea>
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setFormMode(null)} className="px-5 py-2 rounded-lg text-gray-600 font-semibold hover:bg-gray-100 cursor-pointer">Cancelar</button>
                <button type="submit" disabled={isSaving} className="px-5 py-2 bg-catepass-navy text-white font-bold rounded-lg hover:bg-catepass-navy-dark flex items-center gap-2 cursor-pointer">
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Perfil Detallado */}
      {profileStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative">
            <div className="bg-catepass-navy p-6 pb-8 text-white relative">
              <button onClick={() => setProfileStudent(null)} className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full cursor-pointer"><X className="w-4 h-4" /></button>
              <h2 className="text-xl font-bold">{profileStudent.nombres}</h2>
              <h2 className="text-2xl font-black text-catepass-gold">{profileStudent.apellidos}</h2>
              <span className="inline-block mt-3 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold mr-2">{profileStudent.niveles?.nombre_nivel} ({profileStudent.niveles?.paralelo})</span>
              {profileStudent.edad_registrada && <span className="inline-block mt-3 px-3 py-1 bg-catepass-blue/20 text-blue-200 rounded-full text-xs font-semibold">{profileStudent.edad_registrada} años</span>}
            </div>
            
            <div className="p-6 space-y-4 -mt-4 bg-white rounded-t-2xl relative">
              <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-4">
                <div><p className="text-xs text-gray-400 font-bold uppercase">Representante</p><p className="text-sm font-semibold">{profileStudent.nombre_representante}</p></div>
                <div><p className="text-xs text-gray-400 font-bold uppercase">WhatsApp</p><p className="text-sm font-semibold">{profileStudent.numero_representante}</p></div>
              </div>
              <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-4">
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase">Fe de Bautizo</p>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${profileStudent.fe_bautizo === 'entregado' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{profileStudent.fe_bautizo?.toUpperCase()}</span>
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase">Pase de Nivel</p>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${profileStudent.pase_nivel === 'entregado' ? 'bg-green-100 text-green-700' : profileStudent.pase_nivel === 'no_requiere' ? 'bg-gray-100 text-gray-600' : 'bg-red-100 text-red-700'}`}>{profileStudent.pase_nivel?.toUpperCase()}</span>
                </div>
              </div>
              {profileStudent.observaciones && (
                <div><p className="text-xs text-gray-400 font-bold uppercase">Observaciones</p><p className="text-sm text-gray-700 bg-yellow-50 p-2 rounded-lg border border-yellow-200">{profileStudent.observaciones}</p></div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Credencial QR Individual */}
      {qrStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-catepass-navy-dark/80 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden relative">
            <button onClick={() => setQrStudent(null)} className="absolute top-4 right-4 text-white hover:text-catepass-gold bg-black/20 hover:bg-black/40 rounded-full p-2 z-10 cursor-pointer"><X className="w-5 h-5" /></button>
            <div className="bg-gradient-to-b from-catepass-navy to-catepass-navy-dark p-6 pt-8 text-center">
              <div className="w-16 h-16 bg-white rounded-full mx-auto mb-3 p-1.5 shadow-lg"><img src={logo} alt="Logo" className="w-full h-full object-contain" /></div>
              <h3 className="text-xl font-bold text-white leading-tight">{qrStudent.nombres}<br/>{qrStudent.apellidos}</h3>
              <p className="text-catepass-gold mt-1 text-sm font-semibold">{qrStudent.niveles?.nombre_nivel}</p>
            </div>
            <div className="p-8 flex flex-col items-center bg-gray-50">
              <div className="p-4 bg-white border-4 border-catepass-gold rounded-2xl shadow-sm">
                <QRCode value={qrStudent.id_estudiante} size={160} level="H" fgColor="#0A3875" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}