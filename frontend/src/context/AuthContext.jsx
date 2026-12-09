import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authApi } from '../api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'dp_token';
const USER_KEY = 'dp_user';

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [ready, setReady] = useState(false);

  const applyAuth = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      if (!token) {
        setReady(true);
        return;
      }

      try {
        const currentUser = await authApi.me();
        if (!cancelled) {
          localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
          setUser(currentUser);
        }
      } catch {
        if (!cancelled) clearAuth();
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    restore();

    return () => {
      cancelled = true;
    };
  }, [token, clearAuth]);

  useEffect(() => {
    const handleUnauthorized = () => clearAuth();
    window.addEventListener('dp:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('dp:unauthorized', handleUnauthorized);
  }, [clearAuth]);

  const signIn = useCallback(
    async (email, password) => {
      const data = await authApi.login(email, password);
      applyAuth(data);
      return data.user;
    },
    [applyAuth],
  );

  const signUp = useCallback(
    async (fullName, email, password) => {
      const data = await authApi.register(fullName, email, password);
      applyAuth(data);
      return data.user;
    },
    [applyAuth],
  );

  const signOut = useCallback(() => clearAuth(), [clearAuth]);

  const value = useMemo(
    () => ({
      user,
      token,
      ready,
      isAuthenticated: Boolean(user),
      signIn,
      signUp,
      signOut,
      hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
    }),
    [user, token, ready, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth должен использоваться внутри AuthProvider');
  return context;
}
