export const Colors = {
  background: '#F8F8FD',
  backgroundElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#EFEEF9',
  surfaceGlass: 'rgba(255,255,255,0.9)',
  border: '#E5E3F1',
  borderStrong: '#CECBE0',
  textPrimary: '#191732',
  textSecondary: '#504E68',
  textMuted: '#6D6A81',
  onAccent: '#FFFFFF',
  sosRed: '#CE304F',
  sosRedDark: '#AE1B3F',
  sosRedGlow: 'rgba(219,49,85,0.24)',
  sosRedSurface: '#FFF1F4',
  aiBlue: '#5644D3',
  aiCyan: '#305BBF',
  aiPurple: '#6741DB',
  aiVioletGlow: 'rgba(103,65,219,0.18)',
  aiSurface: '#F1EDFF',
  success: '#12735A',
  successSurface: '#E3F8F1',
  warning: '#8F510C',
  warningSurface: '#FFF4DE',
  danger: '#BB2247',
  dangerSurface: '#FFE8F0',
  info: '#305BBF',
  infoSurface: '#E7EEFF',
  violet: '#6B47ED',
  orchid: '#A363EF',
  midnight: '#201C42',
} as const;

export const Gradients = {
  background: ['#F1EFFF', Colors.background, '#FBFAFF'],
  sos: ['#FB4663', '#DD284D', '#B61D46'],
  ai: ['#875BFF', Colors.aiPurple, '#4D39C7'],
  card: ['#FFFFFF', '#F5F3FF'],
  safe: ['#10B981', '#059669'],
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 48,
  wide: 72,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
} as const;

export const Fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  display: 'PlusJakartaSans_800ExtraBold',
} as const;

export const Typography = {
  hero: {
    fontFamily: Fonts.display,
    fontSize: 34,
    letterSpacing: -1.4,
    color: Colors.textPrimary,
  },
  h1: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    letterSpacing: -0.9,
    color: Colors.textPrimary,
  },
  h2: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    letterSpacing: -0.6,
    color: Colors.textPrimary,
  },
  h3: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    letterSpacing: -0.25,
    color: Colors.textPrimary,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 23,
    color: Colors.textSecondary,
  },
  caption: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
  },
  label: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: Colors.aiPurple,
  },
} as const;
