import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MIN_TOUCH, colors, fonts, radius, spacing, typography } from '../theme/theme';

export interface Choice<V extends string | number> {
  value: V;
  label: string;
}

interface Props<V extends string | number> {
  label: string;
  options: Choice<V>[];
  /** Valores selecionados. Com `multiple=false` use no máximo 1 item. */
  selected: V[];
  onChange: (next: V[]) => void;
  multiple?: boolean;
  error?: string;
  emptyText?: string;
}

/**
 * Seleção por "chips" (verde oliva, conforme o Design System) para conjuntos pequenos:
 * roles de um usuário, ação da permissão, etc.
 */
export function ChoiceGroup<V extends string | number>({
  label,
  options,
  selected,
  onChange,
  multiple = false,
  error,
  emptyText = 'Nenhuma opção disponível.',
}: Props<V>) {
  const toggle = (value: V) => {
    const isOn = selected.includes(value);
    if (multiple) {
      onChange(isOn ? selected.filter((v) => v !== value) : [...selected, value]);
    } else {
      onChange(isOn ? [] : [value]);
    }
  };

  return (
    <View style={styles.wrapper} accessibilityRole={multiple ? undefined : 'radiogroup'}>
      <Text style={typography.label}>{label}</Text>
      {options.length === 0 ? (
        <Text style={typography.caption}>{emptyText}</Text>
      ) : (
        <View style={styles.chips}>
          {options.map((opt) => {
            const on = selected.includes(opt.value);
            return (
              <Pressable
                key={String(opt.value)}
                onPress={() => toggle(opt.value)}
                accessibilityRole={multiple ? 'checkbox' : 'radio'}
                accessibilityState={{ checked: on, selected: on }}
                accessibilityLabel={opt.label}
                style={[styles.chip, on && styles.chipOn]}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: MIN_TOUCH - 8,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.olive, borderColor: colors.onOlive },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  chipTextOn: { color: colors.onOlive, fontFamily: fonts.bold },
  error: { ...typography.caption, color: colors.error },
});
