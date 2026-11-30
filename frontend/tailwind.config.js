/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#153d32',
        saffron: '#e5a23b',
        paper: '#f5f4ef',
      },
    },
  },
  plugins: [],
}
