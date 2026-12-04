import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useLayoutEffect, useState } from 'react';
import { ApiError, describeError, type FieldErrors } from '../../api/errors';
import { resourcesApi } from '../../api/services';
import { Button } from '../../components/Button';
import { useFeedback } from '../../components/Feedback';
import { FormScreen } from '../../components/FormScreen';
import { TextField } from '../../components/TextField';
import type { ResourcesStackParams } from '../../navigation/types';
import { confirmDestructive } from '../../utils/confirm';
import { serverMessage } from '../../utils/fieldErrors';
import { rules } from '../../utils/validation';

type Props = NativeStackScreenProps<ResourcesStackParams, 'ResourceForm'>;

/** Cadastro (sem parâmetro) e edição (com `resource`) de recurso; na edição também é possível excluir. */
export function ResourceFormScreen({ navigation, route }: Props) {
  const feedback = useFeedback();
  const resource = route.params?.resource;
  const editing = !!resource;

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Editar recurso' : 'Novo recurso' });
  }, [navigation, editing]);

  const [name, setName] = useState(resource?.nomeResources ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});

  const localError = rules.resourceName(name);

  const submit = async () => {
    setSubmitted(true);
    setServerErrors({});
    if (localError) {
      feedback.error('Corrija os campos destacados.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = { nomeResources: name.trim() };
      if (resource) {
        const { message } = await resourcesApi.update(resource.idResources, payload);
        feedback.success(message ?? 'Recurso atualizado com sucesso.');
      } else {
        const { message } = await resourcesApi.create(payload);
        feedback.success(message ?? 'Recurso cadastrado com sucesso.');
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
    if (!resource) return;
    const confirmed = await confirmDestructive(
      'Excluir recurso',
      `Excluir "${resource.nomeResources}"? As permissões deste recurso também serão removidas.`,
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { message } = await resourcesApi.remove(resource.idResources);
      feedback.success(message ?? 'Recurso excluído com sucesso.');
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
        label="Nome do recurso"
        value={name}
        onChangeText={setName}
        error={(submitted ? localError : undefined) ?? serverMessage(serverErrors, 'nomeResources', 'Nome')}
        hint="De 3 a 100 caracteres. Ex.: eventos, acervo."
        maxLength={100}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <Button
        title={editing ? 'Salvar alterações' : 'Cadastrar recurso'}
        onPress={submit}
        loading={submitting}
        disabled={deleting}
        variant="cta"
      />
      {editing && (
        <Button
          title="Excluir recurso"
          onPress={onDelete}
          loading={deleting}
          disabled={submitting}
          variant="danger"
        />
      )}
    </FormScreen>
  );
}
