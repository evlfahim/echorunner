import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // Preserve dist/core (the DOM-free TypeScript core build) across vite builds.
    emptyOutDir: false,
  },
});
