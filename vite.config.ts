import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const manifest: { version: string } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const buildTime = Date.now()
const releaseManifest: Plugin = {
  name: 'release-manifest',
  apply: 'build',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'version.json',
      source: JSON.stringify({ version: manifest.version, buildTime, builtAt: new Date(buildTime).toISOString() }),
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  define: { 'import.meta.env.APP_BUILD_TIME': JSON.stringify(buildTime) },
  plugins: [react(), releaseManifest],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
