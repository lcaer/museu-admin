import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius, spacing } from '../theme/theme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, onPress, accessibilityLabel, accessibilityHint, style }: CardProps) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={[styles.card, style]} accessible accessibilityLabel={accessibilityLabel}>
      {children}
    </View>
  );
}

/** Etiqueta em verde oliva claro (tags e categorias, conforme o Design System). */
export function Tag({ label, tone = 'olive' }: { label: string; tone?: 'olive' | 'muted' }) {
  return (
    <View style={[styles.tag, tone === 'muted' && styles.tagMuted]}>
      <Text style={[styles.tagText, tone === 'muted' && styles.tagTextMuted]}>{label}</Text>
    </View>
  );
}

export function TagRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.tagRow}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  tag: {
    backgroundColor: colors.olive,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  tagMuted: { backgroundColor: colors.border },
  tagText: { fontFamily: fonts.medium, fontSize: 12, color: colors.onOlive },
  tagTextMuted: { color: colors.text },
});
