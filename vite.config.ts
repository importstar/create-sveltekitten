import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Bundles src/ui/ and the Svelte runtime into dist/ui.js, so that the published CLI has no
// dependencies and `node dist/index.js` needs no --conditions flag.
export default defineConfig({
	plugins: [
		svelte({
			configFile: false,
			compilerOptions: {
				runes: true,
				experimental: { customRenderer: fileURLToPath(new URL('./src/ui/renderer.ts', import.meta.url)) }
			},
			onwarn(warning) {
				throw new Error(`${warning.filename}: ${warning.message}`);
			}
		})
	],
	// Outside a browser `svelte` resolves to its server build, which renders nothing here.
	// https://svelte.dev/docs/svelte/custom-renderers#Running-outside-the-browser
	resolve: { conditions: ['svelte-custom-renderer', 'module', 'node', 'production'] },
	build: {
		// A library build, not `build.ssr`: that would compile the components for the server.
		lib: { entry: 'src/ui/index.ts', formats: ['es'], fileName: () => 'ui.js' },
		outDir: 'dist',
		emptyOutDir: false,
		target: 'node20',
		minify: false,
		// The bundle contains Svelte (MIT), whose notice has to travel with it.
		license: { fileName: 'ui.LICENSES.md' },
		rolldownOptions: { external: [/^node:/] }
	}
});
