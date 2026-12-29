// ตั้งค่า Vite ให้รองรับ Vue SFC และ Tailwind CSS
import { defineConfig } from "vite"
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: { host: true },
})