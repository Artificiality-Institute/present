// The preview page only: `npm run preview` serves preview/, which draws every recipe and slide under
// the design kit. The package itself has no build step; apps import src/ as Svelte source.
import tailwindcss from '@tailwindcss/vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
	root: 'preview',
	plugins: [tailwindcss(), svelte()],
	build: { outDir: '../.preview-build', emptyOutDir: true }
});
