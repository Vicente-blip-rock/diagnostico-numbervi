import { createContext, useContext, useState, useEffect } from 'react';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('nv_token');
    const nombre = localStorage.getItem('nv_nombre');
    const email = localStorage.getItem('nv_email');
    if (token) setUser({ token, nombre, email });
    setLoading(false);
  }, []);

  function login(token, nombre, email) {
    localStorage.setItem('nv_token', token);
    localStorage.setItem('nv_nombre', nombre);
    localStorage.setItem('nv_email', email);
    setUser({ token, nombre, email });
  }

  function logout() {
    localStorage.removeItem('nv_token');
    localStorage.removeItem('nv_nombre');
    localStorage.removeItem('nv_email');
    setUser(null);
  }

  return <AuthCtx.Provider value={{ user, login, logout, loading }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
