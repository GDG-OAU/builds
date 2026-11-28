/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Google Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"Roboto Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        ink: {
          DEFAULT: '#202124',
          muted: '#5F6368',
          black: '#1E1E1E',
        },
        link: '#1A73E8',
        surface: '#F0F0F0',
        chip: '#E8F6FA',
        pastel: {
          blue: '#C4ECF6',
          yellow: '#FFE7A5',
          pink: '#F8D8D8',
          green: '#CCF6C5',
        },
        gdg: {
          blue: '#4285F4',
          'blue-hover': '#1A73E8',
          'blue-light': '#E8F0FE',
          red: '#EA4335',
          'red-hover': '#D93025',
          'red-light': '#FCE8E6',
          yellow: '#FBBC04',
          'yellow-hover': '#F29900',
          'yellow-light': '#FFE7A5',
          green: '#34A853',
          'green-hover': '#188038',
          'green-light': '#CCF6C5',
          'green-dark': '#137333',
        },
      },
      boxShadow: {
        'gdg-sm': '3px 3px 0px 0px #202124',
        gdg: '6px 6px 0px 0px #202124',
        'gdg-lg': '8px 8px 0px 0px #202124',
        'gdg-blue': '6px 6px 0px 0px #4285F4',
        'gdg-green': '6px 6px 0px 0px #34A853',
        'gdg-yellow': '6px 6px 0px 0px #FBBC04',
        'gdg-red': '6px 6px 0px 0px #EA4335',
      },
    },
  },
  plugins: [],
}
