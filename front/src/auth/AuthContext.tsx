/*import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authApi } from '../api/services';
import { ApiError } from '../api/errors';
import { setUnauthorizedHandler } from '../api/http';
import { ADMIN_ROLES } from '../config/env';
import type { Session } from '../types/api';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: Status;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** RF12 — somente perfil administrativo acessa o módulo. 
export function hasAdminRole(roles: readonly string[] | undefined): boolean {
  if (!roles) return false;
  const allowed = ADMIN_ROLES.map((r) => r.toLowerCase());
  return roles.some((r) => allowed.includes(r.toLowerCase()));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [session, setSession] = useState<Session | null>(null);

  const clear = useCallback(() => {
    setSession(null);
    setStatus('signedOut');
  }, []);

  // Restaura a sessão ao abrir o app (os cookies ficam no cookie jar nativo).
  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then((s) => {
        if (!active) return;
        if (hasAdminRole(s.roles)) {
          setSession(s);
          setStatus('signedIn');
        } else {
          clear();
        }
      })
      .catch(() => active && clear());
    return () => {
      active = false;
    };
  }, [clear]);

  // Se uma requisição receber 401 e a renovação falhar, volta para o login.
  useEffect(() => {
    setUnauthorizedHandler(clear);
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  const signIn = useCallback(async (email: string, password: string) => {
    const s = await authApi.login(email.trim(), password);
    if (!hasAdminRole(s.roles)) {
      // Autenticou, mas não é administrador: encerra a sessão recém-criada.
      await authApi.logout().catch(() => undefined);
      throw new ApiError('Acesso restrito a administradores do museu.', 403);
    }
    setSession(s);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Mesmo que a chamada falhe (ex.: sem rede), encerramos localmente.
    }
    clear();
  }, [clear]);

  const value = useMemo(
    () => ({ status, session, signIn, signOut }),
    [status, session, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

  export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  return ctx;
}*/

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authApi } from '../api/services';
import { ApiError } from '../api/errors';
import { setUnauthorizedHandler } from '../api/http';
import { ADMIN_ROLES } from '../config/env';
import type { Session } from '../types/api';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: Status;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** ATALHO DE DESENVOLVIMENTO: remover antes da entrega. */
const SKIP_LOGIN = process.env.EXPO_PUBLIC_SKIP_LOGIN === 'true';

/** RF12 — somente perfil administrativo acessa o módulo. */
export function hasAdminRole(roles: readonly string[] | undefined): boolean {
  if (!roles) return false;
  const allowed = ADMIN_ROLES.map((r) => r.toLowerCase());
  return roles.some((r) => allowed.includes(r.toLowerCase()));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [session, setSession] = useState<Session | null>(null);

  const clear = useCallback(() => {
    setSession(null);
    setStatus('signedOut');
  }, []);

  // Restaura a sessão ao abrir o app (os cookies ficam no cookie jar nativo).
  useEffect(() => {
    if (SKIP_LOGIN) {
      setSession({
        idUsuario: 0,
        email: 'dev@local',
        username: 'dev',
        roles: ['Administrador'],
      });
      setStatus('signedIn');
      return;
    }

    let active = true;
    authApi
      .me()
      .then((s) => {
        if (!active) return;
        if (hasAdminRole(s.roles)) {
          setSession(s);
          setStatus('signedIn');
        } else {
          clear();
        }
      })
      .catch(() => active && clear());
    return () => {
      active = false;
    };
  }, [clear]);

  // Se uma requisição receber 401 e a renovação falhar, volta para o login.
  useEffect(() => {
    setUnauthorizedHandler(clear);
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  const signIn = useCallback(async (email: string, password: string) => {
    const s = await authApi.login(email.trim(), password);
    if (!hasAdminRole(s.roles)) {
      // Autenticou, mas não é administrador: encerra a sessão recém-criada.
      await authApi.logout().catch(() => undefined);
      throw new ApiError('Acesso restrito a administradores do museu.', 403);
    }
    setSession(s);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Mesmo que a chamada falhe (ex.: sem rede), encerramos localmente.
    }
    clear();
  }, [clear]);

  const value = useMemo(
    () => ({ status, session, signIn, signOut }),
    [status, session, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  return ctx;
}