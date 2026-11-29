import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

/**
 * The tests' own config. No Svelte plugin: no test renders a component. The screen tests read the
 * source as text or import its plain TypeScript, and the offline tests build the offline file and
 * open it in Chromium. All this needs is the `$lib` alias the imports use.
 */
export default defineConfig({
	resolve: {
		alias: {
			$lib: fileURLToPath(new URL('./src/lib', import.meta.url))
		}
	},
	test: {
		include: ['tests/**/*.test.ts'],
		environment: 'node',
		// Each offline test file builds the offline file and opens it in a browser.
		testTimeout: 60_000
	}
});
