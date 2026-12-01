/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0d0f12',
        panel: '#14171b',
        elevated: '#1b1f24',
        line: '#292e35',
        muted: '#9299a3',
        accent: '#7c9cff',
        textPrimary: 'var(--text-primary)',
        textSecondary: 'var(--text-secondary)',
      },
      boxShadow: {
        glow: '0 12px 48px rgba(67, 102, 210, 0.13)',
      },
    },
  },
  plugins: [],
}
