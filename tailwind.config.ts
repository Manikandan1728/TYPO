import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#0B0B0C',
        surface: '#151517',
        'surface-elevated': '#1C1C1F',
        lime: '#C6F432',
        muted: '#999999',
        'border-muted': '#2A2A2E',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
        serif: ['"Instrument Serif"', 'serif'],
      },
      fontSize: {
        /** 80px / tight */
        hero: ['5rem', { lineHeight: '1', letterSpacing: '-0.03em' }],
        /** 48px */
        display: ['3rem', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
        /** 36px */
        heading: ['2.25rem', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        /** 24px */
        subheading: ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.015em' }],
      },
      spacing: {
        18: '4.5rem',
        22: '5.5rem',
        26: '6.5rem',
        30: '7.5rem',
      },
      borderColor: {
        subtle: 'rgba(255, 255, 255, 0.06)',
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out',
        'slide-up': 'slideUp 0.6s ease-out',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config
