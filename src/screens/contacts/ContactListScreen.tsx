import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { contactsApi } from '../../api/services';
import { Card } from '../../components/Card';
import { ListScreen } from '../../components/ListScreen';
import { colors, typography } from '../../theme/theme';
import type { Contact } from '../../types/api';
import { formatDateTime, fullName } from '../../utils/format';

/** RF09 — lista de contatos recebidos (somente leitura). Toque no cartão para ver a mensagem completa. */
export function ContactListScreen() {
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <ListScreen<Contact>
      fetcher={contactsApi.list}
      keyExtractor={(c) => String(c.idContact)}
      emptyMessage="Nenhum contato recebido."
      searchPlaceholder="Buscar contatos"
      renderItem={({ item }) => {
        const open = expanded === item.idContact;
        const name = fullName(item.firstName, item.lastName);
        return (
          <Card
            onPress={() => setExpanded(open ? null : item.idContact)}
            accessibilityLabel={`Contato de ${name}, ${formatDateTime(item.createdAt)}`}
            accessibilityHint={open ? 'Recolhe a mensagem' : 'Mostra a mensagem completa'}
          >
            <Text style={typography.heading}>{name}</Text>
            <Text style={typography.caption}>{item.email}</Text>
            <Text style={typography.caption}>{item.phone}</Text>
            <Text style={styles.message} numberOfLines={open ? undefined : 2}>
              {item.message}
            </Text>
            <Text style={styles.date}>{formatDateTime(item.createdAt)}</Text>
          </Card>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  message: { ...typography.body, marginTop: 6 },
  date: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
});
