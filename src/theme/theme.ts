/**
 * Identidade visual do Museu Virtual de Birigui (README do projeto):
 *  - Primária: Ferrugem / Terra (cabeçalho, destaques)
 *  - Secundária: Amarelo Mostarda (botões de ação / CTA e alertas)
 *  - Fundo: Bege claro / Off-white
 *  - Apoio: Verde oliva claro (tags e categorias)
 *  - Tipografia: Inter
 *
 * Pares de cor pensados para contraste AA (texto escuro sobre bege, branco sobre ferrugem).
 */
export const colors = {
  primary: '#9C4A2B',
  primaryDark: '#7A3A21',
  onPrimary: '#FFFFFF',
  cta: '#E0A81C',
  onCta: '#2B2118',
  background: '#F6EFE3',
  surface: '#FFFFFF',
  text: '#2B2118',
  textMuted: '#5E4E40',
  border: '#D9CDBB',
  olive: '#DCE3C4',
  onOlive: '#3C4A1A',
  success: '#2E6B34',
  successBg: '#E3F1E4',
  error: '#B3261E',
  errorBg: '#FBE7E5',
  info: '#2B5C8A',
  infoBg: '#E4EEF8',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

/** Alvo mínimo de toque recomendado (WCAG 2.5.5 / diretrizes Android e iOS). */
export const MIN_TOUCH = 48;

export const fonts = {
  // Carregadas em App.tsx com @expo-google-fonts/inter.
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  bold: 'Inter_700Bold',
} as const;

export const typography = {
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  heading: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
} as const;
