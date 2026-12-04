import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useLayoutEffect, useState } from 'react';
import { ApiError, describeError, type FieldErrors } from '../../api/errors';
import { rolesApi } from '../../api/services';
import { Button } from '../../components/Button';
import { useFeedback } from '../../components/Feedback';
import { FormScreen } from '../../components/FormScreen';
import { TextField } from '../../components/TextField';
import type { RolesStackParams } from '../../navigation/types';
import { confirmDestructive } from '../../utils/confirm';
import { serverMessage } from '../../utils/fieldErrors';
import { rules } from '../../utils/validation';

type Props = NativeStackScreenProps<RolesStackParams, 'RoleForm'>;

/** Cadastro (sem parâmetro) e edição (com `role`) de role; na edição também é possível excluir. */
export function RoleFormScreen({ navigation, route }: Props) {
  const feedback = useFeedback();
  const role = route.params?.role;
  const editing = !!role;

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Editar role' : 'Nova role' });
  }, [navigation, editing]);

  const [name, setName] = useState(role?.nomeRoles ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
      const payload = { nomeRoles: name.trim() };
      if (role) {
        const { message } = await rolesApi.update(role.idRoles, payload);
        feedback.success(message ?? 'Role atualizada com sucesso.');
      } else {
        const { message } = await rolesApi.create(payload);
        feedback.success(message ?? 'Role cadastrada com sucesso.');
      }
      navigation.goBack();
    } catch (e) {
      if (e instanceof ApiError) setServerErrors(e.fieldErrors);
      feedback.error(describeError(e));
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = async () => {
    if (!role) return;
    const confirmed = await confirmDestructive(
      'Excluir role',
      `Excluir "${role.nomeRoles}"? As permissões desta role também serão removidas.`,
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { message } = await rolesApi.remove(role.idRoles);
      feedback.success(message ?? 'Role excluída com sucesso.');
      navigation.goBack();
    } catch (e) {
      feedback.error(describeError(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <FormScreen>
      <TextField
        label="Nome da role"
        value={name}
        onChangeText={setName}
        error={(submitted ? localError : undefined) ?? serverMessage(serverErrors, 'nomeRoles', 'Nome')}
        hint="De 3 a 100 caracteres."
        autoCapitalize="words"
        maxLength={100}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <Button
        title={editing ? 'Salvar alterações' : 'Cadastrar role'}
        onPress={submit}
        loading={submitting}
        disabled={deleting}
        variant="cta"
      />
      {editing && (
        <Button
          title="Excluir role"
          onPress={onDelete}
          loading={deleting}
          disabled={submitting}
          variant="danger"
        />
      )}
    </FormScreen>
  );
}
