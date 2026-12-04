import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Text } from 'react-native';
import { resourcesApi } from '../../api/services';
import { Card } from '../../components/Card';
import { ListScreen } from '../../components/ListScreen';
import type { ResourcesStackParams } from '../../navigation/types';
import { typography } from '../../theme/theme';
import type { Resource } from '../../types/api';

type Props = NativeStackScreenProps<ResourcesStackParams, 'ResourceList'>;

/** Lista de recursos (funcionalidades controladas pelo sistema). Tocar em um recurso abre a edição. */
export function ResourceListScreen({ navigation }: Props) {
  return (
    <ListScreen<Resource>
      fetcher={resourcesApi.list}
      keyExtractor={(r) => String(r.idResources)}
      emptyMessage="Nenhum recurso cadastrado."
      searchPlaceholder="Buscar recursos"
      addLabel="Novo recurso"
      onAdd={() => navigation.navigate('ResourceForm')}
      renderItem={({ item }) => (
        <Card
          onPress={() => navigation.navigate('ResourceForm', { resource: item })}
          accessibilityLabel={`Recurso ${item.nomeResources}`}
          accessibilityHint="Toque para editar"
        >
          <Text style={typography.heading}>{item.nomeResources}</Text>
        </Card>
      )}
    />
  );
}
