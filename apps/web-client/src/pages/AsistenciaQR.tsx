import React, { useState, useEffect, useMemo } from 'react';
import { CalendarPlus, CheckCircle, Clock, XCircle, Loader2, Save, FileText, ArrowLeft, Search, Filter, Calendar, Edit2, Trash2, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import axios from 'axios';

export default function AsistenciaQR() {
  const token = useAuthStore((state) => state.token);
  
  const [niveles, setNiveles] = useState<any[]>([]);
  const [eventosAbiertos, setEventosAbiertos] = useState<any[]>([]);
  const [vistaActual, setVistaActual] = useState<'lista_eventos' | 'tomar_asistencia'>('lista_eventos');
  const [eventoActivo, setEventoActivo] = useState<any>(null);
  
  const [estudiantesRaw, setEstudiantesRaw] = useState<any[]>([]);
  const [bitacora, setBitacora] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroNivelId, setFiltroNivelId] = useState('');
  
  const [nuevoEventoNombre, setNuevoEventoNombre] = useState('');
  const [nuevoEventoFecha, setNuevoEventoFecha] = useState(new Date().toISOString().split('T')[0]);
  const [nuevoEventoNivel, setNuevoEventoNivel] = useState('separados'); 
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingBitacora, setIsSavingBitacora] = useState(false);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);

  // Estados de edición CRUD
  const [editingEventoId, setEditingEventoId] = useState<string | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editFecha, setEditFecha] = useState('');

  const fetchDatosIniciales = async () => {
    setIsLoading(true);
    try {
      const [resNiveles, resEventos] = await Promise.all([
        axios.get('http://localhost:8000/api/v1/students/niveles', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:8000/api/v1/attendance/eventos?estado_evento=abierto', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setNiveles(Array.isArray(resNiveles.data) ? resNiveles.data : (resNiveles.data.items || []));
      setEventosAbiertos(resEventos.data);
    } catch (error) {
      console.error("Error cargando datos:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDatosIniciales();
  }, [token]);

  const handleCrearEvento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoEventoNombre.trim()) return alert("Ingresa un nombre para el evento");
    setIsCreatingEvent(true);
    try {
      const payload = {
        nombre_evento: nuevoEventoNombre,
        fecha_programada: nuevoEventoFecha,
        tipo: "regular",
        nivel_id: (nuevoEventoNivel === 'global' || nuevoEventoNivel === 'separados') ? null : nuevoEventoNivel,
        crear_separados: nuevoEventoNivel === 'separados'
      };
      await axios.post('http://localhost:8000/api/v1/attendance/eventos', payload, { headers: { Authorization: `Bearer ${token}` } });
      setNuevoEventoNombre('');
      fetchDatosIniciales();
    } catch (error: any) {
      alert(`Error al crear el evento: ${error.response?.data?.detail || 'Revisa tu conexión'}`);
    } finally {
      setIsCreatingEvent(false);
    }
  };

  // Funciones CRUD
  const startEditing = (ev: any) => {
    setEditingEventoId(ev.id_evento);
    setEditNombre(ev.nombre_evento);
    setEditFecha(ev.fecha_programada);
  };

  const handleUpdateEvento = async (id: string) => {
    try {
      await axios.put(`http://localhost:8000/api/v1/attendance/eventos/${id}`, 
        { nombre_evento: editNombre, fecha_programada: editFecha }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditingEventoId(null);
      fetchDatosIniciales();
    } catch (error) {
      alert("Error al actualizar el evento.");
    }
  };

  const handleDeleteEvento = async (id: string) => {
    if (!window.confirm("¿Estás seguro de eliminar este evento? Se borrarán todos los registros de asistencia asociados a él.")) return;
    try {
      await axios.delete(`http://localhost:8000/api/v1/attendance/eventos/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchDatosIniciales();
    } catch (error) {
      alert("Error al eliminar el evento.");
    }
  };

  const entrarAEvento = async (evento: any) => {
    setEventoActivo(evento);
    setVistaActual('tomar_asistencia');
    setSearchTerm('');
    setFiltroNivelId('');
    setIsLoading(true);
    try {
      const res = await axios.get(`http://localhost:8000/api/v1/attendance/eventos/${evento.id_evento}/students`, { headers: { Authorization: `Bearer ${token}` } });
      const estudiantesConDefault = res.data.map((est: any) => ({ ...est, estado_asistencia: est.estado_asistencia || 'presente' }));
      setEstudiantesRaw(estudiantesConDefault);
      setBitacora('');
    } catch (error) {
      alert("Error cargando la lista.");
      setVistaActual('lista_eventos');
    } finally {
      setIsLoading(false);
    }
  };

  const estudiantesFiltrados = useMemo(() => {
    return estudiantesRaw.filter((est) => {
      const matchSearch = searchTerm === '' || `${est.nombres} ${est.apellidos}`.toLowerCase().includes(searchTerm.toLowerCase());
      const matchNivel = filtroNivelId === '' || est.nivel_id === filtroNivelId;
      return matchSearch && matchNivel;
    });
  }, [estudiantesRaw, searchTerm, filtroNivelId]);

  const marcarAsistencia = async (estudianteId: string, estado: 'presente' | 'falta' | 'atraso') => {
    setEstudiantesRaw(prev => prev.map(est => est.id_estudiante === estudianteId ? { ...est, estado_asistencia: estado } : est));
    try {
      await axios.post(`http://localhost:8000/api/v1/attendance/eventos/${eventoActivo.id_evento}/manual`, 
        { estudiante_id: estudianteId, estado: estado }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error) {
      alert("No se pudo guardar la asistencia. Revisa tu conexión.");
      entrarAEvento(eventoActivo); 
    }
  };

  const guardarBitacora = async () => {
    if (!bitacora.trim()) return alert("Escribe algo en la bitácora primero.");
    setIsSavingBitacora(true);
    try {
      await axios.post(`http://localhost:8000/api/v1/attendance/eventos/${eventoActivo.id_evento}/bitacora`, 
        { descripcion_actividad: bitacora }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Bitácora guardada correctamente.");
    } catch (error) {
      alert("Error al guardar la bitácora.");
    } finally {
      setIsSavingBitacora(false);
    }
  };

  if (vistaActual === 'lista_eventos') {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h1 className="text-2xl font-bold text-catepass-navy">Gestión de Eventos y Asistencia</h1>
          <p className="text-sm text-gray-500 mt-1">Crea nuevas sesiones o edita las existentes.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-catepass-gold" /> Programar Nuevo Evento
            </h3>
            <form onSubmit={handleCrearEvento} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Nombre de la Sesión</label>
                <input 
                  type="text" required placeholder="Ej. Misa Dominical, Catequesis..." 
                  value={nuevoEventoNombre} onChange={e => setNuevoEventoNombre(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-catepass-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Fecha</label>
                <input 
                  type="date" required value={nuevoEventoFecha} onChange={e => setNuevoEventoFecha(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-catepass-blue cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Alcance</label>
                <select 
                  value={nuevoEventoNivel} onChange={e => setNuevoEventoNivel(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-catepass-blue cursor-pointer"
                >
                  <option value="separados">Lote Separado (1 Evento por cada nivel activo)</option>
                  <option value="global">Evento Único Global (Misa - Todos mezclados)</option>
                  <optgroup label="Evento Individual por Nivel">
                    {niveles.map(n => (
                      <option key={n.id_nivel} value={n.id_nivel}>{n.nombre_nivel} ({n.paralelo})</option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <button 
                type="submit" disabled={isCreatingEvent}
                className="w-full py-2.5 mt-2 bg-catepass-navy hover:bg-catepass-navy-dark text-white font-semibold rounded-xl flex justify-center items-center gap-2 transition-colors disabled:opacity-70 cursor-pointer"
              >
                {isCreatingEvent ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Crear Evento(s)
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
            <div className="p-4 bg-gray-50 border-b border-gray-200"><h3 className="font-bold text-gray-700">Eventos Abiertos Pendientes</h3></div>
            <div className="overflow-y-auto flex-1 p-4">
              {isLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-catepass-gold" /></div>
              ) : eventosAbiertos.length === 0 ? (
                <div className="text-center py-10 text-gray-500">No hay eventos abiertos. Programa uno nuevo.</div>
              ) : (
                <div className="grid gap-3">
                  {eventosAbiertos.map(ev => (
                    <div key={ev.id_evento} className="flex justify-between items-center p-4 border border-gray-200 rounded-xl hover:bg-blue-50/50 transition-colors">
                      {editingEventoId === ev.id_evento ? (
                        <div className="flex-1 flex items-center gap-2 mr-4">
                          <input type="text" value={editNombre} onChange={e => setEditNombre(e.target.value)} className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-catepass-blue" />
                          <input type="date" value={editFecha} onChange={e => setEditFecha(e.target.value)} className="w-36 px-3 py-1.5 border border-gray-300 rounded-lg text-sm outline-none focus:border-catepass-blue" />
                          <button onClick={() => handleUpdateEvento(ev.id_evento)} className="p-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600"><Save className="w-4 h-4" /></button>
                          <button onClick={() => setEditingEventoId(null)} className="p-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"><X className="w-4 h-4" /></button>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-catepass-navy/10 rounded-lg text-catepass-navy"><Calendar className="w-6 h-6"/></div>
                          <div>
                            <h4 className="font-bold text-gray-900">{ev.nombre_evento}</h4>
                            <div className="flex gap-3 mt-1 text-xs font-semibold">
                              <span className="text-catepass-gold-dark">{ev.fecha_programada}</span>
                              <span className="text-gray-500">•</span>
                              <span className="text-catepass-blue">{ev.niveles ? `${ev.niveles.nombre_nivel} (${ev.niveles.paralelo})` : 'Misa/Global (Todos)'}</span>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {!editingEventoId && (
                        <div className="flex items-center gap-2">
                          <button onClick={() => startEditing(ev)} className="p-2 text-gray-400 hover:text-catepass-blue hover:bg-blue-50 rounded-lg"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteEvento(ev.id_evento)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg mr-2"><Trash2 className="w-4 h-4" /></button>
                          <button onClick={() => entrarAEvento(ev)} className="px-4 py-2 bg-catepass-gold text-catepass-navy-dark font-bold rounded-lg hover:bg-catepass-gold-light transition-colors">
                            Entrar
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- VISTA 2: TOMA DE LISTA (DENTRO DEL EVENTO) ---
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => setVistaActual('lista_eventos')} className="p-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors" title="Volver a eventos">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-catepass-navy">{eventoActivo?.nombre_evento}</h1>
            <p className="text-sm font-semibold text-catepass-gold-dark">{eventoActivo?.fecha_programada} • {eventoActivo?.niveles ? `${eventoActivo.niveles.nombre_nivel} (${eventoActivo.niveles.paralelo})` : 'Evento Global'}</p>
          </div>
        </div>
        <div className="flex flex-col md:flex-row gap-4 pt-2 border-t border-gray-100">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Buscar alumno por nombre o apellido..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:border-catepass-blue outline-none" />
          </div>
          {!eventoActivo?.niveles && (
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select value={filtroNivelId} onChange={(e) => setFiltroNivelId(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-catepass-blue">
                <option value="">Todos los niveles</option>
                {niveles.map(n => <option key={n.id_nivel} value={n.id_nivel}>{n.nombre_nivel} ({n.paralelo})</option>)}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm sticky top-24">
            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><FileText className="w-5 h-5 text-catepass-gold" /> Bitácora</h3>
            <textarea value={bitacora} onChange={(e) => setBitacora(e.target.value)} placeholder="Describe brevemente la actividad o tema de hoy..." className="w-full h-32 p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-catepass-blue resize-none mb-3"></textarea>
            <button onClick={guardarBitacora} disabled={isSavingBitacora} className="w-full py-2.5 bg-catepass-navy hover:bg-catepass-navy-dark text-white font-semibold rounded-xl flex justify-center items-center gap-2 cursor-pointer">
              {isSavingBitacora ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Guardar Bitácora
            </button>
            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
              <p className="text-xs text-blue-800 font-semibold mb-1">Resumen Asistencia</p>
              <div className="text-2xl font-bold text-catepass-navy">{estudiantesFiltrados.length} <span className="text-sm font-normal text-gray-500">listados</span></div>
              <p className="text-xs text-gray-500 mt-2">*Todos los estudiantes inician como 'Presentes' automáticamente.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[700px]">
          <div className="overflow-y-auto flex-1 p-0">
            {isLoading ? (
               <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-catepass-gold" /></div>
            ) : estudiantesFiltrados.length === 0 ? (
               <div className="text-center py-20 text-gray-500">No se encontraron estudiantes con esos filtros.</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-gray-50 shadow-sm z-10">
                  <tr>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Estudiante</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-center w-64">Asistencia (Autoguardado)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {estudiantesFiltrados.map((est) => (
                    <tr key={est.id_estudiante} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-6 py-3">
                        <p className="text-sm font-bold text-gray-800">{est.apellidos}</p>
                        <p className="text-sm text-gray-600">{est.nombres}</p>
                        {!eventoActivo?.niveles && est.niveles && (
                          <span className="inline-block mt-1 text-[10px] font-semibold bg-gray-100 text-gray-500 px-2 py-0.5 rounded">{est.niveles.nombre_nivel}</span>
                        )}
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button onClick={() => marcarAsistencia(est.id_estudiante, 'presente')} className={`p-2 rounded-lg transition-all border flex flex-col items-center justify-center min-w-[70px] ${est.estado_asistencia === 'presente' ? 'bg-green-500 text-white border-green-600 shadow-md scale-105' : 'bg-white text-gray-400 border-gray-200 hover:border-green-500 hover:text-green-500'}`}>
                            <CheckCircle className="w-5 h-5 mb-0.5" /> <span className="text-[10px] font-bold">PRESENTE</span>
                          </button>
                          <button onClick={() => marcarAsistencia(est.id_estudiante, 'atraso')} className={`p-2 rounded-lg transition-all border flex flex-col items-center justify-center min-w-[70px] ${est.estado_asistencia === 'atraso' ? 'bg-amber-400 text-white border-amber-500 shadow-md scale-105' : 'bg-white text-gray-400 border-gray-200 hover:border-amber-400 hover:text-amber-500'}`}>
                            <Clock className="w-5 h-5 mb-0.5" /> <span className="text-[10px] font-bold">ATRASO</span>
                          </button>
                          <button onClick={() => marcarAsistencia(est.id_estudiante, 'falta')} className={`p-2 rounded-lg transition-all border flex flex-col items-center justify-center min-w-[70px] ${est.estado_asistencia === 'falta' ? 'bg-red-500 text-white border-red-600 shadow-md scale-105' : 'bg-white text-gray-400 border-gray-200 hover:border-red-500 hover:text-red-500'}`}>
                            <XCircle className="w-5 h-5 mb-0.5" /> <span className="text-[10px] font-bold">FALTA</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}