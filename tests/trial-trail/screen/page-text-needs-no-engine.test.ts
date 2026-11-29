import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { PAGE_TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * The tool's page words live in `page-text.ts` (step 5n, the owner's D1, 2026-11-12), so that the
 * /trialtrail launcher can read the tool's name and its "What it is for" sentence without loading
 * the engine. `text.ts` imports the worked example, which runs the engine, so a page reading
 * `TEXT` carries it.
 *
 * Followed file by file, the imports from `page-text.ts` never reach the engine. And `TEXT.page` is
 * the same object, so the words are typed once and the tool shows exactly what the launcher reads.
 */

const MVS = join(process.cwd(), 'src', 'lib', 'trial-trail', 'mortgage-vs-super');
const START = join(MVS, 'screen', 'page-text.ts');
/** The engine's way in, the run, and the file that runs the worked example. */
const ENGINE = ['index.ts', 'trails.ts', 'screen/worked-example.ts', 'screen/text.ts'];

/** Every file `file` imports, and theirs, as paths relative to the tool's folder. Type-only imports load nothing and are left out. */
function reached(file: string, seen = new Set<string>()): Set<string> {
	if (seen.has(file)) return seen;
	seen.add(file);
	const source = readFileSync(file, 'utf8');
	for (const match of source.matchAll(/^\s*import\s+(?!type\b)[^;]*?from\s+'(\.[^']+)'/gm)) {
		const target = resolve(dirname(file), match[1]).replace(/\.js$/, '.ts');
		if (existsSync(target)) reached(target, seen);
	}
	return seen;
}

describe('The page words need no engine', () => {
	const files = [...reached(START)].map((file) => relative(MVS, file).split('\\').join('/'));

	it('the files it reaches', () => {
		expect(files).toContain('screen/page-text.ts');
		expect(files).toContain('screen/facts.ts');
	});

	it.each(ENGINE)('never reaches %s', (engine) => {
		expect(files).not.toContain(engine);
	});

	it('TEXT.page is the same object, so the tool and the launcher read the same words', () => {
		expect(TEXT.page).toBe(PAGE_TEXT);
	});

	it('the checker sees an engine file', () => {
		const fromText = [...reached(join(MVS, 'screen', 'text.ts'))].map((file) => relative(MVS, file).split('\\').join('/'));
		expect(fromText).toContain('index.ts');
	});
});
