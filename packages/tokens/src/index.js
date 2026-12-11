// Design tokens (Brief §3) — sourced from the Eyadti ERP login page computed styles.
// Plain CommonJS so Tailwind, NativeWind, Next and Metro can all consume it.
const colors = {
  primary: { 50: '#F0FDFA', 100: '#99F6E4', 300: '#5EEAD4', 400: '#2DD4BF', 500: '#14B8A6', 600: '#0D9488', 700: '#0F766E', 900: '#042F2E' },
  secondary: { 50: '#EFF6FF', 100: '#DBEAFE', 300: '#93C5FD', 600: '#2563EB', 700: '#1D4ED8' },
  cyan: { 700: '#0E7490' },
  ink: { 900: '#0F172A', 700: '#334155', 500: '#64748B', 400: '#94A3B8' },
  border: '#DFE7EC',
  bg: '#F8FBFC',
  'bg-alt': '#F3F7F8',
  surface: '#FFFFFF',
  success: { DEFAULT: '#16A34A', 50: '#F0FDF4', 700: '#15803D' },
  warning: { DEFAULT: '#D97706', 50: '#FFFBEB', 700: '#B45309' },
  danger: { DEFAULT: '#E11D48', 50: '#FFF1F2', 700: '#BE123C' },
};

// Dark mode palette (nice-to-have; semantic CSS vars switch on `.dark`)
const dark = { bg: '#0B1220', 'bg-alt': '#111A2B', surface: '#131D30', border: '#22314A', ink900: '#E2E8F0', ink500: '#94A3B8', ink400: '#64748B' };

const gradients = {
  brand: 'linear-gradient(120deg, #0D9488 0%, #0E7490 45%, #2563EB 100%)',
  hero: 'linear-gradient(155deg, #042F2E 0%, #064E4B 28%, #0B4A6F 62%, #0A2A5C 100%)',
  highlight: 'linear-gradient(90deg, #5EEAD4, #93C5FD)',
};
// Stops for React Native (expo-linear-gradient)
const gradientStops = {
  brand: { colors: ['#0D9488', '#0E7490', '#2563EB'], locations: [0, 0.45, 1] },
  hero: { colors: ['#042F2E', '#064E4B', '#0B4A6F', '#0A2A5C'], locations: [0, 0.28, 0.62, 1] },
  highlight: { colors: ['#5EEAD4', '#93C5FD'], locations: [0, 1] },
};
const tiles = {
  teal: ['#2DD4BF', '#0F766E'], blue: ['#60A5FA', '#1D4ED8'], amber: ['#FBBF24', '#D97706'],
  rose: ['#FB7185', '#E11D48'], tealBlue: ['#14B8A6', '#2563EB'],
};
const overlayDark = { card: 'rgba(4,30,40,.32)', cardStrong: 'rgba(4,30,40,.38)', border: 'rgba(255,255,255,.10)' };
const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 8: 32, 12: 48 };
const radius = { input: 12, button: 12, card: 16, sheet: 20, full: 9999 };
const fontSize = { display: 32, h1: 24, h2: 20, body: 16, sm: 14, xs: 12 };
const fonts = { latin: 'Plus Jakarta Sans', arabic: 'Cairo' };
const shadow = { card: '0 1px 2px rgba(15,23,42,.04), 0 4px 16px rgba(15,23,42,.06)' };

module.exports = { colors, dark, gradients, gradientStops, tiles, overlayDark, spacing, radius, fontSize, fonts, shadow };
