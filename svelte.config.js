/**
 * Svelte settings for the offline build and the type check: runes mode for every file outside
 * node_modules.
 */
/** @type {import('@sveltejs/vite-plugin-svelte').SvelteConfig} */
const config = {
	vitePlugin: {
		dynamicCompileOptions: ({ filename }) => (filename.includes('node_modules') ? undefined : { runes: true })
	}
};

export default config;
