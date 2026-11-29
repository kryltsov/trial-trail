import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { reached } from '../trial-trail/lib/imports.js';

/**
 * The package's second entry, `trial-trail/page-text`, loads none of the calculator (v1.0.1; the
 * owner's D1, "the launcher loads no engine"). A host's launcher page imports the calculator's
 * name and words from it, and should carry no more than those words and the figures they quote.
 *
 * Followed file by file from `src/lib/page-text.ts`, the imports reach no engine file, nothing
 * under `tax/`, not `text.ts` or the worked example (which runs the engine), no Svelte component
 * and no package. The words quote the dated rules (the 15%, the ages), so the rules file is
 * reached, and it is the only rules file (the owner, 2026-11-29: the rules data is allowed).
 */

const LIB = join(process.cwd(), 'src', 'lib');
const MVS = join(LIB, 'trial-trail', 'mortgage-vs-super');

/** The tool's sums files that are data the words may quote, with no calculation in them. */
const DATA = ['presets.ts', 'rate-today.ts', 'types.ts'];
/** Every other sums file in the tool's folder is the engine. */
const ENGINE = readdirSync(MVS)
	.filter((name) => name.endsWith('.ts') && !DATA.includes(name))
	.map((name) => `trial-trail/mortgage-vs-super/${name}`);

function from(entry: string) {
	const { files, packages } = reached(join(LIB, entry));
	return { files: [...files].map((path) => relative(LIB, path).split('\\').join('/')), packages: [...packages] };
}

describe('The page-text entry needs no engine', () => {
	const { files, packages } = from('page-text.ts');

	it('reaches the page words', () => {
		expect(files).toContain('trial-trail/mortgage-vs-super/screen/page-text.ts');
	});

	it('the engine has files for it not to reach', () => {
		expect(ENGINE).toContain('trial-trail/mortgage-vs-super/index.ts');
		expect(ENGINE).toContain('trial-trail/mortgage-vs-super/trails.ts');
	});

	it('reaches no engine file', () => {
		expect(files.filter((file) => ENGINE.includes(file))).toEqual([]);
	});

	it('reaches nothing under tax/', () => {
		expect(files.filter((file) => file.startsWith('trial-trail/tax/'))).toEqual([]);
	});

	it("reaches neither text.ts nor the worked example, which runs the engine", () => {
		expect(files).not.toContain('trial-trail/mortgage-vs-super/screen/text.ts');
		expect(files).not.toContain('trial-trail/mortgage-vs-super/screen/worked-example.ts');
	});

	it('reaches no Svelte component and no package', () => {
		expect(files.filter((file) => file.endsWith('.svelte'))).toEqual([]);
		expect(packages).toEqual([]);
	});

	it('the only rules file it reaches is the dated rules', () => {
		expect(files.filter((file) => file.startsWith('trial-trail/rules/'))).toEqual(['trial-trail/rules/2026-27.ts']);
	});

	it("the checker sees the calculator from the package's main entry", () => {
		const main = from('index.ts');
		expect(main.files).toContain('trial-trail/mortgage-vs-super/screen/MortgageVsSuper.svelte');
		expect(main.files).toContain('trial-trail/mortgage-vs-super/index.ts');
		expect(main.files.some((file) => file.startsWith('trial-trail/tax/'))).toBe(true);
		expect(main.packages).toContain('svelte');
	});
});
