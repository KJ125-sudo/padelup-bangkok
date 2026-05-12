export const colors = {
  lime: '#c6ff3d',
  limeDark: '#a8e22a',
  teal: '#3dffc6',
  ink: '#05070a',
  charcoal: '#10151c',
  charcoal2: '#172231',
  courtBlue: '#0f6dff',
  courtBlueDark: '#061a33',
  courtBlueSoft: '#e8f2ff',
  courtBlueLine: '#b9d7ff',
  stravaOrange: '#fc4c02',
  cream: '#f4f7fb',
  card: '#ffffff',
  muted: '#667181',
  line: '#dbe4ef',
  warning: '#ff7a59',
  gold: '#f5c451',
  white: '#ffffff',
  black: '#000000'
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 30,
  pill: 999
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32
} as const;

export const typography = {
  ui: 'Outfit',
  mono: 'DM Mono'
} as const;

export const shadows = {
  card: {
    shadowColor: '#07100b',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4
  },
  premium: {
    shadowColor: '#07100b',
    shadowOpacity: 0.18,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 8
  }
} as const;
