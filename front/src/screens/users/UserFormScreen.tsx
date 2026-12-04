import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ApiError, describeError, type FieldErrors } from '../../api/errors';
import { loadAllRoles, usersApi } from '../../api/services';
import { Button } from '../../components/Button';
import { ChoiceGroup } from '../../components/ChoiceGroup';
import { useFeedback } from '../../components/Feedback';
import { FormScreen } from '../../components/FormScreen';
import { LoadingView } from '../../components/StateViews';
import { SwitchField } from '../../components/SwitchField';
import { TextField } from '../../components/TextField';
import type { UsersStackParams } from '../../navigation/types';
import type { Role } from '../../types/api';
import { confirmDestructive } from '../../utils/confirm';
import { serverMessage } from '../../utils/fieldErrors';
import { matches, rules, validate } from '../../utils/validation';

type Props = NativeStackScreenProps<UsersStackParams, 'UserForm'>;

/** Cadastro (sem parâmetro) e edição (com `user`) de usuário; na edição também é possível excluir. */
export function UserFormScreen({ navigation, route }: Props) {
  const feedback = useFeedback();
  const user = route.params?.user;
  const editing = !!user;

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Editar usuário' : 'Novo usuário' });
  }, [navigation, editing]);

  const [roles, setRoles] = useState<Role[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [roleIds, setRoleIds] = useState<number[]>(user?.roles.map((r) => r.idRoles) ?? []);
  const [active, setActive] = useState(user?.active ?? true);

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});

  const fetchRoles = useCallback(() => {
    setRolesError(null);
    loadAllRoles()
      .then(setRoles)
      .catch((e) => setRolesError(describeError(e)));
  }, []);

  useEffect(fetchRoles, [fetchRoles]);

  const errors = {
    firstName: rules.firstName(firstName),
    lastName: rules.lastName(lastName),
    username: rules.username(username),
    email: rules.email(email),
    password: editing ? rules.optionalNewPassword(password) : rules.newPassword(password),
    confirmPassword:
      editing && password.length === 0
        ? undefined
        : validate(confirmPassword, matches(() => password, 'A confirmação')),
    roles: roleIds.length === 0 ? 'Selecione ao menos um perfil de acesso.' : undefined,
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const shown = (local: string | undefined, ...keys: string[]) =>
    (submitted ? local : undefined) ?? serverMessage(serverErrors, ...keys);

  const submit = async () => {
    setSubmitted(true);
    setServerErrors({});
    if (hasErrors) {
      feedback.error('Corrija os campos destacados.');
      return;
    }
    setSubmitting(true);
    try {
      const base = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        email: email.trim(),
        roleIds,
        active,
      };
      if (user) {
        const { message } = await usersApi.update(user.idUsuario, {
          ...base,
          ...(password.length > 0 ? { password, confirmPassword } : {}),
        });
        feedback.success(message ?? 'Usuário atualizado com sucesso.');
      } else {
        const { message } = await usersApi.create({ ...base, password, confirmPassword });
        feedback.success(message ?? 'Usuário cadastrado com sucesso.');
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
    if (!user) return;
    const confirmed = await confirmDestructive(
      'Excluir usuário',
      `Excluir "${user.username}"? Esta ação não pode ser desfeita.`,
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { message } = await usersApi.remove(user.idUsuario);
      feedback.success(message ?? 'Usuário excluído com sucesso.');
      navigation.goBack();
    } catch (e) {
      feedback.error(describeError(e));
    } finally {
      setDeleting(false);
    }
  };

  if (!roles && !rolesError) return <LoadingView label="Carregando perfis…" />;

  return (
    <FormScreen>
      <TextField
        label="Primeiro nome"
        value={firstName}
        onChangeText={setFirstName}
        error={shown(errors.firstName, 'firstName', 'Primeiro Nome')}
        autoCapitalize="words"
        maxLength={100}
      />
      <TextField
        label="Último nome"
        value={lastName}
        onChangeText={setLastName}
        error={shown(errors.lastName, 'lastName', 'Último Nome')}
        autoCapitalize="words"
        maxLength={100}
      />
      <TextField
        label="Nome de usuário"
        value={username}
        onChangeText={setUsername}
        error={shown(errors.username, 'username', 'Nome')}
        maxLength={100}
      />
      <TextField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        error={shown(errors.email, 'email', 'E-mail')}
        keyboardType="email-address"
        autoComplete="email"
        maxLength={100}
      />
      <TextField
        label={editing ? 'Nova senha (opcional)' : 'Senha'}
        value={password}
        onChangeText={setPassword}
        error={shown(errors.password, 'password', 'Senha')}
        hint={
          editing
            ? 'Deixe em branco para manter a senha atual.'
            : '6 a 20 caracteres, com maiúscula, minúscula, número e símbolo (@#$%^&+=!).'
        }
        secure
        maxLength={20}
      />
      <TextField
        label={editing ? 'Confirme a nova senha' : 'Confirme a senha'}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={shown(errors.confirmPassword, 'confirmPassword', 'Confirme a Senha')}
        secure
        maxLength={20}
      />

      {rolesError ? (
        <Button title="Recarregar perfis" variant="ghost" onPress={fetchRoles} accessibilityHint={rolesError} />
      ) : (
        <ChoiceGroup
          label="Perfis de acesso"
          multiple
          options={(roles ?? []).map((r) => ({ value: r.idRoles, label: r.nomeRoles }))}
          selected={roleIds}
          onChange={setRoleIds}
          error={shown(errors.roles, 'roleIds')}
        />
      )}

      <SwitchField
        label="Usuário ativo"
        hint="Usuários inativos não conseguem entrar no sistema."
        value={active}
        onValueChange={setActive}
      />

      <Button
        title={editing ? 'Salvar alterações' : 'Cadastrar usuário'}
        onPress={submit}
        loading={submitting}
        disabled={deleting}
        variant="cta"
      />
      {editing && (
        <Button
          title="Excluir usuário"
          onPress={onDelete}
          loading={deleting}
          disabled={submitting}
          variant="danger"
        />
      )}
    </FormScreen>
  );
}
