import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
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
import { confirmDestructive } from '../../utils/confirm';
import { serverMessage } from '../../utils/fieldErrors';
import { ACTION_LABELS } from '../../utils/format';

type Props = NativeStackScreenProps<PermissionsStackParams, 'PermissionForm'>;

const ACTIONS: PermissionAction[] = ['create', 'read', 'update', 'delete'];

const asAction = (value: string | undefined): PermissionAction | null =>
  ACTIONS.find((a) => a === value) ?? null;

/** Cadastro (sem parâmetro) e edição (com `permission`) de permissão: role × recurso × ação. */
export function PermissionFormScreen({ navigation, route }: Props) {
  const feedback = useFeedback();
  const permission = route.params?.permission;
  const editing = !!permission;

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Editar permissão' : 'Nova permissão' });
  }, [navigation, editing]);

  const [roles, setRoles] = useState<Role[] | null>(null);
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [roleId, setRoleId] = useState<number | null>(permission?.role.idRoles ?? null);
  const [resourceId, setResourceId] = useState<number | null>(
    permission?.resource.idResources ?? null,
  );
  const [action, setAction] = useState<PermissionAction | null>(asAction(permission?.action));

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
      const payload = {
        role: { idRoles: roleId },
        resource: { idResources: resourceId },
        action,
      };
      if (permission) {
        const { message } = await permissionsApi.update(permission.idPermissions, payload);
        feedback.success(message ?? 'Permissão atualizada com sucesso.');
      } else {
        const { message } = await permissionsApi.create(payload);
        feedback.success(message ?? 'Permissão cadastrada com sucesso.');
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
    if (!permission) return;
    const confirmed = await confirmDestructive(
      'Excluir permissão',
      `Excluir a permissão de "${permission.role.nomeRoles}" em "${permission.resource.nomeResources}"?`,
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { message } = await permissionsApi.remove(permission.idPermissions);
      feedback.success(message ?? 'Permissão excluída com sucesso.');
      navigation.goBack();
    } catch (e) {
      feedback.error(describeError(e));
    } finally {
      setDeleting(false);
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
      <Button
        title={editing ? 'Salvar alterações' : 'Cadastrar permissão'}
        onPress={submit}
        loading={submitting}
        disabled={deleting}
        variant="cta"
      />
      {editing && (
        <Button
          title="Excluir permissão"
          onPress={onDelete}
          loading={deleting}
          disabled={submitting}
          variant="danger"
        />
      )}
    </FormScreen>
  );
}
