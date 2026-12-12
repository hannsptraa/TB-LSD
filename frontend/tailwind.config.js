/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'system-ui', 'sans-serif']
      },
      colors: {
        brand: {
          DEFAULT: '#0E4D53',
          hover: '#09383C',
          accent: '#14B8A6',
          tint: '#F0FDFA',
          'tint-border': '#99F6E4'
        },
        status: {
          success: '#10B981',
          'success-bg': '#ECFDF5',
          'success-text': '#047857',
          'success-border': '#A7F3D0',
          warning: '#F59E0B',
          'warning-bg': '#FFFBEB',
          'warning-text': '#B45309',
          'warning-border': '#FDE68A',
          danger: '#EF4444',
          'danger-bg': '#FEF2F2',
          'danger-text': '#B91C1C',
          'danger-border': '#FECACA'
        }
      }
    }
  },
  plugins: []
};
