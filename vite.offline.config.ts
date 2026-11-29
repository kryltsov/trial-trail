import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import { TEXT } from './src/lib/trial-trail/mortgage-vs-super/screen/text.ts';

/**
 * The offline copy of Mortgage vs Super: one HTML file with everything written inside it, opened
 * from the visitor's own computer with no server (the plan, section 6; step 4's plan, section C).
 *
 *     npm run build:offline     writes build-offline/mortgage-vs-super.html
 *
 * The file carries a content security policy that refuses every request it could make. Its own
 * script and stylesheet run because the policy names their SHA-256 fingerprints, worked out here
 * from their exact text. `tests/trial-trail/offline/offline-file-sends-nothing.test.ts` builds the
 * file afresh and checks all of this.
 *
 * The code is not minified, so anyone can open the file and read what it does. Nothing that
 * changes from one build to the next (a date, a time) is written in, so the same source always
 * gives the same file. `TT_RELEASE`, when set, names the release in the "Local mode" note.
 */
const ROOT = fileURLToPath(new URL('./src/trial-trail-offline', import.meta.url));
const PAGE = 'mortgage-vs-super.html';

/** The policy, word for word (step 4's plan, section D), given the two fingerprints. */
export function offlinePolicy(scriptHash: string, styleHash: string): string {
	// The last part lets the page set one style attribute, an empty one: bits-ui writes it to put the
	// page back after a drawer closes. The fingerprint is of an empty text (the owner, 2026-11-02).
	return `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'sha256-${styleHash}'; base-uri 'none'; form-action 'none'; style-src-attr 'unsafe-hashes' 'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='`;
}

export function sha256(text: string): string {
	return createHash('sha256').update(text, 'utf8').digest('base64');
}

/**
 * Writes the built script and stylesheet into the page, then the policy with their fingerprints
 * and the title, and drops the separate files. What a single-file package would do, in a few
 * lines, so the build needs no new dependency.
 */
function intoOnePage(): Plugin {
	return {
		name: 'trial-trail-into-one-page',
		apply: 'build',
		enforce: 'post',
		generateBundle: {
			order: 'post',
			handler(_options, bundle) {
				const page = bundle[PAGE];
				if (!page || page.type !== 'asset') throw new Error(`The build made no ${PAGE}.`);
				const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
				const sheets = Object.values(bundle).filter((file) => file.type === 'asset' && file.fileName.endsWith('.css'));
				const others = Object.keys(bundle).filter((name) => name !== PAGE && !chunks.some((c) => c.fileName === name) && !sheets.some((s) => s.fileName === name));
				if (chunks.length !== 1 || sheets.length !== 1 || others.length > 0) {
					throw new Error(`Expected one script and one stylesheet, found ${chunks.length} and ${sheets.length}, and also: ${others.join(', ') || 'nothing'}.`);
				}
				const chunk = chunks[0];
				const sheet = sheets[0];
				if (chunk.type !== 'chunk' || sheet.type !== 'asset') throw new Error('Unexpected bundle.');

				// A closing tag inside the code would end the element early. (The page is put together with
				// replacement functions below, never replacement strings: code is full of `$` signs.)
				const script = chunk.code.replace(/<\/(script)/gi, (_tag, name: string) => `<\\/${name}`);
				const style = String(sheet.source).replace(/<\/(style)/gi, (_tag, name: string) => `<\\/${name}`);

				let html = String(page.source);
				html = html.replace(/\s*<script\b[^>]*\bsrc="[^"]*"[^>]*><\/script>/g, '');
				html = html.replace(/\s*<link\b[^>]*\brel="stylesheet"[^>]*>/g, '');
				if (/<script\b|<link\b/.test(html)) throw new Error('A script or link tag was left in the page.');
				html = html.replace('</head>', () => `\t<style>${style}</style>\n\t\t<script type="module">${script}</script>\n\t</head>`);
				html = html.replace('__TT_POLICY__', () => offlinePolicy(sha256(script), sha256(style)));
				html = html.replace('__TT_TITLE__', () => TEXT.local.docTitle);
				if (html.includes('__TT_')) throw new Error('A placeholder was left in the page.');

				page.source = html;
				delete bundle[chunk.fileName];
				delete bundle[sheet.fileName];
			}
		}
	};
}

export default defineConfig({
	root: ROOT,
	base: './',
	publicDir: false,
	// The project's own Svelte settings (runes on for every file outside node_modules).
	plugins: [tailwindcss(), svelte({ configFile: fileURLToPath(new URL('./svelte.config.js', import.meta.url)) }), intoOnePage()],
	define: {
		__TT_RELEASE__: JSON.stringify(process.env.TT_RELEASE || null)
	},
	build: {
		outDir: fileURLToPath(new URL('./build-offline', import.meta.url)),
		emptyOutDir: true,
		target: 'es2022',
		minify: false,
		cssMinify: false,
		cssCodeSplit: false,
		// Vite's preload helper fetches modules ahead of time: it contains a `fetch(` call, and one
		// file has nothing to preload.
		modulePreload: false,
		assetsInlineLimit: 0,
		reportCompressedSize: false,
		rollupOptions: {
			input: `${ROOT}/${PAGE}`,
			output: { inlineDynamicImports: true }
		}
	}
});
