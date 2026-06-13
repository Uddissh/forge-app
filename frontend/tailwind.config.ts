import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: '#0A0A0F', surface: '#12121A', elevated: '#1A1A26' },
        border: { DEFAULT: 'rgba(255,255,255,0.08)', strong: 'rgba(255,255,255,0.15)' },
        primary: { DEFAULT: '#7C3AED', hover: '#6D28D9', light: 'rgba(124,58,237,0.15)' },
        indigo: { DEFAULT: '#4F46E5', light: 'rgba(79,70,229,0.15)' },
        amber: { DEFAULT: '#F59E0B', light: 'rgba(245,158,11,0.15)' },
        success: { DEFAULT: '#10B981', light: 'rgba(16,185,129,0.15)' },
        danger: { DEFAULT: '#EF4444', light: 'rgba(239,68,68,0.15)' },
        text: { primary: '#F8F8FF', secondary: '#C4C4D4', muted: '#6B7280' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      backgroundImage: {
        'noise': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E\")",
        'grid': "linear-gradient(rgba(124,58,237,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.03) 1px, transparent 1px)",
      },
      backgroundSize: { 'grid': '40px 40px' },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
} satisfies Config;
