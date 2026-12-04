import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { MIN_TOUCH, colors, spacing, typography } from '../theme/theme';

interface Props {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  hint?: string;
}

/** Interruptor com rótulo (ex.: usuário ativo / inativo). */
export function SwitchField({ label, value, onValueChange, hint }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={typography.label}>{label}</Text>
        {hint ? <Text style={typography.caption}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.olive }}
        thumbColor={value ? colors.primary : colors.surface}
        accessibilityLabel={label}
        accessibilityRole="switch"
        accessibilityState={{ checked: value }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  texts: { flex: 1, gap: 2 },
});
