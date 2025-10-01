import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { copyFileSync, mkdirSync, existsSync } from "fs";

// https://vitejs.dev/config/
export default defineConfig(async ({ mode }) => {
  // Dynamically import lovable-tagger only in development
  let componentTagger = null;
  if (mode === "development") {
    try {
      const { componentTagger: tagger } = await import("lovable-tagger");
      componentTagger = tagger;
    } catch (error) {
      console.warn("lovable-tagger not available:", error);
    }
  }

  return {
    base: "/",
    server: {
      host: "::",
      port: 8080,
    },
    plugins: [
      react(), 
      componentTagger && componentTagger(),
      // Plugin to copy Netlify functions to dist
      {
        name: 'copy-netlify-functions',
        writeBundle() {
          try {
            // Copy netlify functions to dist
            if (existsSync('netlify/functions')) {
              if (!existsSync('dist/netlify')) {
                mkdirSync('dist/netlify', { recursive: true });
              }
              if (!existsSync('dist/netlify/functions')) {
                mkdirSync('dist/netlify/functions', { recursive: true });
              }
              copyFileSync('netlify/functions/track.js', 'dist/netlify/functions/track.js');
              if (existsSync('netlify/functions/track-simple.js')) {
                copyFileSync('netlify/functions/track-simple.js', 'dist/netlify/functions/track-simple.js');
              }
              console.log('✅ Copied Netlify functions to dist');
            }
            
            // Copy netlify.toml to dist
            if (existsSync('netlify.toml')) {
              copyFileSync('netlify.toml', 'dist/netlify.toml');
              console.log('✅ Copied netlify.toml to dist');
            }
          } catch (error) {
            console.warn('Failed to copy Netlify files:', error);
          }
        }
      }
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      outDir: "dist",
      assetsDir: "assets",
    },
  };
});
