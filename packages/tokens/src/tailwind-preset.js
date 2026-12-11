const t = require('./index');
/** Shared Tailwind preset for web (Tailwind) and mobile (NativeWind). */
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: t.colors.primary, secondary: t.colors.secondary, cyan: t.colors.cyan,
        ink: { 900: 'rgb(var(--ink-900) / <alpha-value>)', 700: t.colors.ink[700], 500: 'rgb(var(--ink-500) / <alpha-value>)', 400: 'rgb(var(--ink-400) / <alpha-value>)' },
        border: 'rgb(var(--border) / <alpha-value>)',
        bg: 'rgb(var(--bg) / <alpha-value>)',
        'bg-alt': 'rgb(var(--bg-alt) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        success: t.colors.success, warning: t.colors.warning, danger: t.colors.danger,
      },
      backgroundImage: {
        'gradient-brand': t.gradients.brand, 'gradient-hero': t.gradients.hero, 'gradient-highlight': t.gradients.highlight,
        'tile-teal': 'linear-gradient(135deg,#2DD4BF,#0F766E)', 'tile-blue': 'linear-gradient(135deg,#60A5FA,#1D4ED8)',
        'tile-amber': 'linear-gradient(135deg,#FBBF24,#D97706)', 'tile-rose': 'linear-gradient(135deg,#FB7185,#E11D48)',
        'tile-tealBlue': 'linear-gradient(135deg,#14B8A6,#2563EB)',
      },
      borderRadius: { input: '12px', button: '12px', card: '16px', sheet: '20px' },
      fontSize: { display: ['32px', '1.25'], h1: ['24px', '1.3'], h2: ['20px', '1.35'], body: ['16px', '1.5'], sm: ['14px', '1.5'], xs: ['12px', '1.5'] },
      boxShadow: { card: t.shadow.card, ring: '0 0 0 4px rgba(13,148,136,.15)' },
      fontFamily: { sans: ['var(--font-stack)', 'system-ui', 'sans-serif'] },
    },
  },
};
