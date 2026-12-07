import type { Config } from 'tailwindcss';

// Night-and-amber system. Neutrals are tinted toward the owl's blue so text
// and surfaces belong to the same family; amber is reserved for money and the
// primary action, cobalt for focus, selection and information.
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Page and surface layers (darkest to lightest)
        ink: {
          950: '#04070f',
          900: '#070c18',
          850: '#0a1222',
          800: '#0e182d',
          700: '#14213f',
          600: '#1c2d55',
          500: '#27407a',
        },
        navy: '#070c18',
        'navy-light': '#0e182d',
        surface: '#0a1222',
        card: '#14213f',
        'card-hover': '#1c2d55',
        glass: 'rgba(134, 168, 255, 0.05)',
        'glass-border': 'rgba(148, 172, 230, 0.14)',
        line: 'rgba(148, 172, 230, 0.13)',
        'line-strong': 'rgba(148, 172, 230, 0.26)',

        // Amber: the owl's eyes. Money and the primary action only.
        gold: '#f2b33d',
        'gold-light': '#ffd277',
        'gold-dark': '#c98b1e',
        ember: '#ff9a4d',

        // Cobalt and ice: the owl's wings. Focus, selection, information.
        cobalt: '#3d6bff',
        'cobalt-light': '#86a8ff',
        ice: '#d6e6ff',

        // Blue-tinted neutrals, lifted so small text stays readable on navy.
        gray: {
          50: '#f6f9ff',
          100: '#edf2fc',
          200: '#dce4f5',
          300: '#c2cee6',
          400: '#a3b2cf',
          500: '#8696b8',
          600: '#6f81a6',
          700: '#3a4a6e',
          800: '#1f2b47',
          900: '#111a2e',
        },
      },
      fontFamily: {
        sans: ['"Manrope Variable"', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', '"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      borderRadius: {
        key: '0.875rem',
        panel: '1.375rem',
        sheet: '1.75rem',
      },
      backgroundImage: {
        'gradient-gold': 'linear-gradient(180deg, #ffcf6b 0%, #f2b33d 58%, #e3a22e 100%)',
        'gradient-gold-hover': 'linear-gradient(180deg, #ffdb8c 0%, #f7bf52 58%, #eaab3a 100%)',
        'gradient-radial': 'radial-gradient(ellipse at top, rgba(61, 107, 255, 0.16), transparent 62%)',
        'gradient-card': 'linear-gradient(180deg, rgba(20, 33, 63, 0.9), rgba(14, 24, 45, 0.9))',
        // 3D-print layer lines: stripes along the direction a bar grows.
        'layers-x': 'repeating-linear-gradient(90deg, rgba(4, 7, 15, 0.16) 0 1px, transparent 1px 5px)',
        'layers-y': 'repeating-linear-gradient(0deg, rgba(4, 7, 15, 0.16) 0 1px, transparent 1px 5px)',
      },
      boxShadow: {
        'glow-gold': '0 6px 24px rgba(242, 179, 61, 0.22)',
        'glow-gold-sm': '0 2px 12px rgba(242, 179, 61, 0.18)',
        'glow-green': '0 0 10px rgba(74, 222, 128, 0.2)',
        glass: '0 24px 60px rgba(2, 5, 12, 0.6)',
        card: '0 1px 0 rgba(214, 230, 255, 0.04) inset',
        key: 'inset 0 1px 0 rgba(255, 255, 255, 0.38), inset 0 -2px 0 rgba(90, 55, 0, 0.22), 0 6px 18px rgba(242, 179, 61, 0.16)',
        float: '0 18px 44px rgba(2, 5, 12, 0.65), 0 0 0 1px rgba(148, 172, 230, 0.14)',
      },
      transitionTimingFunction: {
        snap: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'fade-in-up': 'fadeInUp 0.3s cubic-bezier(0.2, 0.9, 0.25, 1)',
        'fade-in-down': 'fadeInDown 0.25s ease-out',
        'scale-in': 'scaleIn 0.22s cubic-bezier(0.2, 0.9, 0.25, 1)',
        'slide-in-right': 'slideInRight 0.25s ease-out',
        'pulse-gold': 'pulseGold 2s ease-in-out infinite',
        shimmer: 'shimmer 2s linear infinite',
        float: 'float 6s ease-in-out infinite',
        blink: 'blink 2.4s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInDown: {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(-10px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseGold: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        blink: {
          '0%, 92%, 100%': { transform: 'scaleY(1)' },
          '96%': { transform: 'scaleY(0.1)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
