import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// Crear una instancia configurada de Axios
const api = axios.create({
  baseURL: 'http://localhost:8000/api/v1',
});

// Interceptor para agregar el token a todas las peticiones
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para detectar errores 401 (Token expirado/inválido)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // El token caducó o es inválido. Cerramos la sesión en Zustand.
      console.warn("Token expirado o sesión inválida. Cerrando sesión...");
      useAuthStore.getState().logout();
      
      // Opcional: Forzar redirección al login limpiando la URL si estás usando React Router DOM
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;