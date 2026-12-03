import { Ionicons } from '@expo/vector-icons';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography } from '../theme/theme';

/**
 * RF10 — mensagens claras de sucesso, erro e informação.
 * Um único banner global, anunciado a leitores de tela (TalkBack / VoiceOver).
 */

type Kind = 'success' | 'error' | 'info';

interface FeedbackApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const FeedbackContext = createContext<FeedbackApi | null>(null);

const tone: Record<Kind, { bg: string; fg: string; icon: 'checkmark-circle' | 'alert-circle' | 'information-circle' }> = {
  success: { bg: colors.successBg, fg: colors.success, icon: 'checkmark-circle' },
  error: { bg: colors.errorBg, fg: colors.error, icon: 'alert-circle' },
  info: { bg: colors.infoBg, fg: colors.info, icon: 'information-circle' },
};

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<{ id: number; kind: Kind; message: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const dismiss = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setItem(null);
  }, []);

  const show = useCallback((kind: Kind, message: string) => {
    if (timer.current) clearTimeout(timer.current);
    counter.current += 1;
    setItem({ id: counter.current, kind, message });
    AccessibilityInfo.announceForAccessibility(message);
    timer.current = setTimeout(() => setItem(null), kind === 'error' ? 7000 : 4000);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const api = useMemo<FeedbackApi>(
    () => ({
      success: (m) => show('success', m),
      error: (m) => show('error', m),
      info: (m) => show('info', m),
    }),
    [show],
  );

  return (
    <FeedbackContext.Provider value={api}>
      {children}
      {item && (
        <View
          pointerEvents="box-none"
          style={[styles.host, { top: insets.top + spacing.sm }]}
        >
          <Pressable
            onPress={dismiss}
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            accessibilityLabel={item.message}
            accessibilityHint="Toque para fechar"
            style={[styles.banner, { backgroundColor: tone[item.kind].bg, borderColor: tone[item.kind].fg }]}
          >
            <Ionicons name={tone[item.kind].icon} size={22} color={tone[item.kind].fg} />
            <Text style={[styles.text, { color: tone[item.kind].fg }]}>{item.message}</Text>
          </Pressable>
        </View>
      )}
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): FeedbackApi {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedback deve ser usado dentro de <FeedbackProvider>.');
  return ctx;
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: spacing.lg, right: spacing.lg, zIndex: 100 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  text: { ...typography.bodyMedium, flex: 1 },
});
