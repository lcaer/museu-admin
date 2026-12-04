import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Text } from 'react-native';
import { permissionsApi } from '../../api/services';
import { Card, Tag, TagRow } from '../../components/Card';
import { ListScreen } from '../../components/ListScreen';
import type { PermissionsStackParams } from '../../navigation/types';
import { typography } from '../../theme/theme';
import type { Permission } from '../../types/api';
import { ACTION_LABELS, POSSESSION_LABELS } from '../../utils/format';

type Props = NativeStackScreenProps<PermissionsStackParams, 'PermissionList'>;

/** Lista de permissões (role × recurso × ação). Tocar em uma permissão abre a edição. */
export function PermissionListScreen({ navigation }: Props) {
  return (
    <ListScreen<Permission>
      fetcher={permissionsApi.list}
      keyExtractor={(p) => String(p.idPermissions)}
      emptyMessage="Nenhuma permissão cadastrada."
      searchPlaceholder="Buscar permissões"
      addLabel="Nova permissão"
      onAdd={() => navigation.navigate('PermissionForm')}
      renderItem={({ item }) => {
        const role = item.role.nomeRoles;
        const resource = item.resource.nomeResources;
        const action = ACTION_LABELS[item.action] ?? item.action;
        const possession = POSSESSION_LABELS[item.possession] ?? item.possession;
        return (
          <Card
            onPress={() => navigation.navigate('PermissionForm', { permission: item })}
            accessibilityLabel={`${role} pode ${action} em ${resource}. Posse: ${possession}`}
            accessibilityHint="Toque para editar"
          >
            <Text style={typography.heading}>{role}</Text>
            <Text style={typography.body}>{resource}</Text>
            <TagRow>
              <Tag label={action} />
              {item.possession ? <Tag label={possession} tone="muted" /> : null}
            </TagRow>
          </Card>
        );
      }}
    />
  );
}
