import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { AuthSession, User } from '../types/index.ts';
import {
  apiRequest,
  getStoredToken,
  setStoredToken,
} from '../utils/apiClient.ts';
import { refreshOrderSocketAuth } from '../utils/socket.ts';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  adminLogin: (email: string, password: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
  ) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(getStoredToken()),
  );

  useEffect(() => {
    let active = true;
    const existingToken = getStoredToken();
    if (!existingToken) {
      setIsLoading(false);
      return;
    }

    apiRequest<{ user: User }>('/api/auth/me', { token: existingToken })
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setToken(existingToken);
      })
      .catch(() => {
        if (!active) return;
        setStoredToken(null);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const applySession = (session: AuthSession): User => {
    setStoredToken(session.token);
    refreshOrderSocketAuth();
    setToken(session.token);
    setUser(session.user);
    return session.user;
  };

  const login = async (email: string, password: string): Promise<User> => {
    const session = await apiRequest<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return applySession(session);
  };

  const adminLogin = async (email: string, password: string): Promise<User> => {
    const session = await apiRequest<AuthSession>('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return applySession(session);
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
  ): Promise<User> => {
    const session = await apiRequest<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, confirmPassword }),
    });
    return applySession(session);
  };

  const logout = () => {
    setStoredToken(null);
    refreshOrderSocketAuth();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'Admin',
        login,
        adminLogin,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
