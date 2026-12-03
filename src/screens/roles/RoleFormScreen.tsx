import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ApiError, describeError, type FieldErrors } from '../../api/errors';
import { rolesApi } from '../../api/services';
import { Button } from '../../components/Button';
import { useFeedback } from '../../components/Feedback';
import { FormScreen } from '../../components/FormScreen';
import { TextField } from '../../components/TextField';
import type { RolesStackParams } from '../../navigation/types';
import { serverMessage } from '../../utils/fieldErrors';
import { rules } from '../../utils/validation';

type Props = NativeStackScreenProps<RolesStackParams, 'RoleForm'>;

/** RF04 — cadastro de nova role. */
export function RoleFormScreen({ navigation }: Props) {
  const feedback = useFeedback();
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});

  const localError = rules.roleName(name);

  const submit = async () => {
    setSubmitted(true);
    setServerErrors({});
    if (localError) {
      feedback.error('Corrija os campos destacados.');
      return;
    }
    setSubmitting(true);
    try {
      const { message } = await rolesApi.create({ nomeRoles: name.trim() });
      feedback.success(message ?? 'Role cadastrada com sucesso.');
      navigation.goBack();
    } catch (e) {
      if (e instanceof ApiError) setServerErrors(e.fieldErrors);
      feedback.error(describeError(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormScreen>
      <TextField
        label="Nome da role"
        value={name}
        onChangeText={setName}
        error={(submitted ? localError : undefined) ?? serverMessage(serverErrors, 'nomeRoles', 'Nome')}
        hint="De 8 a 100 caracteres."
        autoCapitalize="words"
        maxLength={100}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <Button title="Cadastrar role" onPress={submit} loading={submitting} variant="cta" />
    </FormScreen>
  );
}
