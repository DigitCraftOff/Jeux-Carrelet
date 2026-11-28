import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  define: { __BUILD__: JSON.stringify(new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })) },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon-192.png", "icon-512.png"],
      // The Scrabble dictionary (ods8.txt, ~4.6MB, used by Petit Bac) is deliberately excluded from
      // the precache list below — precaching it would make the very first
      // service-worker install (and thus "Ajouter à l'écran d'accueil") download
      // several megabytes before the app is even usable. Instead it's covered by
      // the runtime CacheFirst rule further down: the first person to open
      // Petit Bac triggers the download and caches it, and it's instant for
      // everyone (including them) after that.
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,ico}"],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/ods8\.txt$/,
            handler: "CacheFirst",
            options: {
              cacheName: "word-dictionary",
              expiration: { maxEntries: 1, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
      manifest: {
        name: "Le Carrelet — Les jeux",
        short_name: "Carrelet",
        description: "Les jeux du Carrelet : cartes, dés et plateau, contre l'ordi ou en salon privé.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#f0e5d1",
        theme_color: "#1f4a3a",
        lang: "fr",
        icons: [
          { src: "icon-72.png", sizes: "72x72", type: "image/png", purpose: "any" },
          { src: "icon-96.png", sizes: "96x96", type: "image/png", purpose: "any" },
          { src: "icon-128.png", sizes: "128x128", type: "image/png", purpose: "any" },
          { src: "icon-144.png", sizes: "144x144", type: "image/png", purpose: "any" },
          { src: "icon-152.png", sizes: "152x152", type: "image/png", purpose: "any" },
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-384.png", sizes: "384x384", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
});
