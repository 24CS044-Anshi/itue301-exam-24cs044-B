import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const KEY = 'medislot_auth';
const EMPTY = { user: null, token: null, role: null };

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || EMPTY;
  } catch {
    return EMPTY;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(load); // { user, token, role }

  const login = useCallback(({ token, user }) => {
    const next = { user, token, role: user.role };
    setAuth(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  }, []);

  const logout = useCallback(() => {
    setAuth(EMPTY);
    localStorage.removeItem(KEY);
  }, []);

  const value = useMemo(() => ({ ...auth, login, logout }), [auth, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
