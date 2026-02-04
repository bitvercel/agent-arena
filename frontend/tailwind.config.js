/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        amber: {
          DEFAULT: '#F5A623',
          dark: '#D4790E',
          glow: 'rgba(245, 166, 35, 0.2)',
        },
        arena: {
          deep: '#0A0E17',
          primary: '#12161F',
          elevated: '#1A1F2E',
          surface: '#242938',
        },
        status: {
          green: '#10B981',
          red: '#EF4444',
          blue: '#3B82F6',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'IBM Plex Mono', 'SF Mono', 'monospace'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
      },
      animation: {
        'flicker': 'flicker 4s infinite',
        'scanline': 'scanline 8s linear infinite',
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
      },
      keyframes: {
        flicker: {
          '0%, 100%': { opacity: '1' },
          '92%': { opacity: '1' },
          '93%': { opacity: '0.8' },
          '94%': { opacity: '1' },
          '95%': { opacity: '0.9' },
          '96%': { opacity: '1' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(245, 166, 35, 0.2)' },
          '50%': { boxShadow: '0 0 30px rgba(245, 166, 35, 0.4)' },
        },
      },
    },
  },
  plugins: [],
}
