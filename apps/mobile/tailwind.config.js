/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui-mobile/src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset'), require('@eyadti/tokens/tailwind-preset')],
  darkMode: 'class',
  theme: { extend: { fontFamily: { sans: ['Cairo_400Regular'] } } },
};
