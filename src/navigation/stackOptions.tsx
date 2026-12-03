import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import React from 'react';
import { colors, fonts } from '../theme/theme';
import { HeaderLogout } from './HeaderLogout';

/** Cabeçalho em Ferrugem com texto branco (Design System do museu). */
export const stackScreenOptions: NativeStackNavigationOptions = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: colors.onPrimary,
  headerTitleStyle: { fontFamily: fonts.bold, fontSize: 18 },
  contentStyle: { backgroundColor: colors.background },
};

/** Opções das telas de listagem: título + botão de sair. */
export const listScreenOptions = (title: string): NativeStackNavigationOptions => ({
  title,
  headerRight: () => <HeaderLogout />,
});

export const formScreenOptions = (title: string): NativeStackNavigationOptions => ({
  title,
  headerBackTitle: 'Voltar',
});
