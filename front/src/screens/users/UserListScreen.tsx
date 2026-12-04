import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Text } from 'react-native';
import { usersApi } from '../../api/services';
import { Card, Tag, TagRow } from '../../components/Card';
import { ListScreen } from '../../components/ListScreen';
import type { UsersStackParams } from '../../navigation/types';
import { typography } from '../../theme/theme';
import type { User } from '../../types/api';
import { fullName } from '../../utils/format';

type Props = NativeStackScreenProps<UsersStackParams, 'UserList'>;

/** Lista de usuários com busca e paginação. Tocar em um usuário abre a edição. */
export function UserListScreen({ navigation }: Props) {
  return (
    <ListScreen<User>
      fetcher={usersApi.list}
      keyExtractor={(u) => String(u.idUsuario)}
      emptyMessage="Nenhum usuário encontrado."
      searchPlaceholder="Buscar usuários"
      addLabel="Novo usuário"
      onAdd={() => navigation.navigate('UserForm')}
      renderItem={({ item }) => {
        const name = fullName(item.firstName, item.lastName);
        const roles = item.roles.map((r) => r.nomeRoles);
        return (
          <Card
            onPress={() => navigation.navigate('UserForm', { user: item })}
            accessibilityLabel={`${item.username}${name ? `, ${name}` : ''}. ${
              item.active ? 'Ativo' : 'Inativo'
            }. Perfis: ${roles.join(', ') || 'nenhum'}`}
            accessibilityHint="Toque para editar"
          >
            <Text style={typography.heading}>{item.username}</Text>
            {name ? <Text style={typography.body}>{name}</Text> : null}
            <Text style={typography.caption}>{item.email}</Text>
            <TagRow>
              <Tag label={item.active ? 'Ativo' : 'Inativo'} tone={item.active ? 'olive' : 'muted'} />
              {roles.map((r) => (
                <Tag key={r} label={r} />
              ))}
            </TagRow>
          </Card>
        );
      }}
    />
  );
}
