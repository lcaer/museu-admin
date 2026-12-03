import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { MIN_TOUCH, colors } from '../theme/theme';

export function HeaderLogout() {
  const { signOut } = useAuth();

  const confirm = () =>
    Alert.alert('Sair', 'Deseja encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void signOut() },
    ]);

  return (
    <Pressable
      onPress={confirm}
      accessibilityRole="button"
      accessibilityLabel="Sair"
      accessibilityHint="Encerra a sessão administrativa"
      style={styles.btn}
    >
      <Ionicons name="log-out-outline" size={24} color={colors.onPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
});
