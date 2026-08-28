export const colors = {
  bg: '#0C100E',
  ink: '#F3F7F4',
  muted: '#8B9D93',
  card: '#161C19',
  cardHigh: '#1C2420',
  line: '#2A3530',
  accent: '#3EE6A0',
  accentSoft: '#1A3D30',
  accentFg: '#04150E',
  warn: '#E8A54B',
  danger: '#E15A5A',
  success: '#3EE6A0',
  gold: '#E8C547',
  overlay: '#070A08',
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  full: 999,
} as const;

export const type = {
  display: {
    fontSize: 44,
    fontWeight: '800' as const,
    letterSpacing: -1.2,
    lineHeight: 50,
  },
  title: {
    fontSize: 26,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
    lineHeight: 24,
  },
  body: {
    fontSize: 15,
    fontWeight: '500' as const,
    lineHeight: 22,
  },
  caption: {
    fontSize: 12,
    fontWeight: '600' as const,
    letterSpacing: 0.6,
    lineHeight: 16,
  },
  button: {
    fontSize: 16,
    fontWeight: '700' as const,
    letterSpacing: 0.2,
  },
} as const;
