// Mirrors docs/design/system.md. global.css maps the gluestack color names onto these (checked by tokens.test.ts).
export const color = {
  bg: '#0B0D10',
  surface: '#14171C',
  surfaceRaised: '#1B1F26',
  surfacePressed: '#242932',
  hairline: '#262B33',
  textPrimary: '#E8EAED',
  textSecondary: '#8A919C',
  textTertiary: '#5C636E',
  accent: '#2F80FF',
  accentPressed: '#2468D6',
  onAccent: '#FFFFFF',
  routeAlt: '#3A4250',
  warning: '#FFB020',
  danger: '#FF4D4F',
  success: '#34C77B',
} as const;

export type ColorToken = keyof typeof color;

export const type = {
  display: { fontSize: 56, lineHeight: 60, fontWeight: '700' },
  title1: { fontSize: 34, lineHeight: 40, fontWeight: '600' },
  title2: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  headline: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 16, fontWeight: '500' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
} as const;

export type TypeToken = keyof typeof type;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 20, full: 999 } as const;

export const size = {
  target: 48, // minimum touch target
  button: 56,
  row: 64,
  screenMargin: 16,
} as const;

export const fuel = { warningBelow: 15, dangerBelow: 5, resetAbove: 20 } as const;
