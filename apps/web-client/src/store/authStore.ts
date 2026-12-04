import { create } from 'zustand';

interface UserProfile {
  id: string;
  username: string;
  nombres: string;
  apellidos: string;
  rol_enum: string;
  requiere_cambio_clave: boolean;
}

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  setAuth: (token: string, user: UserProfile) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('catepass_token'),
  user: JSON.parse(localStorage.getItem('catepass_user') || 'null'),
  
  setAuth: (token, user) => {
    localStorage.setItem('catepass_token', token);
    localStorage.setItem('catepass_user', JSON.stringify(user));
    set({ token, user });
  },
  
  logout: () => {
    localStorage.removeItem('catepass_token');
    localStorage.removeItem('catepass_user');
    set({ token: null, user: null });
  },
}));