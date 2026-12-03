import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, describeError, type FieldErrors } from '../../api/errors';
import { loadAllResources, loadAllRoles, permissionsApi } from '../../api/services';
import { Button } from '../../components/Button';
import { ChoiceGroup } from '../../components/ChoiceGroup';
import { useFeedback } from '../../components/Feedback';
import { FormScreen } from '../../components/FormScreen';
import { SelectField } from '../../components/SelectField';
import { ErrorView, LoadingView } from '../../components/StateViews';
import type { PermissionsStackParams } from '../../navigation/types';
import type { PermissionAction, Resource, Role } from '../../types/api';
import { serverMessage } from '../../utils/fieldErrors';
import { ACTION_LABELS } from '../../utils/format';

type Props = NativeStackScreenProps<PermissionsStackParams, 'PermissionForm'>;

const ACTIONS: PermissionAction[] = ['create', 'read', 'update', 'delete'];

/** RF08 — cadastro de permissão, relacionando uma role a um recurso e a uma ação. */
export function PermissionFormScreen({ navigation }: Props) {
  const feedback = useFeedback();

  const [roles, setRoles] = useState<Role[] | null>(null);
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [roleId, setRoleId] = useState<number | null>(null);
  const [resourceId, setResourceId] = useState<number | null>(null);
  const [action, setAction] = useState<PermissionAction | null>(null);

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});

  const loadOptions = useCallback(() => {
    setLoadError(null);
    Promise.all([loadAllRoles(), loadAllResources()])
      .then(([r, res]) => {
        setRoles(r);
        setResources(res);
      })
      .catch((e) => setLoadError(describeError(e)));
  }, []);

  useEffect(loadOptions, [loadOptions]);

  const errors = {
    role: roleId === null ? 'Selecione a role.' : undefined,
    resource: resourceId === null ? 'Selecione o recurso.' : undefined,
    action: action === null ? 'Selecione a ação.' : undefined,
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const shown = (local: string | undefined, ...keys: string[]) =>
    (submitted ? local : undefined) ?? serverMessage(serverErrors, ...keys);

  const submit = async () => {
    setSubmitted(true);
    setServerErrors({});
    if (hasErrors || roleId === null || resourceId === null || action === null) {
      feedback.error('Corrija os campos destacados.');
      return;
    }
    setSubmitting(true);
    try {
      const { message } = await permissionsApi.create({
        role: { idRoles: roleId },
        resource: { idResources: resourceId },
        action,
      });
      feedback.success(message ?? 'Permissão cadastrada com sucesso.');
      navigation.goBack();
    } catch (e) {
      if (e instanceof ApiError) setServerErrors(e.fieldErrors);
      feedback.error(describeError(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) return <ErrorView message={loadError} onRetry={loadOptions} />;
  if (!roles || !resources) return <LoadingView label="Carregando roles e recursos…" />;

  return (
    <FormScreen>
      <ChoiceGroup
        label="Role"
        options={roles.map((r) => ({ value: r.idRoles, label: r.nomeRoles }))}
        selected={roleId === null ? [] : [roleId]}
        onChange={(v) => setRoleId(v[0] ?? null)}
        error={shown(errors.role, 'role')}
        emptyText="Cadastre uma role antes de criar permissões."
      />
      <SelectField
        label="Recurso"
        options={resources.map((r) => ({ value: r.idResources, label: r.nomeResources }))}
        value={resourceId}
        onChange={setResourceId}
        error={shown(errors.resource, 'resource')}
        placeholder="Selecione o recurso"
      />
      <ChoiceGroup
        label="Ação permitida"
        options={ACTIONS.map((a) => ({ value: a, label: ACTION_LABELS[a] ?? a }))}
        selected={action === null ? [] : [action]}
        onChange={(v) => setAction(v[0] ?? null)}
        error={shown(errors.action, 'action', 'Ação')}
      />
      <Button title="Cadastrar permissão" onPress={submit} loading={submitting} variant="cta" />
    </FormScreen>
  );
}
