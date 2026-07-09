import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { clearStoredAuth, getStoredAuth, setStoredAuth, type StoredAuth } from '../services/apiClient';
import { authenticateUser } from '../services/userService';

type AuthContextValue = {
  auth: StoredAuth | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<StoredAuth | null>(() => getStoredAuth());

  const value = useMemo<AuthContextValue>(
    () => ({
      auth,
      async login(identifier, password) {
        const user = authenticateUser(identifier, password);

        if (!user) {
          throw new Error('Ongeldige login.');
        }

        const nextAuth = {
          token: `footfellas-datasheets-local-session-${user.id}`,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        } satisfies StoredAuth;

        setStoredAuth(nextAuth);
        setAuth(nextAuth);
      },
      logout() {
        clearStoredAuth();
        setAuth(null);
      },
    }),
    [auth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}
