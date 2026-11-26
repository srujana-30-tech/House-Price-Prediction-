/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg:        '#F5F0E8',
        card:      '#FFFCF7',
        primary:   '#795548',
        espresso:  '#3E2723',
        gold:      '#C49A6C',
        htext:     '#292524',
        muted:     '#78716C',
        border:    '#E7DED1',
        success:   '#52796F',
        error:     '#B45353',
      },
      fontFamily: {
        serif:  ['Fraunces', 'Playfair Display', 'Georgia', 'serif'],
        sans:   ['Inter', 'DM Sans', 'system-ui', 'sans-serif'],
        mono:   ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        'warm-sm': '0 2px 8px 0 rgba(121,85,72,0.08)',
        'warm':    '0 4px 20px 0 rgba(121,85,72,0.12)',
        'warm-lg': '0 8px 40px 0 rgba(121,85,72,0.16)',
      },
      backgroundImage: {
        'blueprint-grid': `repeating-linear-gradient(
          0deg,
          transparent,
          transparent 39px,
          rgba(121,85,72,0.06) 39px,
          rgba(121,85,72,0.06) 40px
        ),
        repeating-linear-gradient(
          90deg,
          transparent,
          transparent 39px,
          rgba(121,85,72,0.06) 39px,
          rgba(121,85,72,0.06) 40px
        )`,
      },
    },
  },
  plugins: [],
}
