import React from 'react';
import { useAuth } from '../auth/AuthContext';
import { LoadingView } from '../components/StateViews';
import { LoginScreen } from '../screens/LoginScreen';
import { ModuleTabs } from './ModuleTabs';

/** RF12 — sem sessão administrativa válida, só a tela de login é exibida. */
export function RootNavigator() {
  const { status } = useAuth();
  if (status === 'loading') return <LoadingView label="Verificando sessão…" />;
  if (status === 'signedOut') return <LoginScreen />;
  return <ModuleTabs />;
}
