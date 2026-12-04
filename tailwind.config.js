/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#120b1a',
        crypt: '#1d1230',
        fog: '#f5e9df',
        muted: '#c9b8d6',
        flame: '#ff9d3d',
        ember: '#ffcf80',
        wand: '#b98bff',
        danger: '#ff8d8d',
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        candle: '0 0 18px rgba(255, 157, 61, 0.35)',
        ghost: '0 0 22px rgba(185, 139, 255, 0.55)',
      },
      keyframes: {
        flicker: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.86', transform: 'scale(0.97)' },
        },
        hover: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-3px)' },
        },
      },
      animation: {
        flicker: 'flicker 2.4s ease-in-out infinite',
        hover: 'hover 3.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
