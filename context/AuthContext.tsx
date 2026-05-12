import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config/apiConfig';

interface AuthContextType {
  user: any | null;
  session: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [session, setSession] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Cargar token guardado al iniciar
  useEffect(() => {
    const loadToken = async () => {
      try {
        const token = await AsyncStorage.getItem('authToken');
        const savedUser = await AsyncStorage.getItem('user');
        if (token && savedUser) {
          setSession(token);
          setUser(JSON.parse(savedUser));
        }
      } catch (error) {
        console.error('Error loading token:', error);
      } finally {
        setLoading(false);
      }
    };
    loadToken();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { data: null, error: { message: data.message || 'Error en login' } };
      }

      // Guardar token y usuario
      await AsyncStorage.setItem('authToken', data.token);
      const userData = data.user; // Información del usuario
      await AsyncStorage.setItem('user', JSON.stringify(userData));

      setSession(data.token);
      setUser(userData);

      return { data, error: null };
    } catch (error: any) {
      console.error('SignIn error:', error);
      return { data: null, error: { message: error.message || 'Error de conexión' } };
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      console.log('Enviando registro:', { email, password, name: fullName });
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, username: fullName, name: fullName }),
      });

      const data = await response.json();
      console.log('Respuesta registro:', data);

      if (!response.ok) {
        return { data: null, error: { message: data.message || 'Error en registro' } };
      }

      return { data, error: null };
    } catch (error: any) {
      console.error('SignUp error:', error);
      return { data: null, error: { message: error.message || 'Error de conexión' } };
    }
  };

  const signOut = async () => {
    try {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('user');
      setSession(null);
      setUser(null);
    } catch (error) {
      console.error('SignOut error:', error);
      console.log('Error al cerrar sesión:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
