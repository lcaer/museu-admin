import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { describeError } from '../../api/errors';
import { contactsApi } from '../../api/services';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { useFeedback } from '../../components/Feedback';
import { ListScreen } from '../../components/ListScreen';
import { colors, typography } from '../../theme/theme';
import type { Contact } from '../../types/api';
import { confirmDestructive } from '../../utils/confirm';
import { formatDateTime, fullName } from '../../utils/format';

/**
 * Lista de contatos recebidos. Tocar no cartão mostra a mensagem completa,
 * e a mensagem aberta pode ser excluída.
 */
export function ContactListScreen() {
  const feedback = useFeedback();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const remove = async (contact: Contact) => {
    const confirmed = await confirmDestructive(
      'Excluir contato',
      `Excluir a mensagem de ${fullName(contact.firstName, contact.lastName)}?`,
    );
    if (!confirmed) return;
    setDeletingId(contact.idContact);
    try {
      const { message } = await contactsApi.remove(contact.idContact);
      feedback.success(message ?? 'Contato excluído com sucesso.');
      setExpanded(null);
      setReloadKey((k) => k + 1);
    } catch (e) {
      feedback.error(describeError(e));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <ListScreen<Contact>
      fetcher={contactsApi.list}
      keyExtractor={(c) => String(c.idContact)}
      emptyMessage="Nenhum contato recebido."
      searchPlaceholder="Buscar contatos"
      reloadKey={reloadKey}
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
            {open && (
              <View style={styles.actions}>
                <Button
                  title="Excluir contato"
                  variant="danger"
                  onPress={() => remove(item)}
                  loading={deletingId === item.idContact}
                />
              </View>
            )}
          </Card>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  message: { ...typography.body, marginTop: 6 },
  date: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  actions: { marginTop: 12 },
});
