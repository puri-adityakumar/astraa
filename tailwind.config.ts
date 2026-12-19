import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '1.5rem',
        md: '2rem',
        lg: '2.5rem',
        xl: '3rem',
        '2xl': '4rem',
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1400px',
      },
    },
    screens: {
      xs: '475px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'monospace'],
        logo: ['Funnel Display', 'sans-serif'],
        pixel: ['var(--font-geist-pixel-square)', 'monospace'],
      },
      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1rem' }],
        'sm': ['0.875rem', { lineHeight: '1.25rem' }],
        'base': ['1rem', { lineHeight: '1.5rem' }],
        'lg': ['1.125rem', { lineHeight: '1.75rem' }],
        'xl': ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
        '5xl': ['3rem', { lineHeight: '1' }],
        '6xl': ['3.75rem', { lineHeight: '1' }],
        '7xl': ['4.5rem', { lineHeight: '1' }],
        '8xl': ['6rem', { lineHeight: '1' }],
        '9xl': ['8rem', { lineHeight: '1' }],
        // Fluid typography
        'fluid-sm': 'clamp(0.875rem, 0.8rem + 0.375vw, 1rem)',
        'fluid-base': 'clamp(1rem, 0.9rem + 0.5vw, 1.125rem)',
        'fluid-lg': 'clamp(1.125rem, 1rem + 0.625vw, 1.5rem)',
        'fluid-xl': 'clamp(1.25rem, 1.1rem + 0.75vw, 1.875rem)',
        'fluid-2xl': 'clamp(1.5rem, 1.3rem + 1vw, 2.25rem)',
        'fluid-3xl': 'clamp(1.875rem, 1.5rem + 1.875vw, 3rem)',
        'fluid-4xl': 'clamp(2.25rem, 1.75rem + 2.5vw, 3.75rem)',
        'fluid-5xl': 'clamp(3rem, 2rem + 5vw, 4.5rem)',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '112': '28rem',
        '128': '32rem',
        '144': '36rem',
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },
      minHeight: {
        'touch': '44px', // Minimum touch target size
      },
      minWidth: {
        'touch': '44px', // Minimum touch target size
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.25rem',
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        brand: 'hsl(var(--brand))',
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        success: {
          DEFAULT: 'hsl(var(--success))',
          foreground: 'hsl(var(--success-foreground))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          foreground: 'hsl(var(--warning-foreground))',
        },
        info: {
          DEFAULT: 'hsl(var(--info))',
          foreground: 'hsl(var(--info-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        term: {
          bg: 'var(--term-bg)',
          surface: 'var(--term-surface)',
          surface2: 'var(--term-surface2)',
          fg: 'var(--term-fg)',
          muted: 'var(--term-muted)',
          accent: 'var(--term-accent)',
          green: 'var(--term-green)',
          red: 'var(--term-red)',
          yellow: 'var(--term-yellow)',
          cyan: 'var(--term-cyan)',
        },
      },
    },
    keyframes: {
      "shimmer-slide": {
        to: {
          transform: "translate(calc(100cqw - 100%), 0)",
        },
      },
      "spin-around": {
        "0%": {
          transform: "translateZ(0) rotate(0)",
        },
        "15%, 35%": {
          transform: "translateZ(0) rotate(90deg)",
        },
        "65%, 85%": {
          transform: "translateZ(0) rotate(270deg)",
        },
        "100%": {
          transform: "translateZ(0) rotate(360deg)",
        },
      },
      'accordion-down': {
        from: { height: '0' },
        to: { height: 'var(--radix-accordion-content-height)' },
      },
      'accordion-up': {
        from: { height: 'var(--radix-accordion-content-height)' },
        to: { height: '0' },
      },
      'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
      'fade-in-up': {
        from: { opacity: '0', transform: 'translateY(20px)' },
        to: { opacity: '1', transform: 'translateY(0)' },
      },
      'slide-in-bottom': {
        from: { transform: 'translateY(100%)' },
        to: { transform: 'translateY(0)' },
      },
      'slide-in-top': {
        from: { transform: 'translateY(-100%)' },
        to: { transform: 'translateY(0)' },
      },
      'scale-in': {
        from: { opacity: '0', transform: 'scale(0.9)' },
        to: { opacity: '1', transform: 'scale(1)' },
      },
      "foldout-wiggle": {
        "0%, 100%": { transform: "rotate(0)" },
        "20%": { transform: "rotate(-12deg)" },
        "40%": { transform: "rotate(9deg)" },
        "60%": { transform: "rotate(-5deg)" },
        "80%": { transform: "rotate(2deg)" },
      },
      "foldout-burst": {
        "0%": { opacity: "1", "stroke-dashoffset": "1" },
        "55%": { opacity: "1", "stroke-dashoffset": "0" },
        "100%": { opacity: "0", "stroke-dashoffset": "-1" },
      },
      // Box-shadow only: a transform breath would override the nav's
      // show/hide translate classes.
      "nav-breathe": {
        "0%, 100%": {
          boxShadow:
            "0 1px 2px 0 rgb(0 0 0 / 0.05), 0 0 0 0 hsl(var(--primary)/0)",
        },
        "50%": {
          boxShadow:
            "0 1px 2px 0 rgb(0 0 0 / 0.05), 0 0 28px 6px hsl(var(--primary)/0.3)",
        },
      },
      "scroll-hint-down": {
        "0%, 100%": { transform: "translateY(0)" },
        "50%": { transform: "translateY(3px)" },
      },
      "scroll-hint-up": {
        "0%, 100%": { transform: "translateY(0)" },
        "50%": { transform: "translateY(-3px)" },
      },
    },
    animation: {
      'accordion-down': 'accordion-down 0.2s ease-out',
      'accordion-up': 'accordion-up 0.2s ease-out',
      'fade-in': 'fade-in 0.5s ease-out',
      'fade-in-up': 'fade-in-up 0.6s ease-out',
      'slide-in-bottom': 'slide-in-bottom 0.4s ease-out',
      'slide-in-top': 'slide-in-top 0.4s ease-out',
      'scale-in': 'scale-in 0.5s ease-out',
      'spin-slow': 'spin 3s linear infinite',
      'pulse-slow': 'pulse 3s ease-in-out infinite',
      'bounce-slow': 'bounce 3s ease-in-out infinite',
      "shimmer-slide": "shimmer-slide var(--speed) ease-in-out infinite alternate",
      "spin-around": "spin-around calc(var(--speed) * 2) infinite linear",
      "foldout-wiggle": "foldout-wiggle 0.7s cubic-bezier(0.36, 0.07, 0.19, 0.97) both",
      "foldout-burst": "foldout-burst 0.55s ease-out 0.1s both",
      "nav-breathe": "nav-breathe 7s ease-in-out infinite",
      "scroll-hint-down": "scroll-hint-down 2s ease-in-out infinite",
      "scroll-hint-up": "scroll-hint-up 2s ease-in-out infinite",
    },
  },
  plugins: [require('tailwindcss-animate'), require('@tailwindcss/typography')],
};
export default config;