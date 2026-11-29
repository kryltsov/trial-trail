import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it, expect } from 'vitest';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import type { Rules } from '$lib/trial-trail/rules/types.js';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { PAGE_TEXT, superAccessWords } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { BARRED, DASHES } from '../lib/words.js';
import { screenSource } from '../lib/screen.js';

/**
 * "When super can be used" (step 5u, the owner's words, 2026-11-16): a list of four sentences in
 * "Before you start", in both views. The second sentence is the owner's of 2026-11-22 (step 6 of
 * the simple version), in place of "... super can be taken in one payment once you retire or leave a job". Each is typed once, in `page-text.ts`, with 60, 64, 65 and 10%
 * read from the rules (64 is the unrestricted access age less one), and every other place that
 * states one of them quotes it from there (since step 4 of the simple version: the A line under a
 * chart, and the drawers).
 */
const moved: Rules = {
	...RULES_2026_27,
	preservationAge: { ...RULES_2026_27.preservationAge, value: 61 },
	unrestrictedAccessAge: { ...RULES_2026_27.unrestrictedAccessAge, value: 66 },
	ttrMaximumDraw: { ...RULES_2026_27.ttrMaximumDraw, value: 0.12 }
};

/** The part of each sentence after its first figure, which no other file may type. */
const FRAGMENTS = [
	', super generally cannot be used on the loan.',
	', once you retire or leave a job, the super built up to that day can be taken in any amount.',
	', if you keep working, a transition-to-retirement (TTR) pension pays out at least',
	', super can be taken in any amount, whether you work or not.'
];

function filesUnder(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? filesUnder(path) : /\.(ts|svelte)$/.test(name) ? [path] : [];
	});
}

describe('When super can be used', () => {
	it('is the owner\'s words, with the ages, the 4% and the 10% from the rules', () => {
		expect(PAGE_TEXT.before.access).toEqual({
			heading: 'When super can be used.',
			items: [
				'Before 60, super generally cannot be used on the loan.',
				'From 60 to 64, once you retire or leave a job, the super built up to that day can be taken in any amount.',
				'From 60 to 64, if you keep working, a transition-to-retirement (TTR) pension pays out at least 4% and at most 10% of its balance each full year.',
				'From 65, super can be taken in any amount, whether you work or not.'
			]
		});
		expect(superAccessWords(factsFrom(moved)).items).toEqual([
			'Before 61, super generally cannot be used on the loan.',
			'From 61 to 65, once you retire or leave a job, the super built up to that day can be taken in any amount.',
			'From 61 to 65, if you keep working, a transition-to-retirement (TTR) pension pays out at least 4% and at most 12% of its balance each full year.',
			'From 66, super can be taken in any amount, whether you work or not.'
		]);
		expect(factsFrom().lastAgeBeforeUnrestricted).toBe('64');
	});

	it('has no barred word or dash', () => {
		for (const sentence of [PAGE_TEXT.before.access.heading, ...PAGE_TEXT.before.access.items]) {
			expect(BARRED.test(sentence), sentence).toBe(false);
			expect(/\b(earlier|sooner|better off)\b/i.test(sentence), sentence).toBe(false);
			expect(DASHES.test(sentence), sentence).toBe(false);
		}
	});

	it('is in "Before you start", on the introduction and on paper, before the lawful statement', () => {
		const source = screenSource('MortgageVsSuper.svelte').replace(/\s+/g, ' ');
		const before = source.slice(source.indexOf('<div class="tt-before tt-quiet" data-block="before">'));
		expect(before).toContain('<strong>{page.before.access.heading}</strong>');
		expect(before).toContain('{#each page.before.access.items as item (item)} <li>{item}</li>');
		expect(before.indexOf('page.before.access')).toBeLessThan(before.indexOf('data-lawful'));
		expect(before).not.toMatch(/\sstyle=/);
		// Since step 10 of the simple version: in the introduction's own part after the way in, so after
		// the privacy line; the calculator shows a copy after its results (`before-you-start-after-the-results.test.ts`).
		const intro = source.slice(source.indexOf('data-part="words"'), source.indexOf('data-part="work"'));
		const part = intro.slice(intro.indexOf('data-part="before"'));
		expect(part).toContain('<div class="tt-before tt-quiet" data-block="before">');
		expect(intro.indexOf('data-block="privacy"')).toBeLessThan(intro.indexOf('data-part="before"'));
		expect(intro.indexOf('data-block="start"')).toBeLessThan(intro.indexOf('data-part="before"'));
	});

	// Step 4 of the simple version: the dates note and the walk's hints are gone; the A line under a
	// chart quotes the first sentence when A comes before 60.
	it('the first sentence ends the A line when A comes before 60, and only then', () => {
		const a = TEXT.charts.simple.describe.a;
		const when = { year: 2041, month: 8 };
		expect(a(when, { years: 59, months: 11 }, 165_809, 164_728, true, factsFrom()).endsWith(` ${PAGE_TEXT.before.access.items[0]}`)).toBe(true);
		expect(a(when, { years: 63, months: 2 }, 107_677, 107_562, false, factsFrom())).not.toContain(PAGE_TEXT.before.access.items[0]);
	});

	it('each sentence is typed once, in page-text.ts', () => {
		const root = join(process.cwd(), 'src', 'lib', 'trial-trail');
		for (const fragment of FRAGMENTS) {
			const typedIn = filesUnder(root)
				.filter((path) => readFileSync(path, 'utf8').includes(fragment))
				.map((path) => relative(root, path).replaceAll('\\', '/'));
			expect(typedIn, fragment).toEqual(['mortgage-vs-super/screen/page-text.ts']);
		}
	});
});
