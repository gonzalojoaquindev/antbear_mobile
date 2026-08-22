import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config/apiConfig';
import { BenefitedRepository } from '../repositories/BenefitedRepository';

interface AuthContextType {
  user: any | null;
  session: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signUp: (email: string, password: string, fullName: string, countryId: string) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<void>;
  updateUser: (user: any) => Promise<void>;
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

  const signUp = async (email: string, password: string, fullName: string, countryId: string) => {
    try {
      console.log('Enviando registro:', { email, password, name: fullName, country_id: countryId });
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, username: fullName, name: fullName, country_id: countryId }),
      });

      const data = await response.json();
      console.log('Respuesta registro:', data);

      if (!response.ok) {
        return { data: null, error: { message: data.message || 'Error en registro' } };
      }

      try {
        console.log('Creando beneficiado por defecto para el usuario:', data.user?.id);
        await BenefitedRepository.create({
          user_id: data.user?.id,
          name: fullName,
          type: 'self',
        });
      } catch (benefitedError) {
        console.error('Error creando beneficiado por defecto:', benefitedError);
      }

      // El registro no entrega token; iniciamos sesión con las mismas
      // credenciales para dejar user/session/authToken realmente seteados.
      return await signIn(email, password);
    } catch (error: any) {
      console.error('SignUp error:', error);
      return { data: null, error: { message: error.message || 'Error de conexión' } };
    }
  };

  // Actualiza el usuario en memoria y en almacenamiento local tras editar el
  // perfil, para que no quede desincronizado hasta el próximo login.
  const updateUser = async (nextUser: any) => {
    await AsyncStorage.setItem('user', JSON.stringify(nextUser));
    setUser(nextUser);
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
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
