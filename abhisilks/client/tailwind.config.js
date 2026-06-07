/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html","./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          red:    '#E8272A',
          orange: '#F47920',
          yellow: '#FFC20E',
          green:  '#39B54A',
          blue:   '#0071BC',
          indigo: '#2E3192',
          violet: '#8B2FC9',
          pink:   '#EC008C',
        },
        silk: {
          50:   '#FDFAF6',
          100:  '#FAF3EA',
          200:  '#F4E4CC',
          cream: '#FDFAF6',
          warm:  '#FAF3EA',
          pearl: '#F4E4CC',
        },
        charcoal: {
          800: '#3B3D49',
          900: '#33353F',
          950: '#1E2028',
        },
        gold: {
          400: '#FFD54F',
          500: '#FFC107',
          600: '#FFB300',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"','Georgia','serif'],
        fashion: ['"Cormorant Garamond"','"Playfair Display"','serif'],
        body:    ['"Inter"','system-ui','sans-serif'],
        sans:    ['"Inter"','system-ui','sans-serif'],
      },
      backgroundImage: {
        'rainbow-brand':    'linear-gradient(90deg,#E8272A,#F47920,#FFC20E,#39B54A,#0071BC,#8B2FC9,#EC008C)',
        'rainbow-soft':     'linear-gradient(135deg,#FFE9EC 0%,#FFF3E0 20%,#FFFDE7 40%,#E8F5E9 60%,#E3F2FD 80%,#F3E5F5 100%)',
        'rainbow-diagonal': 'linear-gradient(135deg,#E8272A 0%,#F47920 25%,#FFC20E 50%,#39B54A 75%,#0071BC 100%)',
        'hero-dark':        'linear-gradient(135deg,#1E2028 0%,#33353F 100%)',
        'silk-light':       'linear-gradient(135deg,#FDFAF6 0%,#FAF3EA 100%)',
      },
      boxShadow: {
        'rainbow': '0 4px 24px rgba(232,39,42,0.15)',
        'card':    '0 2px 20px rgba(0,0,0,0.07)',
        'card-lg': '0 8px 40px rgba(0,0,0,0.12)',
        'luxury':  '0 4px 30px rgba(0,0,0,0.1)',
        'btn':     '0 4px 15px rgba(0,0,0,0.2)',
      },
      animation: {
        'slide-in-right': 'slideInRight 0.35s cubic-bezier(0.25,0.46,0.45,0.94)',
        'fade-up':        'fadeUp 0.5s ease-out',
        'fade-in':        'fadeIn 0.3s ease-out',
        'scale-in':       'scaleIn 0.3s cubic-bezier(0.34,1.56,0.64,1)',
        'shimmer':        'shimmer 2.5s infinite linear',
        'float':          'float 3s ease-in-out infinite',
        'rainbow-move':   'rainbowMove 3s linear infinite',
      },
      keyframes: {
        slideInRight: { from:{transform:'translateX(100%)',opacity:'0'}, to:{transform:'translateX(0)',opacity:'1'} },
        fadeUp:   { from:{opacity:'0',transform:'translateY(20px)'}, to:{opacity:'1',transform:'translateY(0)'} },
        fadeIn:   { from:{opacity:'0'}, to:{opacity:'1'} },
        scaleIn:  { from:{opacity:'0',transform:'scale(0.9)'}, to:{opacity:'1',transform:'scale(1)'} },
        shimmer:  { '0%':{backgroundPosition:'-1000px 0'}, '100%':{backgroundPosition:'1000px 0'} },
        float:    { '0%,100%':{transform:'translateY(0)'}, '50%':{transform:'translateY(-8px)'} },
        rainbowMove: { '0%':{backgroundPosition:'0% 50%'}, '50%':{backgroundPosition:'100% 50%'}, '100%':{backgroundPosition:'0% 50%'} },
      },
      borderRadius: { '4xl':'2rem','5xl':'2.5rem' },
    },
  },
  plugins: [],
}
