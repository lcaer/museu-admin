import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MIN_TOUCH, colors, radius, spacing, typography } from '../theme/theme';
import type { Choice } from './ChoiceGroup';

interface Props {
  label: string;
  options: Choice<number>[];
  value: number | null;
  onChange: (value: number) => void;
  placeholder?: string;
  error?: string;
}

/** Seleção única em tela cheia, com busca — para listas maiores (ex.: recursos). */
export function SelectField({
  label,
  options,
  value,
  onChange,
  placeholder = 'Selecione',
  error,
}: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');

  const current = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, filter]);

  const close = () => {
    setOpen(false);
    setFilter('');
  };

  return (
    <View style={styles.wrapper}>
      <Text style={typography.label}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? 'nenhum selecionado'}`}
        accessibilityHint="Abre a lista de opções"
        style={[styles.field, !!error && styles.errorBorder]}
      >
        <Text style={[styles.value, !current && styles.placeholder]} numberOfLines={1}>
          {current?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={typography.heading} accessibilityRole="header">
              {label}
            </Text>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              style={styles.close}
            >
              <Ionicons name="close" size={26} color={colors.text} />
            </Pressable>
          </View>
          <TextInput
            style={styles.search}
            value={filter}
            onChangeText={setFilter}
            placeholder="Buscar"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            accessibilityLabel={`Buscar em ${label}`}
          />
          <FlatList
            data={filtered}
            keyExtractor={(o) => String(o.value)}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.empty}>Nenhum resultado.</Text>}
            renderItem={({ item }) => {
              const on = item.value === value;
              return (
                <Pressable
                  onPress={() => {
                    onChange(item.value);
                    close();
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on, checked: on }}
                  style={styles.option}
                >
                  <Text style={[typography.body, on && styles.optionOn]}>{item.label}</Text>
                  {on && <Ionicons name="checkmark" size={22} color={colors.primary} />}
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  field: {
    minHeight: MIN_TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  errorBorder: { borderColor: colors.error },
  value: { ...typography.body, flex: 1 },
  placeholder: { color: colors.textMuted },
  error: { ...typography.caption, color: colors.error },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  search: {
    ...typography.body,
    marginHorizontal: spacing.lg,
    minHeight: MIN_TOUCH,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  option: {
    minHeight: MIN_TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  optionOn: { color: colors.primary, fontWeight: '700' },
  empty: { ...typography.caption, padding: spacing.xl, textAlign: 'center' },
});
