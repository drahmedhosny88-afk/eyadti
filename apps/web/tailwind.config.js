/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require('@eyadti/tokens/tailwind-preset')],
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  safelist: ['primary-600','primary-700','primary-300','primary-50','secondary-600','cyan-700','ink-900','ink-500','ink-400','border','bg','bg-alt','surface','success','warning','danger'].map((c) => `bg-${c}`),
  plugins: [],
};
