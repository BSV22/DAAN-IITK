/** Dark mode follows the OS setting; a manual toggle comes in the polish step. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'media',
  theme: {
    extend: {
      fontFamily: { sans: ['ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
      colors: { brand: { DEFAULT: '#1f4fd8', dark: '#7fa0ff' } },
    },
  },
  plugins: [],
}
