export const Colors = {
  // Core backgrounds
  background: '#060A14',
  backgroundElevated: '#0B1120',
  surface: '#111827',
  surfaceElevated: '#1A2234',
  surfaceGlass: 'rgba(17, 24, 39, 0.78)',

  // Borders & Dividers
  border: 'rgba(148, 163, 184, 0.14)',
  borderStrong: 'rgba(148, 163, 184, 0.28)',

  // Typography
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',

  // Emergency / SOS
  sosRed: '#EF4444',
  sosRedDark: '#B91C1C',
  sosRedGlow: 'rgba(239, 68, 68, 0.28)',
  sosRedSurface: 'rgba(239, 68, 68, 0.12)',

  // AI & Intelligence Accents
  aiBlue: '#3B82F6',
  aiCyan: '#06B6D4',
  aiPurple: '#8B5CF6',
  aiVioletGlow: 'rgba(139, 92, 246, 0.24)',
  aiSurface: 'rgba(139, 92, 246, 0.12)',

  // Semantic Status
  success: '#10B981',
  successSurface: 'rgba(16, 185, 129, 0.14)',
  warning: '#F59E0B',
  warningSurface: 'rgba(245, 158, 11, 0.14)',
  danger: '#EF4444',
  dangerSurface: 'rgba(239, 68, 68, 0.14)',
  info: '#38BDF8',
  infoSurface: 'rgba(56, 189, 248, 0.14)',
} as const;

export const Gradients = {
  background: ['#060A14', '#0B1120', '#0F172A'] as const,
  sos: ['#EF4444', '#DC2626', '#991B1B'] as const,
  ai: ['#6366F1', '#8B5CF6', '#3B82F6'] as const,
  card: ['rgba(26, 34, 52, 0.85)', 'rgba(15, 23, 42, 0.92)'] as const,
  safe: ['#10B981', '#059669'] as const,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
} as const;

export const Typography = {
  hero: {
    fontSize: 30,
    fontWeight: '800' as const,
    letterSpacing: -0.5,
    color: Colors.textPrimary,
  },
  h1: {
    fontSize: 24,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
    color: Colors.textPrimary,
  },
  h2: {
    fontSize: 19,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
    color: Colors.textPrimary,
  },
  h3: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: Colors.textMuted,
  },
  label: {
    fontSize: 11,
    fontWeight: '700' as const,
    letterSpacing: 0.8,
    textTransform: 'uppercase' as const,
    color: Colors.textSecondary,
  },
} as const;
