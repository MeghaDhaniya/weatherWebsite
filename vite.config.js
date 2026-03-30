import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Allows GitHub Pages deployment under: https://<user>.github.io/<repo>/
  base: process.env.VITE_BASE || '/',
})
