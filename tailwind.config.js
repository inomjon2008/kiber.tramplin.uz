/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './app.js', './i18n.js'],
  theme: {
    extend: {
      colors: {
        // Brend ranglari (Guidebook, 03-bo'lim)
        ink: '#01101C',      // Dark Blue
        brand: '#FA6C1C',    // Accent Orange
        'brand-dark': '#E05A0C',
        tint: '#FFF0E7',
        soft: '#F4F5F7',
        muted: '#5B6571',
        line: '#E5E7EB',
      },
      fontFamily: {
        // Brend shrifti — Helvetica. O'rnatilmagan qurilmalarda unga yaqin Inter / Inter Tight ishlatiladi.
        display: ['"Helvetica Now Display"', '"Inter Tight"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        sans: ['Inter', '"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      maxWidth: { site: '80rem' },
      keyframes: {
        breathe: { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.06)' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'marquee-rev': { from: { transform: 'translateX(-50%)' }, to: { transform: 'translateX(0)' } },
        kenburns: { '0%,100%': { transform: 'scale(1.04) translate(0,0)' }, '50%': { transform: 'scale(1.12) translate(-2%,-1%)' } },
        blob: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '33%': { transform: 'translate(30px,-40px) scale(1.08)' }, '66%': { transform: 'translate(-25px,20px) scale(.95)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        wordin: { from: { opacity: '0', transform: 'translateY(60%)' }, to: { opacity: '1', transform: 'none' } },
        drift: { from: { backgroundPosition: '0 0' }, to: { backgroundPosition: '400px 160px' } },
      },
      animation: {
        breathe: 'breathe 14s ease-in-out infinite',
        marquee: 'marquee 40s linear infinite',
        'marquee-rev': 'marquee-rev 46s linear infinite',
        kenburns: 'kenburns 22s ease-in-out infinite',
        blob: 'blob 18s ease-in-out infinite',
        float: 'float 6s ease-in-out infinite',
        wordin: 'wordin .45s cubic-bezier(.2,.8,.2,1) both',
        drift: 'drift 60s linear infinite',
      },
    },
  },
  plugins: [],
};
