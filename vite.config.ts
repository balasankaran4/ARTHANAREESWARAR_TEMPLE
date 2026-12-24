import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __MODEL_FILES__: JSON.stringify(
      readdirSync(new URL('./public/models/', import.meta.url), {
        withFileTypes: true,
      })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.glb'))
        .map((entry) => entry.name),
    ),
  },
})
