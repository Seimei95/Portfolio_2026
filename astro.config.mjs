import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// For GitHub Pages under /portfolio, build with: SITE_BASE=/portfolio npm run build
export default defineConfig({
  base: process.env.SITE_BASE ?? '/',
  trailingSlash: 'always',
  vite: { plugins: [tailwindcss()] },
});
