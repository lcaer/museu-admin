import React, { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { describeError } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/Button';
import { useFeedback } from '../components/Feedback';
import { FormScreen } from '../components/FormScreen';
import { TextField } from '../components/TextField';
import { colors, spacing, typography } from '../theme/theme';
import { rules } from '../utils/validation';

export function LoginScreen() {
  const { signIn } = useAuth();
  const feedback = useFeedback();
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const emailError = rules.email(email);
  const passwordError = rules.loginPassword(password);

  const submit = async () => {
    setSubmitted(true);
    if (emailError || passwordError) {
      feedback.error('Informe um e-mail e uma senha válidos.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (e) {
      feedback.error(describeError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FormScreen>
        <View style={styles.header}>
          <Text style={styles.brand} accessibilityRole="header">
            Museu Virtual de Birigui
          </Text>
          <Text style={typography.body}>Área administrativa — Gestão de Usuários</Text>
        </View>

        <TextField
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          error={submitted ? emailError : undefined}
          keyboardType="email-address"
          autoComplete="email"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          label="Senha"
          value={password}
          onChangeText={setPassword}
          error={submitted ? passwordError : undefined}
          secure
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={submit}
          inputRef={passwordRef}
        />
        <Button title="Entrar" onPress={submit} loading={loading} variant="cta" />
      </FormScreen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.xs, marginVertical: spacing.xl },
  brand: { ...typography.title, color: colors.primary, fontSize: 26 },
});
