import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { describeError, ApiError, type FieldErrors } from '../../api/errors';
import { loadAllRoles, usersApi } from '../../api/services';
import { Button } from '../../components/Button';
import { ChoiceGroup } from '../../components/ChoiceGroup';
import { useFeedback } from '../../components/Feedback';
import { FormScreen } from '../../components/FormScreen';
import { LoadingView } from '../../components/StateViews';
import { TextField } from '../../components/TextField';
import type { UsersStackParams } from '../../navigation/types';
import type { Role } from '../../types/api';
import { serverMessage } from '../../utils/fieldErrors';
import { matches, rules, validate } from '../../utils/validation';

type Props = NativeStackScreenProps<UsersStackParams, 'UserForm'>;

/** RF02 — cadastro de novo usuário com validação e tratamento de erros. */
export function UserFormScreen({ navigation }: Props) {
  const feedback = useFeedback();

  const [roles, setRoles] = useState<Role[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [roleIds, setRoleIds] = useState<number[]>([]);

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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
    password: rules.newPassword(password),
    confirmPassword: validate(confirmPassword, matches(() => password, 'A confirmação')),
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
      const { message } = await usersApi.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        roleIds,
      });
      feedback.success(message ?? 'Usuário cadastrado com sucesso.');
      navigation.goBack();
    } catch (e) {
      if (e instanceof ApiError) setServerErrors(e.fieldErrors);
      feedback.error(describeError(e));
    } finally {
      setSubmitting(false);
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
        label="Senha"
        value={password}
        onChangeText={setPassword}
        error={shown(errors.password, 'password', 'Senha')}
        hint="6 a 20 caracteres, com maiúscula, minúscula, número e símbolo (@#$%^&+=!)."
        secure
        maxLength={20}
      />
      <TextField
        label="Confirme a senha"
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

      <Button title="Cadastrar usuário" onPress={submit} loading={submitting} variant="cta" />
    </FormScreen>
  );
}
