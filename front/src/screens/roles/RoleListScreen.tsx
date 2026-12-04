import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Text } from 'react-native';
import { rolesApi } from '../../api/services';
import { Card } from '../../components/Card';
import { ListScreen } from '../../components/ListScreen';
import type { RolesStackParams } from '../../navigation/types';
import { typography } from '../../theme/theme';
import type { Role } from '../../types/api';

type Props = NativeStackScreenProps<RolesStackParams, 'RoleList'>;

/** Lista de roles. Tocar em uma role abre a edição. */
export function RoleListScreen({ navigation }: Props) {
  return (
    <ListScreen<Role>
      fetcher={rolesApi.list}
      keyExtractor={(r) => String(r.idRoles)}
      emptyMessage="Nenhuma role cadastrada."
      searchPlaceholder="Buscar roles"
      addLabel="Nova role"
      onAdd={() => navigation.navigate('RoleForm')}
      renderItem={({ item }) => (
        <Card
          onPress={() => navigation.navigate('RoleForm', { role: item })}
          accessibilityLabel={`Role ${item.nomeRoles}`}
          accessibilityHint="Toque para editar"
        >
          <Text style={typography.heading}>{item.nomeRoles}</Text>
        </Card>
      )}
    />
  );
}
