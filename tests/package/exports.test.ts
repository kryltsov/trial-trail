import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The package a host website installs (README, "Using it in a Svelte site"). The host imports the
 * calculator, its page words and the month type from the package's one entry, and can read the
 * release's version and date from its package.json. `npm run test:host` installs it into a real
 * SvelteKit site; this checks the parts that need no install.
 */
const ROOT = process.cwd();
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

describe('The package', () => {
	it('every path it exports or ships exists', () => {
		const paths = new Set<string>();
		for (const target of Object.values(pkg.exports as Record<string, string | Record<string, string>>)) {
			if (typeof target === 'string') paths.add(target);
			else Object.values(target).forEach((path) => paths.add(path));
		}
		for (const path of [...paths, ...pkg.files]) expect(existsSync(join(ROOT, path)), path).toBe(true);
	});

	it('ships the sources only: no tests, docs, offline entry or examples', () => {
		expect(pkg.files).toEqual(['src/lib', 'LICENSE', 'README.md', 'SECURITY.md']);
	});

	it('its entry exports the calculator, its page words and the month type', () => {
		const entry = readFileSync(join(ROOT, 'src', 'lib', 'index.ts'), 'utf8');
		expect(entry).toContain("export { default as MortgageVsSuper } from './trial-trail/mortgage-vs-super/screen/MortgageVsSuper.svelte';");
		expect(entry).toContain("export { PAGE_TEXT } from './trial-trail/mortgage-vs-super/screen/page-text.js';");
		expect(entry).toContain("export type { YearMonth } from './trial-trail/mortgage-vs-super/types.js';");
	});

	it('the main entry is the one v1.0.0 had', () => {
		expect(pkg.exports['.']).toEqual({ types: './src/lib/index.ts', svelte: './src/lib/index.ts', default: './src/lib/index.ts' });
	});

	it('a second entry, trial-trail/page-text, under the same three conditions', () => {
		expect(pkg.exports['./page-text']).toEqual({ types: './src/lib/page-text.ts', svelte: './src/lib/page-text.ts', default: './src/lib/page-text.ts' });
	});

	it('the page-text entry exports the page words and nothing else', () => {
		const entry = readFileSync(join(ROOT, 'src', 'lib', 'page-text.ts'), 'utf8');
		const statements = entry.split('\n').filter((line) => /^(import|export)\b/.test(line));
		expect(statements).toEqual(["export { PAGE_TEXT } from './trial-trail/mortgage-vs-super/screen/page-text.js';"]);
	});

	it('asks the host for Svelte 5 and bits-ui 2, and installs neither itself', () => {
		expect(pkg.peerDependencies).toEqual({ 'bits-ui': '^2.19.2', svelte: '^5.33.0' });
		expect(pkg.dependencies).toBeUndefined();
	});

	it('names its release: a version and the date it is dated', () => {
		expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
		expect(pkg.releaseDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect(Number.isNaN(Date.parse(pkg.releaseDate))).toBe(false);
	});

	it("the README's install line names this version's tag", () => {
		const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
		expect(readme).toContain(`npm install github:kryltsov/trial-trail#v${pkg.version}`);
	});
});
