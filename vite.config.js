import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'logo.png'],
      manifest: {
        name: 'e-Quest - Smart CBT & TKA Platform',
        short_name: 'e-Quest',
        description: 'Ekosistem Ujian Digital Terintegrasi Berbasis AI & Standar TKA (HP, Tablet, Laptop & PID Ready)',
        theme_color: '#4f46e5',
        background_color: '#f8fafc',
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('firebase')) return 'firebase';
            if (id.includes('framer-motion')) return 'framer-motion';
            if (id.includes('lucide-react')) return 'icons';
            if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('canvg')) return 'pdf-engine';
            if (id.includes('jszip') || id.includes('pako')) return 'zip-engine';
            if (id.includes('jsqr')) return 'qr-scanner';
            return 'vendor';
          }
        }
      }
    },
    chunkSizeWarningLimit: 800
  }
})
